import type { ExitQuote, Holding, Signal, SignalKey, SignalStatus, TokenFacts, Verdict } from "./types";
import { ageInDays, clamp, formatAge, formatPct, formatUsd, interpolate } from "./utils";

/**
 * Hold Safe risk engine.
 * Six signals, each 0–100 (100 = safe), combined into one holding score and a verdict.
 * Pure: same facts in, same verdict out — the demo wallet runs through exactly this code.
 */

export const SIGNAL_META: Record<SignalKey, { label: string; weight: number; source: string; question: string }> = {
  exitCost: {
    label: "Cost to exit",
    weight: 0.25,
    source: "Jupiter quote or pool depth estimate",
    question: "If I sold all of it right now, how much would I lose to slippage?",
  },
  liquidity: {
    label: "Liquidity",
    weight: 0.2,
    source: "CoinGecko: token pools (reserve in USD)",
    question: "Is there enough money in the pools for anyone to sell into?",
  },
  authorities: {
    label: "Token controls",
    weight: 0.15,
    source: "CoinGecko: token info (mint and freeze authority)",
    question: "Can the creator print more tokens or freeze mine?",
  },
  holders: {
    label: "Holder spread",
    weight: 0.15,
    source: "CoinGecko: token info (holder distribution)",
    question: "Could a few wallets crash the price by selling?",
  },
  sellPressure: {
    label: "Sell pressure",
    weight: 0.15,
    source: "CoinGecko: pool trades",
    question: "Are people heading for the exit today?",
  },
  maturity: {
    label: "Pool age",
    weight: 0.1,
    source: "CoinGecko: pool details (created at, DEX)",
    question: "Has this market been around long enough to trust?",
  },
};

export const VERDICT_COPY: Record<Verdict, { label: string; short: string; description: string }> = {
  safe: { label: "Still safe", short: "Safe", description: "Nothing here needs your attention." },
  watch: { label: "Watch closely", short: "Watch", description: "Something changed. Check back before it gets worse." },
  exit: { label: "Exit recommended", short: "Exit", description: "Getting out is getting harder. Consider selling while you can." },
};

/** Listed on CoinGecko with deep pools: bridged assets, majors, issuer-managed tokens. */
function isEstablished(facts: TokenFacts) {
  return facts.listed && (facts.liquidityUsd ?? 0) >= 1_000_000;
}

function statusFor(score: number | null): SignalStatus {
  if (score == null) return "unknown";
  if (score >= 70) return "good";
  if (score >= 40) return "warn";
  return "bad";
}

function signal(key: SignalKey, score: number | null, headline: string, detail: string, value: string): Signal {
  const s = score == null ? null : Math.round(clamp(score));
  return { key, label: SIGNAL_META[key].label, score: s, status: statusFor(s), headline, detail, value, source: SIGNAL_META[key].source };
}

function exitCostSignal(facts: TokenFacts, exit: ExitQuote, valueUsd: number): Signal {
  if (facts.kind === "stable" && (exit.costPct == null || exit.costPct < 1)) {
    return signal("exitCost", 100, "Stablecoin excluded from exit checks", "No swap was priced. The score assumes no exit cost and does not assess peg risk.", "Exempt");
  }
  if (exit.costPct == null) {
    return signal("exitCost", null, "No swap route found", "Jupiter couldn't quote a sale for this token. That alone is a warning sign.", "No route");
  }
  const c = exit.costPct;
  const score = interpolate(c, [[0.5, 100], [2, 85], [5, 62], [10, 40], [20, 18], [40, 0]]);
  const value = formatPct(c, c < 1 ? 2 : 1);
  const via = exit.source === "jupiter" ? "Quoted live by Jupiter" : "Estimated from pool depth";
  const receive = exit.receiveUsd != null ? ` You'd receive about ${formatUsd(exit.receiveUsd)} for ${formatUsd(valueUsd)} of tokens.` : "";
  if (c < 2) return signal("exitCost", score, `Selling all of it costs about ${value}`, `${via}.${receive}`, value);
  if (c < 10) return signal("exitCost", score, `Selling all of it would cost ~${value}`, `${via}.${receive} Compare smaller sale sizes in the planner.`, value);
  if (c >= 50) return signal("exitCost", score, `Mostly paper value: selling all of it loses ~${formatPct(c, 0)}`, `${via}.${receive} The pools are far too small for a bag this size.`, value);
  return signal("exitCost", score, `Selling all of it would cost ${value} of its value`, `${via}.${receive} Your bag is big relative to what the pools can absorb.`, value);
}

function liquiditySignal(facts: TokenFacts): Signal {
  const l = facts.liquidityUsd;
  if (l == null) return signal("liquidity", null, "No liquidity data", "CoinGecko doesn't track a pool for this token yet.", "—");
  const score = interpolate(Math.log10(Math.max(l, 1)), [[3.7, 5], [4, 15], [4.4, 40], [4.7, 55], [5.4, 72], [6, 92], [6.5, 100]]);
  const v = formatUsd(l, { compact: true });
  const pools = facts.poolCount > 1 ? `across ${facts.poolCount} pools` : "in its main pool";
  if (score >= 70) return signal("liquidity", score, `Plenty of liquidity: ${v} ${pools}`, "Deep pools mean prices hold up when people sell.", v);
  if (score >= 40) return signal("liquidity", score, `Thin liquidity: ${v} ${pools}`, "A few large sells can move the price a lot.", v);
  return signal("liquidity", score, `Very little liquidity left: ${v}`, "There's barely enough money in the pools to absorb sellers.", v);
}

function authoritySignal(facts: TokenFacts): Signal {
  const { mintAuthority: m, freezeAuthority: f } = facts;
  if (facts.kind !== "token") {
    return signal("authorities", 100, facts.kind === "native" ? "Native SOL: no issuer controls" : "Issuer controls are expected for a stablecoin", facts.kind === "stable" ? "Regulated issuers keep mint and freeze rights. That's normal for USDC-style tokens." : "SOL is the network's own currency.", facts.kind === "stable" ? "Issuer-managed" : "None");
  }
  if (facts.honeypot) return signal("authorities", 0, "Flagged as a honeypot", "Holders may be blocked from selling. CoinGecko flags this token's contract.", "Honeypot");
  if (m == null && f == null) return signal("authorities", null, "Token controls unknown", "CoinGecko hasn't reported mint or freeze authority for this token.", "Unknown");
  if (isEstablished(facts) && (m || f)) {
    // Bridges (Wormhole) and regulated issuers keep these keys by design.
    return signal("authorities", 60, f ? "Issuer can still freeze or mint" : "Issuer can still mint", "Normal for bridged and issuer-managed tokens like this one, but the keys exist. Worth knowing.", f ? "Freeze on" : "Mint on");
  }
  // Listed on CoinGecko: a known project (often DePIN or issuer-run) that kept its freeze key.
  // Real, so worth watching, but not on its own a reason to exit.
  if (f && facts.listed)
    return signal("authorities", 45, "The issuer can still freeze tokens", "Common for issuer-run projects listed on CoinGecko, but the key could lock your balance. Worth watching.", m ? "Mint + freeze on" : "Freeze on");
  if (f) return signal("authorities", 8, "The creator can freeze your tokens", "A freeze authority can lock your balance so you can't sell.", m ? "Mint + freeze on" : "Freeze on");
  if (m) return signal("authorities", 38, "The creator can still mint more", "New supply can be printed at any time, diluting your share.", "Mint on");
  return signal("authorities", 100, "Supply is locked: no minting, no freezing", "Mint and freeze authority are both revoked.", "Revoked");
}

function holderSignal(facts: TokenFacts): Signal {
  const top = facts.holders?.top10Pct ?? null;
  if (facts.kind !== "token") return signal("holders", 100, "Widely held", "Held across millions of wallets and protocols.", "Wide");
  if (top == null) return signal("holders", null, "Holder data unavailable", "CoinGecko hasn't indexed this token's holders yet.", "—");
  let score = interpolate(top, [[20, 100], [35, 80], [50, 55], [65, 35], [80, 12], [95, 0]]);
  // Big, listed tokens: top wallets are mostly exchanges, treasuries and LPs.
  const established = facts.listed && (facts.liquidityUsd ?? 0) > 1_000_000;
  if (established) score = Math.max(score, 62);
  const count = facts.holders?.count ? ` among ${facts.holders.count.toLocaleString("en-US")} holders` : "";
  const v = formatPct(top, 0);
  const headline = `Top 10 wallets hold ${v} of supply`;
  if (score >= 70) return signal("holders", score, headline, `Ownership is spread out${count}.`, v);
  if (established) return signal("holders", score, headline, `Many of these are likely exchanges, treasuries or pools${count}. Worth knowing, not alarming.`, v);
  return signal("holders", score, headline, `If a few of them sell, the price can drop fast${count}.`, v);
}

function sellPressureSignal(facts: TokenFacts): Signal {
  const share = facts.sellShare;
  const ch = facts.change24h;
  if (share == null && ch == null) return signal("sellPressure", null, "No recent trading data", "We couldn't see enough trades to judge the mood.", "—");
  let score = share == null ? 70 : interpolate(share * 100, [[50, 100], [57, 80], [65, 50], [75, 22], [90, 5]]);
  if (ch != null && ch < -15) score = Math.min(score, interpolate(-ch, [[15, 60], [30, 35], [60, 10]]));
  // One pool's recent trades can be arbitrage noise. If price is holding, or the market is deep and
  // established, heavy selling is a caution, not a failure.
  const holding = ch != null && ch >= 0;
  if (holding) score = Math.max(score, 50);
  if (isEstablished(facts)) score = Math.max(score, 45);
  const pct = share == null ? null : formatPct(share * 100, 0);
  const basis = facts.sellShareBasis ? ` (${facts.sellShareBasis})` : "";
  const move = ch != null ? ` Price ${ch >= 0 ? "up" : "down"} ${formatPct(Math.abs(ch), 1)} in 24h.` : "";
  if (score >= 70) return signal("sellPressure", score, pct ? "Buyers and sellers are balanced" : "Price is holding steady", `${pct ? `Sells are ${pct} of volume${basis}.` : ""}${move}`.trim(), pct ?? formatPct(ch, 1));
  if (pct && share! >= 0.57 && holding) return signal("sellPressure", score, `Heavy selling, but price is holding`, `Sells are ${pct} of volume${basis}.${move}`, pct);
  if (pct && share! >= 0.57) return signal("sellPressure", score, `Sellers are ${pct} of trading volume`, `More people are leaving than arriving${basis}.${move}`, pct);
  return signal("sellPressure", score, `Price down ${formatPct(Math.abs(ch ?? 0), 0)} today`, `Heavy selling in the last 24 hours.${pct ? ` Sells are ${pct} of volume${basis}.` : ""}`, pct ?? formatPct(ch, 1));
}

function maturitySignal(facts: TokenFacts, now: number): Signal {
  const pool = facts.topPool;
  if (facts.kind !== "token") return signal("maturity", 100, "Core Solana asset", "Trades on every major venue.", "Core");
  if (!pool) return signal("maturity", null, "No trading pool found", "CoinGecko lists no pool for this token.", "—");
  const dex = pool.dex.toLowerCase();
  if (dex.includes("pump") && !dex.includes("swap")) {
    return signal("maturity", 28, "Still on the pump.fun bonding curve", "It hasn't graduated to a real pool. Liquidity is set by a curve, not by holders.", "Bonding curve");
  }
  const days = ageInDays(pool.createdAt, now);
  if (days == null) return signal("maturity", null, "Pool age unknown", `Main pool on ${pool.dex}.`, "—");
  const score = interpolate(days, [[0.5, 10], [3, 30], [14, 55], [45, 78], [120, 95], [365, 100]]);
  const age = formatAge(days);
  if (score >= 70) return signal("maturity", score, `Trading for ${age}`, `Main pool: ${pool.name} on ${prettyDex(pool.dex)}.`, age);
  return signal("maturity", score, `Main pool is only ${age} old`, `New markets are where most rugs happen. Pool: ${pool.name} on ${prettyDex(pool.dex)}.`, age);
}

export function prettyDex(id: string) {
  const map: Record<string, string> = {
    raydium: "Raydium", "raydium-clmm": "Raydium CLMM", "raydium-cp": "Raydium CPMM", orca: "Orca", meteora: "Meteora",
    "meteora-dlmm": "Meteora DLMM", "pump-fun": "pump.fun", pumpswap: "PumpSwap", "pump-swap": "PumpSwap", "fluxbeam": "FluxBeam", phoenix: "Phoenix",
  };
  return map[id] ?? id.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function scoreHolding(facts: TokenFacts, amount: number, exit: ExitQuote, now: number): Holding {
  const valueUsd = (facts.priceUsd ?? 0) * amount;
  const signals = [
    exitCostSignal(facts, exit, valueUsd),
    liquiditySignal(facts),
    authoritySignal(facts),
    holderSignal(facts),
    sellPressureSignal(facts),
    maturitySignal(facts, now),
  ];

  let weightSum = 0;
  let total = 0;
  for (const s of signals) {
    if (s.score == null) continue;
    const w = SIGNAL_META[s.key].weight;
    weightSum += w;
    total += s.score * w;
  }
  // Unknowns pull toward caution rather than being ignored.
  const unknownWeight = signals.filter((s) => s.score == null).reduce((a, s) => a + SIGNAL_META[s.key].weight, 0);
  total += 45 * unknownWeight;
  weightSum += unknownWeight;
  let score = Math.round(weightSum ? total / weightSum : 50);

  let verdict: Verdict = score >= 70 ? "safe" : score >= 45 ? "watch" : "exit";
  const bad = signals.filter((s) => s.status === "bad");
  const get = (k: SignalKey) => signals.find((s) => s.key === k)!;

  // Hard rules: a single serious problem is enough.
  if (bad.length && verdict === "safe") verdict = "watch";
  if (bad.length >= 2) verdict = "exit";
  // Freeze authority forces Exit only for unlisted tokens; on listed ones it's a Watch signal.
  if (facts.honeypot || (facts.freezeAuthority && facts.kind === "token" && !facts.listed)) verdict = "exit";
  if ((exit.costPct ?? 0) >= 25) verdict = "exit";
  if (facts.kind === "token" && (facts.liquidityUsd ?? Infinity) < 8_000) verdict = "exit";
  if (facts.kind !== "token") verdict = "safe";

  // Keep the number honest with the label: a rule-forced verdict rescales the score into its band
  // (so two forced exits don't both read "44").
  const band = (lo: number, hi: number) => (score > hi ? lo + ((score - hi) / (100 - hi)) * (hi - lo) * 0.9 : score < lo ? lo : score);
  if (verdict === "exit") score = score >= 45 ? 20 + ((score - 45) / 55) * 24 : score;
  else if (verdict === "watch") score = band(45, 69);
  else score = Math.max(score, 70);
  score = Math.round(score);

  const ranked = [...signals].filter((s) => s.score != null).sort((a, b) => (a.score ?? 0) - (b.score ?? 0));
  let reasons: string[];
  if (verdict === "safe") {
    reasons = [get("exitCost"), get("liquidity")].filter((s) => s.status === "good").map((s) => s.headline);
    if (!reasons.length) reasons = ranked.slice(-2).reverse().map((s) => s.headline);
    const weakest = ranked[0];
    if (weakest && weakest.status === "warn" && reasons.length < 2) reasons.push(weakest.headline);
  } else {
    reasons = ranked.filter((s) => s.status !== "good").slice(0, 2).map((s) => s.headline);
  }

  return { facts, amount, valueUsd, exit, signals, score, verdict, reasons: reasons.slice(0, 2) };
}

/** Constant-product estimate used when Jupiter can't be reached. */
export function estimateExit(facts: TokenFacts, valueUsd: number): ExitQuote {
  const l = facts.liquidityUsd;
  if (!l || valueUsd <= 0) return { costPct: null, receiveUsd: null, route: [], source: "none" };
  const side = l / 2;
  const costPct = Math.min(99, (valueUsd / (side + valueUsd)) * 100 + 0.3);
  return { costPct, receiveUsd: valueUsd * (1 - costPct / 100), route: facts.topPool ? [prettyDex(facts.topPool.dex)] : [], source: "estimate" };
}

export function summarize(holdings: Holding[]) {
  const by = (v: Verdict) => holdings.filter((h) => h.verdict === v);
  const sum = (hs: Holding[]) => hs.reduce((a, h) => a + h.valueUsd, 0);
  return {
    safe: { count: by("safe").length, valueUsd: sum(by("safe")) },
    watch: { count: by("watch").length, valueUsd: sum(by("watch")) },
    exit: { count: by("exit").length, valueUsd: sum(by("exit")) },
  };
}
