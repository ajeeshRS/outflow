"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { type AlertKind, useAlerts } from "@/lib/local";
import type { Holding } from "@/lib/types";
import { cn, formatPct, formatUsd } from "@/lib/utils";

function roundNice(n: number) {
  if (n <= 0) return 1000;
  const mag = 10 ** Math.floor(Math.log10(n));
  return Math.max(1000, Math.round(n / mag) * mag);
}

export function AlertDialog({ holding, wallet, open, onOpenChange }: { holding: Holding; wallet: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { add } = useAlerts();
  const id = useId();
  const liq = holding.facts.liquidityUsd ?? 0;
  const cost = holding.exit.costPct ?? 0;
  const [kind, setKind] = useState<AlertKind>("liquidity_below");
  const [liqLine, setLiqLine] = useState(String(roundNice(liq * 0.6)));
  const [costLine, setCostLine] = useState(String(Math.max(2, Math.ceil(cost * 2))));

  const options: { kind: AlertKind; title: string; body: string }[] = [
    { kind: "liquidity_below", title: "Liquidity drops below a line", body: `It's ${formatUsd(liq, { compact: true })} now.` },
    { kind: "exit_cost_above", title: "Exiting gets too expensive", body: `Selling all of it costs ${formatPct(cost, cost < 1 ? 2 : 1)} now.` },
    { kind: "verdict_worse", title: "The verdict gets worse", body: `It's "${holding.verdict === "safe" ? "Still safe" : holding.verdict === "watch" ? "Watch closely" : "Exit recommended"}" now.` },
  ];

  function save() {
    const threshold = kind === "liquidity_below" ? Number(liqLine) : kind === "exit_cost_above" ? Number(costLine) : null;
    if (threshold != null && (!Number.isFinite(threshold) || threshold <= 0)) {
      toast.error("Enter a number above zero for the alert line.");
      return;
    }
    add({ wallet, mint: holding.facts.mint, symbol: holding.facts.symbol, kind, threshold, baseline: holding.verdict });
    toast.success(`Alert set for ${holding.facts.symbol}`, { description: "We check it every time you open Hold Safe and in your weekly digest." });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`Alert me about ${holding.facts.symbol}`} description="Pick what should get your attention.">
        <fieldset className="space-y-2">
          <legend className="sr-only">Alert type</legend>
          {options.map((o) => (
            <label
              key={o.kind}
              className={cn(
                "flex cursor-pointer gap-3 rounded-2xl p-4 ring-1 transition-colors",
                kind === o.kind ? "bg-card ring-ink" : "ring-line hover:bg-card",
              )}
            >
              <input type="radio" name={id} value={o.kind} checked={kind === o.kind} onChange={() => setKind(o.kind)} className="mt-1 accent-[#141414]" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">{o.title}</span>
                <span className="mt-0.5 block text-xs text-mute">{o.body}</span>
                {kind === o.kind && o.kind !== "verdict_worse" && (
                  <span className="mt-3 flex items-center gap-2 text-sm">
                    <span className="text-mute">{o.kind === "liquidity_below" ? "Alert below $" : "Alert above"}</span>
                    <input
                      inputMode="decimal"
                      value={o.kind === "liquidity_below" ? liqLine : costLine}
                      onChange={(e) => (o.kind === "liquidity_below" ? setLiqLine : setCostLine)(e.target.value.replace(/[^\d.]/g, ""))}
                      className="num h-9 w-28 rounded-xl bg-card px-3 outline-none ring-1 ring-line-strong focus:ring-ink"
                      aria-label={o.kind === "liquidity_below" ? "Liquidity threshold in dollars" : "Exit cost threshold in percent"}
                    />
                    {o.kind === "exit_cost_above" && <span className="text-mute">%</span>}
                  </span>
                )}
              </span>
            </label>
          ))}
        </fieldset>
        <p className="mt-4 text-xs leading-relaxed text-dim">Alerts live on this device. Nothing is sent anywhere.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Set alert</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
