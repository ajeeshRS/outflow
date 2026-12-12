import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getMarkets, getTokenFacts } from "./coingecko";
import { estimateExit, scoreHolding } from "./risk";

/**
 * Token-level verdict for a reference $1,000 bag. Used where we don't know the holder
 * (the public Blink), so exit cost is estimated from pool depth rather than a personal quote.
 */
export async function getTokenVerdict(mint: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`token:${mint}`);
  const markets = await getMarkets([mint]);
  const market = markets.get(mint);
  if (!market || market.priceUsd == null) return null;
  const facts = await getTokenFacts(market);
  const value = 1000;
  const amount = value / market.priceUsd;
  return scoreHolding(facts, amount, estimateExit(facts, value), Date.now());
}
