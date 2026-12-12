"use client";

import { ArrowRight, BellRing, CalendarClock, Zap } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { buttonClass } from "@/components/ui/button";
import { TokenAvatar } from "@/components/ui/token-avatar";
import { FromTo } from "@/components/ui/from-to";
import { VerdictBadge } from "@/components/ui/verdict";
import { useDegenMarks, useSnapshots } from "@/lib/local";
import type { Holding, Snapshot, SnapshotEntry, Verdict, WalletScan } from "@/lib/types";
import { cn, formatPct, formatSignedPct, formatUsd } from "@/lib/utils";

const RANK: Record<Verdict, number> = { safe: 0, watch: 1, exit: 2 };
type Kind = "worse" | "better" | "new" | "steady";
interface Change {
  h: Holding;
  prev: SnapshotEntry | null;
  kind: Kind;
  line: React.ReactNode;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function pickBaseline(scan: WalletScan, snapshots: Snapshot[]): Snapshot | null {
  if (scan.previous) return scan.previous;
  const now = new Date(scan.scannedAt).getTime();
  const older = snapshots.filter((s) => now - new Date(s.takenAt).getTime() > 3_600_000);
  if (!older.length) return null;
  // Closest to a week ago, without going past it if we can help it.
  const week = now - 7 * 86_400_000;
  return older.reduce((best, s) => (Math.abs(new Date(s.takenAt).getTime() - week) < Math.abs(new Date(best.takenAt).getTime() - week) ? s : best));
}

function describe(h: Holding, prev: SnapshotEntry): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const l0 = prev.liquidityUsd;
  const l1 = h.facts.liquidityUsd;
  if (l0 && l1) {
    const d = ((l1 - l0) / l0) * 100;
    if (Math.abs(d) >= 15) parts.push(`Liquidity ${d < 0 ? "down" : "up"} ${formatPct(Math.abs(d), 0)}, from ${formatUsd(l0, { compact: true })} to ${formatUsd(l1, { compact: true })}`);
  }
  const c0 = prev.exitCostPct;
  const c1 = h.exit.costPct;
  if (c0 != null && c1 != null && Math.abs(c1 - c0) >= 1)
    parts.push(
      <span key="c">
        Exit cost <FromTo from={formatPct(c0, 1)} to={formatPct(c1, 1)} />
      </span>,
    );
  if (!parts.length)
    parts.push(
      <span key="s">
        Hold score <FromTo from={prev.score} to={h.score} />
      </span>,
    );
  return parts.map((p, i) => (
    <span key={i}>
      {i > 0 && ". "}
      {p}
    </span>
  ));
}

export function WeeklyDigest({ scan }: { scan: WalletScan }) {
  const { snapshots, record } = useSnapshots(scan.address);
  const { marks } = useDegenMarks(scan.address);
  useEffect(() => {
    if (!scan.isDemo) record(scan);
  }, [scan, record]);

  const baseline = useMemo(() => pickBaseline(scan, snapshots), [scan, snapshots]);

  const { changes, gone } = useMemo(() => {
    if (!baseline) return { changes: [] as Change[], gone: [] as SnapshotEntry[] };
    const prevBy = new Map(baseline.entries.map((e) => [e.mint, e]));
    const changes: Change[] = scan.holdings.map((h) => {
      const prev = prevBy.get(h.facts.mint) ?? null;
      if (!prev) return { h, prev, kind: "new" as Kind, line: h.reasons[0] ?? "New in your wallet" };
      const dv = RANK[h.verdict] - RANK[prev.verdict];
      const ds = h.score - prev.score;
      const kind: Kind = dv > 0 || (dv === 0 && ds <= -8) ? "worse" : dv < 0 || (dv === 0 && ds >= 8) ? "better" : "steady";
      return { h, prev, kind, line: describe(h, prev) };
    });
    const now = new Set(scan.holdings.map((h) => h.facts.mint));
    return { changes, gone: baseline.entries.filter((e) => !now.has(e.mint)) };
  }, [baseline, scan.holdings]);

  if (!baseline) return <FirstWeek scan={scan} />;

  const by = (k: Kind) => changes.filter((c) => c.kind === k);
  const worse = by("worse");
  const better = by("better");
  const fresh = by("new");
  const steady = by("steady");
  const dTotal = baseline.totalUsd ? ((scan.totalUsd - baseline.totalUsd) / baseline.totalUsd) * 100 : null;

  const todo = scan.holdings
    .filter((h) => !marks.includes(h.facts.mint))
    .flatMap((h): { h: Holding; kind: "exit" | "alert"; text: string }[] => {
      const prev = baseline.entries.find((e) => e.mint === h.facts.mint);
      if (h.verdict === "exit") {
        const was = prev?.exitCostPct != null && h.exit.costPct != null && h.exit.costPct > prev.exitCostPct + 0.5 ? ` Last time it cost ${formatPct(prev.exitCostPct, 1)}.` : "";
        return [{ h, kind: "exit", text: `Sell ${h.facts.symbol} while exiting costs ${formatPct(h.exit.costPct ?? 0, 1)}.${was}` }];
      }
      if (h.verdict === "watch" && (!prev || prev.verdict === "safe")) return [{ h, kind: "alert", text: `Set an alert on ${h.facts.symbol}. ${h.reasons[0] ? `${h.reasons[0]}.` : ""}`.trim() }];
      return [];
    })
    .slice(0, 3);

  return (
    <div>
      {/* Week summary, in the same shape as the wallet balance */}
      <section aria-labelledby="week-title" className="pb-6 pt-2 text-center">
        <h2 id="week-title" className="text-sm font-semibold text-mute">
          {fmtDate(baseline.takenAt)} to {fmtDate(scan.scannedAt)}
        </h2>
        <p className="num mt-2 text-[2.75rem] font-semibold leading-none tracking-[-0.045em] sm:text-[3.25rem]">{formatUsd(scan.totalUsd)}</p>
        <p className="mt-3 text-[0.95rem]">
          {dTotal != null && (
            <span className={cn("num font-semibold", dTotal >= 0 ? "text-safe" : "text-exit")}>
              {dTotal >= 0 ? "+" : "−"}
              {formatUsd(Math.abs(scan.totalUsd - baseline.totalUsd))} ({formatSignedPct(dTotal, 1)})
            </span>
          )}{" "}
          <span className="text-mute">this week</span>
        </p>
      </section>

      <dl className="grid grid-cols-4 divide-x divide-line rounded-2xl bg-card py-3 text-center">
        {[
          { n: worse.length, l: "Worse", c: "text-exit" },
          { n: better.length, l: "Safer", c: "text-safe" },
          { n: fresh.length, l: "New", c: "text-ink" },
          { n: gone.length, l: "Gone", c: "text-ink" },
        ].map((s) => (
          <div key={s.l} className="px-2">
            <dd className={cn("num text-xl font-semibold", s.n ? s.c : "text-dim")}>{s.n}</dd>
            <dt className="text-xs text-mute">{s.l}</dt>
          </div>
        ))}
      </dl>

      {todo.length > 0 && (
        <section className="mt-8" aria-labelledby="todo-title">
          <h2 id="todo-title" className="mb-1 px-3 text-sm font-semibold text-mute">
            Worth doing this week
          </h2>
          <ul>
            {todo.map((t) => (
              <li key={t.h.facts.mint} className="flex items-center gap-3 rounded-2xl px-3 py-3">
                <TokenAvatar symbol={t.h.facts.symbol} image={t.h.facts.image} size={44} />
                <p className="min-w-0 flex-1 text-[0.95rem] leading-snug">{t.text}</p>
                <Link
                  href={`/wallet/${scan.address}/${t.h.facts.mint}${t.kind === "exit" ? "#exit" : ""}`}
                  className={buttonClass(t.kind === "exit" ? "primary" : "secondary", "sm", "shrink-0")}
                >
                  {t.kind === "exit" ? <Zap className="size-3.5" aria-hidden /> : <BellRing className="size-3.5" aria-hidden />}
                  {t.kind === "exit" ? "Exit" : "Alert"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 space-y-6">
        <ChangeList title="Got worse" items={worse} address={scan.address} />
        <ChangeList title="Got safer" items={better} address={scan.address} />
        <ChangeList title="New this week" items={fresh} address={scan.address} />
        <ChangeList title="Held steady" items={steady} address={scan.address} compact />
        {gone.length > 0 && (
          <section>
            <h2 className="mb-1 px-3 text-sm font-semibold text-mute">Sold or gone</h2>
            <p className="px-3 py-2 text-[0.95rem]">{gone.map((g) => g.symbol).join(", ")}</p>
          </section>
        )}
      </div>
    </div>
  );
}

function ChangeList({ title, items, address, compact }: { title: string; items: Change[]; address: string; compact?: boolean }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-1 px-3 text-sm font-semibold text-mute">{title}</h2>
      <ul>
        {items.map(({ h, prev, line }) => (
          <li key={h.facts.mint}>
            <Link href={`/wallet/${address}/${h.facts.mint}`} className="flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-card">
              <TokenAvatar symbol={h.facts.symbol} image={h.facts.image} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{h.facts.symbol}</p>
                {!compact && <p className="mt-0.5 truncate text-sm text-mute">{line}</p>}
              </div>
              {prev && prev.verdict !== h.verdict && (
                <span className="hidden items-center gap-1.5 sm:flex">
                  <VerdictBadge verdict={prev.verdict} size="sm" className="opacity-50" />
                  <ArrowRight className="size-3.5 text-dim" aria-label="changed to" />
                </span>
              )}
              <VerdictBadge verdict={h.verdict} size="sm" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FirstWeek({ scan }: { scan: WalletScan }) {
  const counts = { safe: 0, watch: 0, exit: 0 } as Record<Verdict, number>;
  scan.holdings.forEach((h) => counts[h.verdict]++);
  const rows: { v: Verdict; label: string; dot: string }[] = [
    { v: "exit", label: "Exit recommended", dot: "bg-exit-bar" },
    { v: "watch", label: "Watch closely", dot: "bg-watch-bar" },
    { v: "safe", label: "Still safe", dot: "bg-safe-bar" },
  ];
  return (
    <div className="pt-4 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-card">
        <CalendarClock className="size-6 text-ink" aria-hidden />
      </span>
      <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em]">Your first digest starts today</h2>
      <p className="mx-auto mt-2 max-w-sm text-[0.95rem] leading-relaxed text-mute">
        We saved this check as your baseline on this device. Come back later this week to see what changed.
      </p>

      <div className="mt-8 text-left">
        <h3 className="mb-1 px-3 text-sm font-semibold text-mute">Today&apos;s baseline</h3>
        <ul className="rounded-2xl bg-card p-1">
          {rows.map((r) => (
            <li key={r.v} className="flex items-center gap-3 px-3 py-3">
              <span className={cn("size-2.5 shrink-0 rounded-full", r.dot)} aria-hidden />
              <span className="flex-1 text-[0.95rem]">{r.label}</span>
              <span className="num font-semibold">{counts[r.v]}</span>
            </li>
          ))}
        </ul>
      </div>

      <Link href={`/wallet/${scan.address}`} className={buttonClass("secondary", "md", "mt-8 w-full")}>
        Back to holdings
      </Link>
    </div>
  );
}
