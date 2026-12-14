import "server-only";
import { cacheLife } from "next/cache";
import type { PoolFacts, TokenFacts, TokenPnl } from "./types";

/**
 * CoinGecko Onchain (GeckoTerminal) client. Server-only: the API key never reaches the browser.
 *  - COINGECKO_API_KEY + COINGECKO_API_PLAN=pro  → pro-api.coingecko.com (Analyst/Pro)
 *  - COINGECKO_API_KEY + COINGECKO_API_PLAN=demo → api.coingecko.com (Demo key)
 *  - no key                                       → public GeckoTerminal API (30 req/min)
 */
const KEY = process.env.COINGECKO_API_KEY;
const PLAN = (process.env.COINGECKO_API_PLAN ?? "pro").toLowerCase();

export const cgSource = !KEY ? "geckoterminal-public" : PLAN === "demo" ? "coingecko-demo" : "coingecko-pro";

const BASE = !KEY
  ? "https://api.geckoterminal.com/api/v2"
  : PLAN === "demo"
    ? "https://api.coingecko.com/api/v3/onchain"
    : "https://pro-api.coingecko.com/api/v3/onchain";

const HEADERS: Record<string, string> = { accept: "application/json" };
if (KEY) HEADERS[PLAN === "demo" ? "x-cg-demo-api-key" : "x-cg-pro-api-key"] = KEY;

export const hasPaidCoinGecko = Boolean(KEY) && PLAN !== "demo";

const NET = "networks/solana";

type Freshness = "minutes" | "hours";

export class CoinGeckoUnavailable extends Error {
  constructor() {
    super("CoinGecko is rate limiting us right now.");
  }
}

/**
 * Cached GET. Token info (authorities, holders) changes slowly, so it's kept for hours; pools and
 * trades for minutes. Failures throw inside the cache scope, so a 429 is never cached as "no data".
 */
async function cgCached(path: string, freshness: Freshness): Promise<unknown> {
  "use cache";
  if (freshness === "hours") cacheLife("hours");
  else cacheLife("minutes");
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}/${path}`, { headers: HEADERS, signal: AbortSignal.timeout(12_000) });
    if (res.status === 429 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      continue;
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`CoinGecko ${res.status} for ${path}`);
    return res.json();
  }
}

async function cg<T>(path: string, freshness: Freshness = "minutes"): Promise<T | null> {
  try {
    return (await cgCached(path, freshness)) as T | null;
  } catch {
    return null;
  }
}

const num = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

const yesNo = (v: unknown): boolean | null => {
  if (v === true || v === "yes") return true;
  if (v === false || v === "no") return false;
  return null;
};

/* ---------- Raw shapes (only the fields we read) ---------- */

interface MultiTokenResponse {
  data: Array<{
    attributes: {
      address: string;
      name: string;
      symbol: string;
      decimals: number;
      image_url: string | null;
      coingecko_coin_id: string | null;
      price_usd: string | null;
      total_reserve_in_usd: string | null;
      volume_usd: { h24: string | null };
      market_cap_usd: string | null;
      fdv_usd: string | null;
    };
  }>;
}

interface InfoResponse {
  data: {
    attributes: {
      gt_score: number | null;
      holders?: { count: number | null; distribution_percentage?: { top_10?: string } };
      mint_authority?: string | null;
      freeze_authority?: string | null;
      is_honeypot?: string | null;
      image_url?: string | null;
    };
  };
}

interface PoolsResponse {
  data: Array<{
    attributes: {
      address: string;
      name: string;
      pool_created_at: string | null;
      reserve_in_usd: string | null;
      price_change_percentage: { h1?: string; h24?: string };
      transactions: { h24?: { buys: number; sells: number; buyers: number; sellers: number } };
      volume_usd: { h24?: string };
    };
    relationships: { dex: { data: { id: string } }; base_token?: { data: { id: string } } };
  }>;
}

interface TradesResponse {
  data: Array<{ attributes: { from_token_address: string; volume_in_usd: string; block_timestamp: string } }>;
}

/* ---------- Public API ---------- */

export interface MarketSnapshot {
  mint: string;
  name: string;
  symbol: string;
  decimals: number;
  image: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  marketCapUsd: number | null;
  listed: boolean;
}

/** Prices for up to 30 mints per call: /onchain/networks/solana/tokens/multi/{addresses} */
export async function getMarkets(mints: string[]): Promise<Map<string, MarketSnapshot>> {
  const out = new Map<string, MarketSnapshot>();
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    // Prices are the base of everything: a failure here must surface, not read as "no market".
    let json: MultiTokenResponse | null;
    try {
      json = (await cgCached(`${NET}/tokens/multi/${chunk.join(",")}`, "minutes")) as MultiTokenResponse | null;
    } catch {
      throw new CoinGeckoUnavailable();
    }
    for (const t of json?.data ?? []) {
      const a = t.attributes;
      out.set(a.address, {
        mint: a.address,
        name: a.name,
        symbol: a.symbol,
        decimals: a.decimals,
        image: a.image_url && !a.image_url.includes("missing") ? a.image_url : null,
        priceUsd: num(a.price_usd),
        liquidityUsd: num(a.total_reserve_in_usd),
        volume24hUsd: num(a.volume_usd?.h24),
        marketCapUsd: num(a.market_cap_usd) || num(a.fdv_usd) || null,
        listed: Boolean(a.coingecko_coin_id),
      });
    }
  }
  return out;
}

const STABLES = new Set([
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", // PYUSD
  "USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA", // USDS
]);
export const WSOL = "So11111111111111111111111111111111111111112";
export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/**
 * Deep facts for one token: info (authorities, holders, GT score) + pools (liquidity, age, DEX)
 * + trades on the main pool (sell share of volume).
 */
export async function getTokenFacts(market: MarketSnapshot): Promise<TokenFacts> {
  const { mint } = market;
  const [info, pools] = await Promise.all([
    cg<InfoResponse>(`${NET}/tokens/${mint}/info`, "hours"),
    cg<PoolsResponse>(`${NET}/tokens/${mint}/pools?page=1`),
  ]);

  const poolList = pools?.data ?? [];
  const top = poolList[0];
  // Pool buy/sell counts are from the base token's side; flip them if our token is the quote.
  const isBase = !top?.relationships?.base_token || top.relationships.base_token.data.id === `solana_${mint}`;
  const tx = top?.attributes.transactions?.h24;
  const topPool: PoolFacts | null = top
    ? {
        address: top.attributes.address,
        name: top.attributes.name,
        dex: top.relationships?.dex?.data?.id ?? "unknown",
        createdAt: top.attributes.pool_created_at,
        reserveUsd: num(top.attributes.reserve_in_usd),
        buys24h: (isBase ? tx?.buys : tx?.sells) ?? null,
        sells24h: (isBase ? tx?.sells : tx?.buys) ?? null,
        buyers24h: (isBase ? tx?.buyers : tx?.sellers) ?? null,
        sellers24h: (isBase ? tx?.sellers : tx?.buyers) ?? null,
        change1h: num(top.attributes.price_change_percentage?.h1),
      }
    : null;

  // Sell share by USD volume from recent trades on the main pool; falls back to trade counts.
  let sellShare: number | null = null;
  let sellShareBasis: string | null = null;
  // Volume-weighted sell share needs the trades endpoint; on the free tier we save the call and use trade counts.
  if (topPool && hasPaidCoinGecko) {
    const trades = await cg<TradesResponse>(`${NET}/pools/${topPool.address}/trades`);
    const rows = trades?.data ?? [];
    if (rows.length >= 20) {
      let sell = 0;
      let all = 0;
      for (const r of rows) {
        const v = num(r.attributes.volume_in_usd) ?? 0;
        all += v;
        if (r.attributes.from_token_address === mint) sell += v;
      }
      if (all > 0) {
        sellShare = sell / all;
        sellShareBasis = `last ${rows.length} trades`;
      }
    }
  }
  if (topPool) {
    if (sellShare == null && topPool.buys24h != null && topPool.sells24h != null && topPool.buys24h + topPool.sells24h >= 10) {
      sellShare = topPool.sells24h / (topPool.buys24h + topPool.sells24h);
      sellShareBasis = "share of trades, 24h";
    }
  }

  const a = info?.data?.attributes;
  const top10 = num(a?.holders?.distribution_percentage?.top_10);
  const change24h = num(top?.attributes.price_change_percentage?.h24);

  return {
    mint,
    symbol: market.symbol,
    name: market.name,
    image: market.image ?? (a?.image_url && !a.image_url.includes("missing") ? a.image_url : null),
    decimals: market.decimals,
    priceUsd: market.priceUsd,
    change24h,
    liquidityUsd: market.liquidityUsd,
    volume24hUsd: market.volume24hUsd,
    marketCapUsd: market.marketCapUsd,
    listed: market.listed,
    gtScore: a?.gt_score ?? null,
    topPool,
    poolCount: poolList.length,
    sellShare,
    sellShareBasis,
    holders: a?.holders ? { count: a.holders.count ?? null, top10Pct: top10 } : null,
    mintAuthority: yesNo(a?.mint_authority),
    freezeAuthority: yesNo(a?.freeze_authority),
    honeypot: yesNo(a?.is_honeypot),
    kind: mint === WSOL ? "native" : STABLES.has(mint) ? "stable" : "token",
  };
}

/** Market-only facts, used when the deep check runs out of time. Unknown signals count as caution. */
export function lightFacts(market: MarketSnapshot): TokenFacts {
  return {
    mint: market.mint,
    symbol: market.symbol,
    name: market.name,
    image: market.image,
    decimals: market.decimals,
    priceUsd: market.priceUsd,
    change24h: null,
    liquidityUsd: market.liquidityUsd,
    volume24hUsd: market.volume24hUsd,
    marketCapUsd: market.marketCapUsd,
    listed: market.listed,
    gtScore: null,
    topPool: null,
    poolCount: 0,
    sellShare: null,
    sellShareBasis: null,
    holders: null,
    mintAuthority: null,
    freezeAuthority: null,
    honeypot: null,
    kind: market.mint === WSOL ? "native" : STABLES.has(market.mint) ? "stable" : "token",
  };
}

/* ---------- Wallet API (Analyst plan and up) ---------- */

const NATIVE_SOL = "11111111111111111111111111111111";

interface WalletBalancesResponse {
  data: {
    attributes: {
      total_value_usd: string | null;
      total_holdings: number;
      balances: Array<{
        address: string;
        token_type: "spl" | "native";
        name: string;
        symbol: string;
        decimals: number;
        coingecko_coin_id: string | null;
        balance: string;
        price_usd: string | null;
        value_usd: string | null;
        h24_price_change_percentage: string | null;
        total_reserve_in_usd: string | null;
      }>;
    };
  };
}

export interface WalletBalance {
  mint: string;
  amount: number;
  decimals: number;
  market: MarketSnapshot | null;
  change24h: number | null;
}

/**
 * Holdings straight from CoinGecko: `/onchain/wallets/{address}/balances?networks=solana`.
 * One call gives balances, prices, 24h change and pool reserves, sorted by value.
 * Returns null when the plan doesn't include it, so the caller can fall back to RPC.
 */
export async function getWalletBalancesFromCoinGecko(address: string): Promise<{ balances: WalletBalance[]; totalHoldings: number } | null> {
  if (!hasPaidCoinGecko || PLAN === "demo") return null;
  let json: WalletBalancesResponse | null;
  try {
    json = (await cgCached(`wallets/${address}/balances?networks=solana`, "minutes")) as WalletBalancesResponse | null;
  } catch {
    return null;
  }
  const a = json?.data?.attributes;
  if (!a) return null;
  const balances = a.balances
    .filter((b) => Number(b.balance) > 0)
    .map((b): WalletBalance => {
      const mint = b.token_type === "native" || b.address === NATIVE_SOL ? WSOL : b.address;
      // CoinGecko quotes a price for some junk tokens but declines to value them (value_usd null).
      // Follow its lead: no value means no market we'd trust.
      const price = num(b.value_usd) == null ? null : num(b.price_usd);
      return {
        mint,
        amount: Number(b.balance),
        decimals: b.decimals,
        change24h: num(b.h24_price_change_percentage),
        market:
          price == null
            ? null
            : {
                mint,
                name: b.name,
                symbol: b.symbol,
                decimals: b.decimals,
                image: null,
                priceUsd: price,
                liquidityUsd: num(b.total_reserve_in_usd),
                volume24hUsd: null,
                marketCapUsd: null,
                listed: Boolean(b.coingecko_coin_id),
              },
      };
    });
  return { balances, totalHoldings: a.total_holdings };
}

interface WalletPnlResponse {
  data: {
    attributes: {
      total_tokens: number;
      token_stats: Array<{
        address: string;
        realized_pnl_usd: string | null;
        unrealized_pnl_usd: string | null;
        average_buy_price_usd: string | null;
        total_buy_usd: string | null;
        total_buy_count: number | null;
      }>;
    };
  };
}

/**
 * Per-token PnL for the tokens still held: `/onchain/wallets/{address}/pnl?networks=solana`.
 * The endpoint pages 100 traded tokens at a time, so active wallets need several pages; we fetch
 * page 1, then the rest in parallel (capped), and keep only `mints`. Context only; never scored.
 */
export async function getWalletPnl(address: string, mints: string[]): Promise<Map<string, TokenPnl>> {
  const out = new Map<string, TokenPnl>();
  if (!hasPaidCoinGecko || PLAN === "demo" || !mints.length) return out;
  const want = new Set(mints);
  const path = (page: number) => `wallets/${address}/pnl?networks=solana&page=${page}`;
  const first = await cg<WalletPnlResponse>(path(1));
  const total = first?.data?.attributes?.total_tokens ?? 0;
  const pages = Math.min(10, Math.ceil(total / 100));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => cg<WalletPnlResponse>(path(i + 2)))) : [];
  for (const json of [first, ...rest]) {
    for (const t of json?.data?.attributes?.token_stats ?? []) {
      const mint = t.address === NATIVE_SOL ? WSOL : t.address;
      if (!want.has(mint)) continue;
      out.set(mint, {
        // Recomputed on the real balance in scan.ts; CoinGecko's figure assumes bought − sold is still held.
        unrealizedUsd: null,
        realizedUsd: num(t.realized_pnl_usd),
        avgBuyPriceUsd: num(t.average_buy_price_usd),
        costBasisUsd: null,
        buys: t.total_buy_count,
      });
    }
  }
  return out;
}
