"use client";

import { BellRing, Check, ChevronRight, LogOut, MoreHorizontal, ShieldCheck, ShieldOff, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { TokenAvatar } from "@/components/ui/token-avatar";
import { VerdictBadge, verdictTone } from "@/components/ui/verdict";
import { estimateExit, VERDICT_COPY } from "@/lib/risk";
import { evaluateAlert, useAlerts, useDegenMarks, useSnapshots } from "@/lib/local";
import type { Holding, Verdict, WalletScan } from "@/lib/types";
import { cn, formatAmount, formatSignedPct, formatUsd } from "@/lib/utils";
import { AlertDialog } from "./alert-dialog";

type Filter = "all" | Verdict | "degen";
const NO_MARKS: string[] = [];
const NO_ALERTS: ReturnType<typeof useAlerts>["alerts"] = [];

const SOURCE_LABEL: Record<WalletScan["dataSource"], string> = {
  "coingecko-pro": "CoinGecko Onchain API",
  "coingecko-demo": "CoinGecko Onchain API",
  "geckoterminal-public": "CoinGecko Onchain (public API)",
  demo: "Example data",
};

/** `preview` renders the same UI without this device's saved alerts and degen marks (landing page). */
export function HoldingsDashboard({ scan, preview = false }: { scan: WalletScan; preview?: boolean }) {
  const degen = useDegenMarks(scan.address);
  const marks = preview ? NO_MARKS : degen.marks;
  const isMarked = (mint: string) => marks.includes(mint);
  const toggle = degen.toggle;
  const stored = useAlerts(scan.address).alerts;
  const alerts = preview ? NO_ALERTS : stored;
  const { record } = useSnapshots(scan.address);
  const [filter, setFilter] = useState<Filter>("all");
  const [alertFor, setAlertFor] = useState<Holding | null>(null);

  useEffect(() => {
    if (!scan.isDemo && !preview) record(scan);
  }, [scan, record, preview]);

  const tracked = useMemo(() => scan.holdings.filter((h) => !marks.includes(h.facts.mint)), [scan.holdings, marks]);
  const degens = useMemo(() => scan.holdings.filter((h) => marks.includes(h.facts.mint)), [scan.holdings, marks]);
  const by = (v: Verdict) => tracked.filter((h) => h.verdict === v);
  const sum = tracked.reduce((a, h) => a + h.valueUsd, 0);
  const exitValue = by("exit").reduce((a, h) => a + h.valueUsd, 0);

  const mostExposed = tracked.flatMap(({ facts, valueUsd }) => {
    if (facts.kind !== "token" || !facts.liquidityUsd) return [];
    const base = estimateExit(facts, valueUsd).receiveUsd;
    const half = estimateExit({ ...facts, liquidityUsd: facts.liquidityUsd / 2 }, valueUsd).receiveUsd;
    if (base == null || half == null || base - half < 1) return [];
    return [{ facts, loss: base - half }];
  }).sort((a, b) => b.loss - a.loss)[0];

  // Portfolio 24h change, the way wallets show it: today's value against yesterday's.
  const day = useMemo(() => {
    let then = 0;
    let now = 0;
    for (const h of tracked) {
      const ch = h.facts.change24h;
      if (ch == null || ch <= -100) continue;
      now += h.valueUsd;
      then += h.valueUsd / (1 + ch / 100);
    }
    return then > 0 ? { v: now - then, pct: ((now - then) / then) * 100 } : null;
  }, [tracked]);

  const fired = useMemo(
    () => alerts.map((a) => evaluateAlert(a, scan.holdings.find((h) => h.facts.mint === a.mint))).filter(Boolean) as string[],
    [alerts, scan.holdings],
  );

  const rowProps = (h: Holding) => ({
    h,
    address: scan.address,
    degen: isMarked(h.facts.mint),
    onAlert: () => setAlertFor(h),
    onDegen: () => {
      const was = isMarked(h.facts.mint);
      toggle(h.facts.mint);
      toast(was ? `${h.facts.symbol} is back in your risk totals` : `${h.facts.symbol} marked as an intentional degen`);
    },
  });

  const attention = tracked.filter((h) => h.verdict !== "safe");
  const fine = by("safe");
  const filtered = filter === "degen" ? degens : filter === "all" ? null : by(filter);

  return (
    <div>
      {/* Balance */}
      <section aria-label="Portfolio" className="pb-6 pt-2 text-center">
        <p className="num text-[2.75rem] font-semibold leading-none tracking-[-0.045em] sm:text-[3.25rem]">{formatUsd(sum)}</p>
        {day ? (
          <p className="mt-3 text-[0.95rem]">
            <span className={cn("num font-semibold", day.v >= 0 ? "text-safe" : "text-exit")}>
              {day.v >= 0 ? "+" : "−"}
              {formatUsd(Math.abs(day.v))}
              <span className="ml-2">{formatSignedPct(day.pct, 2)}</span>
            </span>
            <span className="ml-2 text-mute">today</span>
          </p>
        ) : (
          <p className="mt-3 text-[0.95rem] text-mute">
            Across {tracked.length} scored {tracked.length === 1 ? "bag" : "bags"}
          </p>
        )}
      </section>

      {/* Status */}
      <StatusCard exit={by("exit").length} watch={by("watch").length} exitValue={exitValue} onShow={(f) => setFilter(f)} hasBags={tracked.length > 0} />

      {mostExposed && (
        <Link href={`/wallet/${scan.address}/${mostExposed.facts.mint}#exit`} className="mt-3 flex items-center gap-3 rounded-2xl bg-card px-4 py-3.5 hover:ring-1 hover:ring-line">
          <TokenAvatar symbol={mostExposed.facts.symbol} image={mostExposed.facts.image} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">Stress test · {mostExposed.facts.symbol}</p>
            <p className="text-sm text-mute">If liquidity halves, a full sale could return {formatUsd(mostExposed.loss)} less in our model.</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-mute" aria-hidden />
        </Link>
      )}

      {fired.length > 0 && (
        <div role="status" className="mt-3 flex items-start gap-3 rounded-2xl bg-[#fdf3e1] px-4 py-3.5 text-sm">
          <BellRing className="mt-0.5 size-4 shrink-0 text-watch" aria-hidden />
          <div>
            <p className="font-semibold text-watch">{fired.length === 1 ? "An alert went off" : `${fired.length} alerts went off`}</p>
            <ul className="mt-0.5 text-ink/70">
              {fired.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mt-8 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter holdings">
        {(
          [
            ["all", "All", tracked.length],
            ["exit", "Exit", by("exit").length],
            ["watch", "Watch", by("watch").length],
            ["safe", "Safe", fine.length],
            ...(degens.length ? ([["degen", "Degen", degens.length]] as const) : []),
          ] as [Filter, string, number][]
        ).map(([f, label, n]) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors",
              filter === f ? "bg-ink text-white" : "bg-card text-ink hover:bg-card-2",
            )}
          >
            {label}
            <span className={cn("num text-xs", filter === f ? "text-white/60" : "text-mute")}>{n}</span>
          </button>
        ))}
      </div>

      {/* Lists */}
      <div className="mt-4 space-y-6">
        {filtered ? (
          filtered.length ? (
            <TokenList items={filtered} rowProps={rowProps} />
          ) : (
            <p className="rounded-2xl bg-card px-4 py-8 text-center text-sm text-mute">
              {filter === "exit" ? "No bags need an exit." : filter === "watch" ? "Nothing to watch right now." : filter === "degen" ? "No bags marked as degen." : "No bags here."}
            </p>
          )
        ) : (
          <>
            {attention.length > 0 && <TokenList title="Needs attention" items={attention} rowProps={rowProps} />}
            {fine.length > 0 && <TokenList title="Looks fine" items={fine} rowProps={rowProps} />}
            {degens.length > 0 && <TokenList title="Marked as degen" items={degens} rowProps={rowProps} />}
            {!scan.holdings.length && <p className="rounded-2xl bg-card px-4 py-8 text-center text-sm text-mute">None of the tokens in this wallet trade on a market we can price.</p>}
          </>
        )}
      </div>

      <Footnote scan={scan} />
      {alertFor && <AlertDialog holding={alertFor} wallet={scan.address} open onOpenChange={(o) => !o && setAlertFor(null)} />}
    </div>
  );
}

function StatusCard({ exit, watch, exitValue, onShow, hasBags }: { exit: number; watch: number; exitValue: number; onShow: (f: Filter) => void; hasBags: boolean }) {
  if (!hasBags) return null;
  if (exit > 0) {
    return (
      <button type="button" onClick={() => onShow("exit")} className="flex w-full items-center gap-3 rounded-2xl bg-[#fdecec] px-4 py-3.5 text-left transition-colors hover:bg-[#fbe2e2]">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-exit-bar text-white">
          <LogOut className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-exit">
            {exit} {exit === 1 ? "bag" : "bags"} to exit
          </span>
          <span className="block text-sm text-ink/70">
            {formatUsd(exitValue)} is flagged for review{watch ? `, and ${watch} more to watch` : ""}.
          </span>
        </span>
        <ChevronRight className="size-4 text-exit" aria-hidden />
      </button>
    );
  }
  if (watch > 0) {
    return (
      <button type="button" onClick={() => onShow("watch")} className="flex w-full items-center gap-3 rounded-2xl bg-[#fdf3e1] px-4 py-3.5 text-left transition-colors hover:bg-[#fbecd0]">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-watch-bar text-white">
          <BellRing className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-watch">
            {watch} {watch === 1 ? "bag" : "bags"} to watch
          </span>
          <span className="block text-sm text-ink/70">Nothing needs an exit yet.</span>
        </span>
        <ChevronRight className="size-4 text-watch" aria-hidden />
      </button>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-[#e9f7ee] px-4 py-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-safe-bar text-white">
        <Check className="size-4" strokeWidth={3} aria-hidden />
      </span>
      <span>
        <span className="block font-semibold text-safe">All bags look healthy</span>
        <span className="block text-sm text-ink/70">We&apos;ll flag anything that changes.</span>
      </span>
    </div>
  );
}

type RowProps = { h: Holding; address: string; degen: boolean; onAlert: () => void; onDegen: () => void };

function TokenList({ title, items, rowProps }: { title?: string; items: Holding[]; rowProps: (h: Holding) => RowProps }) {
  return (
    <section>
      {title && <h2 className="mb-1 px-3 text-sm font-semibold text-mute">{title}</h2>}
      <ul>
        {items.map((h) => (
          <HoldingRow key={h.facts.mint} {...rowProps(h)} />
        ))}
      </ul>
    </section>
  );
}

function HoldingRow({ h, address, degen, onAlert, onDegen }: RowProps) {
  const href = `/wallet/${address}/${h.facts.mint}`;
  const router = useRouter();
  const sym = h.facts.symbol;
  const flagged = h.verdict !== "safe";

  return (
    <li className={cn("group relative flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-card", degen && "opacity-60")}>
      <TokenAvatar symbol={sym} image={h.facts.image} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link href={href} className="min-w-0 truncate font-semibold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
            {sym}
          </Link>
          {flagged && (
            <>
              <VerdictBadge verdict={h.verdict} size="sm" className="hidden sm:inline-flex" />
              <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-semibold sm:hidden", verdictTone[h.verdict].text)}>
                <span className={cn("size-1.5 rounded-full", verdictTone[h.verdict].dot)} aria-hidden />
                {VERDICT_COPY[h.verdict].short}
              </span>
            </>
          )}
        </div>
        <p className="mt-0.5 truncate text-sm text-mute">{flagged ? h.reasons[0] : `${formatAmount(h.amount)} ${sym}`}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="num font-semibold">{formatUsd(h.valueUsd)}</p>
        <p className="mt-0.5 text-sm">
          {h.facts.change24h != null ? (
            <span className={cn("num", h.facts.change24h >= 0 ? "text-safe" : "text-exit")}>
              {formatSignedPct(h.facts.change24h, 2)}
              <span className="sr-only"> in 24 hours</span>
            </span>
          ) : (
            <span className="num text-mute">{flagged ? `${formatAmount(h.amount)} ${sym}` : ""}</span>
          )}
        </p>
      </div>
      <div className="relative z-10 -mr-1">
        <Menu>
          <MenuTrigger
            className="grid size-8 place-items-center rounded-full text-mute outline-none transition-colors hover:bg-card-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ink data-[state=open]:bg-card-2 data-[state=open]:text-ink"
            aria-label={`More actions for ${sym}`}
          >
            <MoreHorizontal className="size-4" />
          </MenuTrigger>
          <MenuContent>
            {flagged && !degen && (
              <MenuItem onSelect={() => router.push(`${href}#exit`)}>
                <Zap aria-hidden /> Prepare exit
              </MenuItem>
            )}
            <MenuItem onSelect={onAlert}>
              <BellRing aria-hidden /> Set liquidity alert
            </MenuItem>
            <MenuItem onSelect={onDegen}>
              {degen ? <ShieldCheck aria-hidden /> : <ShieldOff aria-hidden />}
              {degen ? "Track risk again" : "Mark as intentional degen"}
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </li>
  );
}

function Footnote({ scan }: { scan: WalletScan }) {
  const { skipped } = scan;
  const parts = [
    skipped.dust && `${skipped.dust} dust ${skipped.dust > 1 ? "balances" : "balance"} under $1`,
    skipped.unpriced && `${skipped.unpriced} ${skipped.unpriced > 1 ? "tokens" : "token"} with no real market (often spam airdrops, so don't interact with them)`,
    skipped.overLimit && `${skipped.overLimit} smaller ${skipped.overLimit > 1 ? "bags" : "bag"} past the check limit`,
  ].filter(Boolean);
  const source = scan.holdingsSource === "coingecko-wallet" ? "CoinGecko wallet and onchain APIs" : SOURCE_LABEL[scan.dataSource];
  return (
    <div className="mt-8 space-y-1 px-3 text-xs leading-relaxed text-dim">
      {parts.length > 0 && <p>Not scored: {parts.join("; ")}.</p>}
      <p>{scan.isDemo ? "Illustrative holdings and exit costs. Trading disabled." : `Data from ${source}. Exit costs use Jupiter quotes or pool depth estimates.`}</p>
    </div>
  );
}
