import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CoinGeckoUnavailable, cgSource, getMarkets, getTokenFacts, getWalletBalancesFromCoinGecko, getWalletPnl, hasPaidCoinGecko, lightFacts, type MarketSnapshot } from "./coingecko";
import { DEMO_ADDRESS } from "./demo";
import { buildDemoScan, sortHoldings } from "./demo-scan";
import { quoteExit } from "./jupiter";
import { estimateExit, scoreHolding } from "./risk";
import { getWalletBalances } from "./solana";
import type { ExitQuote, TokenPnl, WalletScan } from "./types";
import { isSolanaAddress } from "./utils";

export type ScanResult = { ok: true; scan: WalletScan } | { ok: false; reason: "invalid" | "rpc" | "empty" | "busy"; message: string };

class RpcUnavailable extends Error {}

/**
 * Entry point. Transient failures (RPC down, CoinGecko rate limit) are thrown inside the cached
 * scan so they're never cached, then turned into a friendly result here.
 */
export async function scanWallet(address: string): Promise<ScanResult> {
  try {
    return await scanWalletCached(address);
  } catch (e) {
    if (e instanceof CoinGeckoUnavailable || (e as Error)?.message?.includes("rate limiting")) {
      return {
        ok: false,
        reason: "busy",
        message: hasPaidCoinGecko
          ? "CoinGecko didn't answer in time. Try again in a few seconds."
          : "We're over the free CoinGecko rate limit for this minute. Try again shortly, or add a COINGECKO_API_KEY to remove the limit.",
      };
    }
    return { ok: false, reason: "rpc", message: `We couldn't read this wallet from Solana right now (${(e as Error).message}). Try again in a minute.` };
  }
}

const DUST_USD = 1;
// A "market" with less than this in its pools can print any price; we don't count its value.
const MIN_MARKET_LIQUIDITY_USD = 500;
// Public GeckoTerminal allows ~30 calls/min; a deep check is 2 calls there (3 with a paid key).
const DEEP_LIMIT = hasPaidCoinGecko ? 20 : 8;
// Past this, a token gets a market-only check so one slow endpoint can't stall the whole page.
const DEEP_BUDGET_MS = 18_000;

function withDeadline<T>(p: Promise<T>, ms: number, fallback: () => T): Promise<T> {
  return Promise.race([p, new Promise<T>((r) => setTimeout(() => r(fallback()), ms))]);
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

async function scanWalletCached(address: string): Promise<ScanResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`wallet:${address}`);

  const now = Date.now();
  if (address === DEMO_ADDRESS) return { ok: true, scan: buildDemoScan(now) };
  if (!isSolanaAddress(address)) {
    return { ok: false, reason: "invalid", message: "That doesn't look like a Solana address. Addresses are 32–44 letters and numbers." };
  }

  // Holdings: CoinGecko's wallet API first (prices + reserves in one call), Solana RPC as the fallback.
  const fromCg = await getWalletBalancesFromCoinGecko(address);
  const holdingsSource = fromCg ? "coingecko-wallet" : "rpc";
  const balances = fromCg
    ? fromCg.balances
    : (
        await getWalletBalances(address).catch((e: Error) => {
          throw new RpcUnavailable(e.message);
        })
      ).map((b) => ({ ...b, market: null as MarketSnapshot | null, change24h: null as number | null }));
  if (!balances.length) return { ok: false, reason: "empty", message: "This wallet holds no tokens right now." };

  // Logos, volume and market cap still come from the multi-token endpoint; only priced tokens need it.
  const toPrice = fromCg ? balances.filter((b) => b.market).map((b) => b.mint) : balances.map((b) => b.mint);
  const [markets, pnl] = await Promise.all([getMarkets(toPrice), getWalletPnl(address, toPrice)]);
  const priced = [];
  let unpriced = fromCg ? Math.max(0, fromCg.totalHoldings - balances.length) : 0;
  let dust = 0;
  for (const b of balances) {
    const full = markets.get(b.mint);
    // Wallet API price/reserve win (CoinGecko already vetted them); the multi endpoint adds logo, volume, market cap.
    const m = full && b.market ? { ...full, ...b.market, image: full.image, volume24hUsd: full.volume24hUsd, marketCapUsd: full.marketCapUsd, listed: b.market.listed || full.listed } : (b.market ?? full);
    if (!m || m.priceUsd == null || (m.liquidityUsd != null && m.liquidityUsd < MIN_MARKET_LIQUIDITY_USD)) {
      unpriced++;
      continue;
    }
    const valueUsd = m.priceUsd * b.amount;
    if (valueUsd < DUST_USD) {
      dust++;
      continue;
    }
    priced.push({ balance: b, market: m, valueUsd });
  }
  priced.sort((a, b) => b.valueUsd - a.valueUsd);
  const deep = priced.slice(0, DEEP_LIMIT);

  const started = Date.now();
  const holdings = await mapLimit(deep, hasPaidCoinGecko ? 6 : 3, async ({ balance, market, valueUsd }) => {
    const left = Math.max(1500, DEEP_BUDGET_MS - (Date.now() - started));
    const checked = await withDeadline(getTokenFacts(market), left, () => lightFacts(market));
    // SOL has no single "top pool" change; the wallet API's 24h change fills it in.
    const facts = checked.change24h == null && balance.change24h != null ? { ...checked, change24h: balance.change24h } : checked;
    const exit: ExitQuote =
      facts.kind === "stable"
        ? { costPct: 0, receiveUsd: valueUsd, route: [], source: "jupiter" }
        : ((await quoteExit(balance.mint, balance.amount, balance.decimals, valueUsd)) ?? estimateExit(facts, valueUsd));
    const h = scoreHolding(facts, balance.amount, exit, now);
    // SOL and stablecoins mostly arrive by transfer (exchanges, cards), so a swap-only "average buy
    // price" isn't what the holder paid. Like wallets do, show their 24h change instead.
    const pnlEligible = facts.kind === "token";
    return { ...h, pnl: pnlEligible ? pnlOnHeld(pnl.get(balance.mint), balance.amount, facts.priceUsd) : null };
  });
  const unrealized = holdings.map((h) => h.pnl?.unrealizedUsd).filter((v): v is number => v != null);

  return {
    ok: true,
    scan: {
      address,
      scannedAt: new Date(now).toISOString(),
      isDemo: false,
      totalUsd: holdings.reduce((a, h) => a + h.valueUsd, 0),
      holdings: sortHoldings(holdings),
      skipped: { dust, unpriced, overLimit: Math.max(0, priced.length - deep.length) },
      dataSource: cgSource,
      holdingsSource,
      unrealizedPnlUsd: unrealized.length ? unrealized.reduce((a, v) => a + v, 0) : null,
    },
  };
}

/**
 * Unrealized PnL on the balance actually held: (price − average buy price) × amount.
 * No average buy price (airdrop, transfer in) means no PnL rather than a made-up one.
 */
function pnlOnHeld(raw: TokenPnl | undefined, amount: number, price: number | null): TokenPnl | null {
  if (!raw?.avgBuyPriceUsd || !price || !(amount > 0)) return null;
  const costBasisUsd = raw.avgBuyPriceUsd * amount;
  return { ...raw, costBasisUsd, unrealizedUsd: price * amount - costBasisUsd };
}

export async function getHolding(address: string, mint: string) {
  const res = await scanWallet(address);
  if (!res.ok) return { res, holding: null };
  return { res, holding: res.scan.holdings.find((h) => h.facts.mint === mint) ?? null };
}
