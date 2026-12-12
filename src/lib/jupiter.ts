import "server-only";
import type { ExitQuote } from "./types";

/** Jupiter Swap API. Defaults to the keyless lite endpoint; set JUPITER_API_URL + JUPITER_API_KEY for the paid tier. */
const BASE = process.env.JUPITER_API_URL ?? "https://lite-api.jup.ag/swap/v1";
const KEY = process.env.JUPITER_API_KEY;
const headers: Record<string, string> = { accept: "application/json", ...(KEY ? { "x-api-key": KEY } : {}) };

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

export interface JupQuote {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  priceImpactPct: string;
  slippageBps: number;
  routePlan: Array<{ swapInfo: { label: string }; percent: number }>;
  [key: string]: unknown;
}

export function toBaseUnits(amount: number, decimals: number) {
  // Avoid float drift on big balances: go through a fixed string.
  const [whole, frac = ""] = amount.toFixed(Math.min(decimals, 12)).split(".");
  const padded = (frac + "0".repeat(decimals)).slice(0, decimals);
  return BigInt(whole + padded).toString().replace(/^0+(?=\d)/, "");
}

/**
 * Exits route only through long-established venues. Wallet scanners (Solflare/Blowfish, Phantom)
 * flag transactions that touch programs they don't recognise, and Jupiter's best price often runs
 * through brand-new prop AMMs. The safe set costs ~0.03–0.1% more and signs without warnings.
 * Override with JUPITER_EXIT_DEXES (comma-separated labels) or set it to "all" to disable.
 */
const EXIT_DEXES = (
  process.env.JUPITER_EXIT_DEXES ??
  "Raydium,Raydium CLMM,Raydium CP,Raydium Launchlab,Whirlpool,Orca V2,Meteora,Meteora DLMM,Meteora DAMM v2,Dynamic Bonding Curve,Pump.fun,Pump.fun Amm,OpenBook V2,Saber,Sanctum,Sanctum Infinity"
).trim();

async function fetchQuote(inputMint: string, amountBase: string, slippageBps: number, dexes: string | null): Promise<JupQuote | null> {
  const params = new URLSearchParams({ inputMint, outputMint: USDC_MINT, amount: amountBase, slippageBps: String(slippageBps), restrictIntermediateTokens: "true" });
  if (dexes) params.set("dexes", dexes);
  const res = await fetch(`${BASE}/quote?${params}`, { headers, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!res?.ok) return null;
  const json = (await res.json()) as JupQuote & { error?: string };
  return json.error ? null : json;
}

/** Quote token → USDC on established venues; only if none can route it, fall back to all of Jupiter. */
export async function getQuote(inputMint: string, amountBase: string, slippageBps = 100): Promise<JupQuote | null> {
  if (inputMint === USDC_MINT || amountBase === "0") return null;
  const restricted = EXIT_DEXES && EXIT_DEXES.toLowerCase() !== "all" ? EXIT_DEXES : null;
  if (restricted) {
    const q = await fetchQuote(inputMint, amountBase, slippageBps, restricted);
    if (q) return q;
  }
  return fetchQuote(inputMint, amountBase, slippageBps, null);
}

/**
 * Turn a quote into the "what would selling this cost me" number.
 * `refRate` is USDC-per-token from a tiny reference quote (the marginal price); when given, cost is
 * measured against it so fees and every hop count, without trusting a separate price feed.
 */
export function quoteToExit(quote: JupQuote | null, valueUsd: number, refRate?: number | null): ExitQuote | null {
  if (!quote) return null;
  const receiveUsd = Number(quote.outAmount) / 1e6;
  const impact = Number(quote.priceImpactPct) * 100;
  let costPct = Number.isFinite(impact) ? Math.max(0, impact) : 0;
  if (refRate) {
    const rate = receiveUsd / Number(quote.inAmount);
    costPct = Math.max(costPct, (1 - rate / refRate) * 100);
  } else if (valueUsd > 0) {
    // No reference: fall back to the CoinGecko price only when the gap is too big to be feed noise.
    const vsMarket = (1 - receiveUsd / valueUsd) * 100;
    if (vsMarket - costPct > 5 && vsMarket < 99) costPct = vsMarket;
  }
  const route = [...new Set(quote.routePlan.map((r) => r.swapInfo.label))];
  return { costPct, receiveUsd, route, source: "jupiter" };
}

/** Full-size quote plus, when the bag is big enough to matter, a ~$20 reference quote for the marginal price. */
export async function quoteExit(mint: string, amount: number, decimals: number, valueUsd: number): Promise<ExitQuote | null> {
  const full = toBaseUnits(amount, decimals);
  const refAmount = valueUsd > 60 ? amount * (20 / valueUsd) : null;
  const [quote, ref] = await Promise.all([
    getQuote(mint, full),
    refAmount ? getQuote(mint, toBaseUnits(refAmount, decimals)) : Promise.resolve(null),
  ]);
  const refRate = ref ? Number(ref.outAmount) / 1e6 / Number(ref.inAmount) : null;
  return quoteToExit(quote, valueUsd, refRate);
}

export async function getSwapTransaction(quote: JupQuote, userPublicKey: string): Promise<string> {
  const res = await fetch(`${BASE}/swap`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({
      quoteResponse: quote,
      userPublicKey,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      // No dynamicSlippage: it can widen slippage past the 1% we show the user.
      prioritizationFeeLamports: { priorityLevelWithMaxLamports: { maxLamports: 1_000_000, priorityLevel: "high" } },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Jupiter couldn't build the swap (${res.status})`);
  const json = (await res.json()) as { swapTransaction?: string; error?: string };
  if (!json.swapTransaction) throw new Error(json.error ?? "Jupiter returned no transaction");
  return json.swapTransaction;
}
