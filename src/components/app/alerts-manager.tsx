"use client";

import { BellOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { TokenAvatar } from "@/components/ui/token-avatar";
import { VerdictBadge } from "@/components/ui/verdict";
import { evaluateAlert, type HoldAlert, useAlerts } from "@/lib/local";
import type { Holding, WalletScan } from "@/lib/types";
import { cn, formatUsd } from "@/lib/utils";
import { AlertDialog } from "./alert-dialog";

function ruleText(a: HoldAlert) {
  if (a.kind === "liquidity_below") return `Liquidity drops below ${formatUsd(a.threshold ?? 0, { compact: true })}`;
  if (a.kind === "exit_cost_above") return `Exit cost rises above ${a.threshold}%`;
  return "Verdict gets worse";
}

export function AlertsManager({ scan }: { scan: WalletScan }) {
  const { alerts, remove } = useAlerts(scan.address);
  const [target, setTarget] = useState<Holding | null>(null);
  const holdingFor = (mint: string) => scan.holdings.find((h) => h.facts.mint === mint);
  const candidates = scan.holdings.filter((h) => h.facts.kind === "token");

  return (
    <div className="space-y-8">
      <section aria-labelledby="alerts-title">
        <h2 id="alerts-title" className="mb-1 px-3 text-sm font-semibold text-mute">
          Your alerts
        </h2>
        {alerts.length === 0 ? (
          <div className="rounded-2xl bg-card px-6 py-8 text-center">
            <BellOff className="mx-auto size-6 text-mute" aria-hidden />
            <p className="mt-3 font-semibold">No alerts yet</p>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-mute">Pick a bag below to hear about thinning liquidity, a pricier exit, or a worse verdict.</p>
          </div>
        ) : (
          <ul>
            {alerts.map((a) => {
              const h = holdingFor(a.mint);
              const fired = evaluateAlert(a, h);
              return (
                <li key={a.id} className="flex items-center gap-3 rounded-2xl px-3 py-3">
                  <TokenAvatar symbol={a.symbol} image={h?.facts.image ?? null} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{a.symbol}</p>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", fired ? "bg-[#fdf3e1] text-watch" : "bg-card text-mute")}>{fired ? "Triggered" : "Quiet"}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-mute">{fired ?? (h ? ruleText(a) : `${ruleText(a)}. No longer in this wallet.`)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      remove(a.id);
                      toast(`Alert on ${a.symbol} removed`);
                    }}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-card hover:text-exit"
                    aria-label={`Remove alert on ${a.symbol}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="add-title">
        <h2 id="add-title" className="mb-1 px-3 text-sm font-semibold text-mute">
          Add an alert
        </h2>
        <ul>
          {candidates.map((h) => (
            <li key={h.facts.mint}>
              <button type="button" onClick={() => setTarget(h)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-card">
                <TokenAvatar symbol={h.facts.symbol} image={h.facts.image} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{h.facts.symbol}</span>
                  <span className="block truncate text-sm text-mute">Liquidity {formatUsd(h.facts.liquidityUsd, { compact: true })}</span>
                </span>
                <VerdictBadge verdict={h.verdict} size="sm" />
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-ink">
                  <Plus className="size-4" aria-hidden />
                </span>
              </button>
            </li>
          ))}
          {!candidates.length && <li className="px-3 py-3 text-sm text-mute">No bags to set alerts on yet.</li>}
        </ul>
        <p className="mt-4 px-3 text-xs leading-relaxed text-dim">Alerts live on this device and are checked each time you open Hold Safe.</p>
      </section>
      {target && <AlertDialog holding={target} wallet={scan.address} open onOpenChange={(o) => !o && setTarget(null)} />}
    </div>
  );
}
