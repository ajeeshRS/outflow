"use client";

import { useState } from "react";
import { estimateExit } from "@/lib/risk";
import type { TokenFacts } from "@/lib/types";
import { cn, formatUsd } from "@/lib/utils";

export function LiquidityStress({ facts, value, demo }: { facts: TokenFacts; value: number; demo: boolean }) {
  const [drop, setDrop] = useState(50);
  const depth = facts.liquidityUsd;
  if (facts.kind !== "token" || !depth || depth <= 0 || value <= 0) return null;

  const remaining = depth * (1 - drop / 100);
  const baseline = estimateExit(facts, value).receiveUsd;
  const stressed = estimateExit({ ...facts, liquidityUsd: remaining }, value).receiveUsd;
  if (baseline == null || stressed == null) return null;

  return (
    <section aria-label="Liquidity stress test" className="mt-4 rounded-2xl bg-white p-4">
      <h3 className="text-sm font-semibold">What if liquidity drops?</h3>
      <div className="my-3 flex gap-1 rounded-xl bg-card p-1">
        {[25, 50, 75].map((pct) => (
          <button key={pct} type="button" aria-pressed={drop === pct} onClick={() => setDrop(pct)}
            className={cn("flex-1 rounded-lg py-2 text-xs font-semibold", drop === pct ? "bg-ink text-white" : "text-mute hover:text-ink")}>
            −{pct}%
          </button>
        ))}
      </div>
      <div aria-live="polite" className="space-y-3 text-xs">
        {[{ liquidity: depth, proceeds: baseline }, { liquidity: remaining, proceeds: stressed }].map(({ liquidity, proceeds }) => (
          <div key={liquidity}>
            <div className="num mb-1.5 flex justify-between gap-2">
              <span className="text-mute">{formatUsd(liquidity, { compact: true })} liquidity</span>
              <strong>{formatUsd(proceeds)} out</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-card">
              <div className={cn("h-full rounded-full", liquidity === depth ? "bg-ink" : "bg-watch")} style={{ width: `${100 * proceeds / value}%` }} />
            </div>
          </div>
        ))}
        <p className="font-semibold">{formatUsd(baseline - stressed)} less for the same sale</p>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-mute">
        {demo ? "Example reserves" : "CoinGecko reserves"} modeled as one balanced pool at a fixed starting price. Both bars are estimates. Jupiter routes can differ.
      </p>
    </section>
  );
}
