import { DEMO_ADDRESS, demoPrevious, demoRows } from "./demo";
import { estimateExit, scoreHolding } from "./risk";
import type { ExitQuote, Holding, TokenFacts, WalletScan } from "./types";

const ORDER = { exit: 0, watch: 1, safe: 2 } as const;

/** Riskiest first, then by value. Shared by real scans and the demo. */
export function sortHoldings(hs: Holding[]) {
  return [...hs].sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || b.valueUsd - a.valueUsd);
}

/**
 * The demo wallet, scored by the real risk engine. Pure (no I/O), so it also powers the
 * landing page's product preview: the preview is the real UI on this data, never a mock.
 */
export function buildDemoScan(now: number): WalletScan {
  const holdings = demoRows(now).map(({ facts, amount, exit, pnl }) => {
    const f = { decimals: 6, ...facts } as TokenFacts;
    const valueUsd = (f.priceUsd ?? 0) * amount;
    const base = estimateExit(f, valueUsd);
    const q: ExitQuote = exit ? { ...base, ...exit, source: "estimate", route: [], receiveUsd: valueUsd * (1 - (exit.costPct ?? 0) / 100) } : base;
    return { ...scoreHolding(f, amount, q, now), pnl: pnl ?? null };
  });
  return {
    address: DEMO_ADDRESS,
    scannedAt: new Date(now).toISOString(),
    isDemo: true,
    totalUsd: holdings.reduce((a, h) => a + h.valueUsd, 0),
    holdings: sortHoldings(holdings),
    skipped: { dust: 3, unpriced: 2, overLimit: 0 },
    dataSource: "demo",
    holdingsSource: "demo",
    unrealizedPnlUsd: holdings.reduce((a, h) => a + (h.pnl?.unrealizedUsd ?? 0), 0),
    previous: demoPrevious(now),
  };
}
