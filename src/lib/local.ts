"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Holding, Snapshot, Verdict, WalletScan } from "./types";

/**
 * On-device state: degen marks, alerts, scan history and recent wallets.
 * Nothing about a user's wallet leaves the browser except the address they asked us to scan.
 */

const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  if (cache.has(key)) return cache.get(key) as T;
  let value = fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) value = JSON.parse(raw) as T;
  } catch {}
  cache.set(key, value);
  return value;
}

function write<T>(key: string, value: T) {
  cache.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key) cache.delete(e.key);
    cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(subscribe, () => read(key, fallback), () => fallback);
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = read(key, fallback);
    write(key, typeof next === "function" ? (next as (p: T) => T)(prev) : next);
  }, [key, fallback]);
  return [value, set] as const;
}

/* ---------- Degen marks ---------- */
const EMPTY: string[] = [];
export function useDegenMarks(address: string) {
  const [marks, setMarks] = useStored<string[]>(`hs:degen:${address}`, EMPTY);
  const toggle = useCallback((mint: string) => setMarks((m) => (m.includes(mint) ? m.filter((x) => x !== mint) : [...m, mint])), [setMarks]);
  return { marks, isMarked: (mint: string) => marks.includes(mint), toggle };
}

/* ---------- Alerts ---------- */
export type AlertKind = "liquidity_below" | "exit_cost_above" | "verdict_worse";
export interface HoldAlert {
  id: string;
  wallet: string;
  mint: string;
  symbol: string;
  kind: AlertKind;
  threshold: number | null;
  /** Verdict when the alert was set, for "verdict_worse" */
  baseline: Verdict;
  createdAt: string;
}

const NO_ALERTS: HoldAlert[] = [];
export function useAlerts(wallet?: string) {
  const [all, setAll] = useStored<HoldAlert[]>("hs:alerts", NO_ALERTS);
  const alerts = wallet ? all.filter((a) => a.wallet === wallet) : all;
  const add = useCallback((a: Omit<HoldAlert, "id" | "createdAt">) => setAll((l) => [...l, { ...a, id: crypto.randomUUID(), createdAt: new Date().toISOString() }]), [setAll]);
  const remove = useCallback((id: string) => setAll((l) => l.filter((a) => a.id !== id)), [setAll]);
  return { alerts, add, remove };
}

const RANK: Record<Verdict, number> = { safe: 0, watch: 1, exit: 2 };
export function evaluateAlert(alert: HoldAlert, holding: Holding | undefined): string | null {
  if (!holding) return null;
  const sym = holding.facts.symbol;
  if (alert.kind === "liquidity_below" && alert.threshold != null && (holding.facts.liquidityUsd ?? 0) < alert.threshold) {
    return `${sym} liquidity dropped below $${alert.threshold.toLocaleString("en-US")}`;
  }
  if (alert.kind === "exit_cost_above" && alert.threshold != null && (holding.exit.costPct ?? 0) > alert.threshold) {
    return `Exiting ${sym} now costs more than ${alert.threshold}%`;
  }
  if (alert.kind === "verdict_worse" && RANK[holding.verdict] > RANK[alert.baseline]) {
    return `${sym} moved from "${alert.baseline}" to "${holding.verdict}"`;
  }
  return null;
}

/* ---------- Scan history (for the weekly digest) ---------- */
const NO_SNAPSHOTS: Snapshot[] = [];
export function toSnapshot(scan: WalletScan): Snapshot {
  return {
    takenAt: scan.scannedAt,
    totalUsd: scan.totalUsd,
    entries: scan.holdings.map((h) => ({
      mint: h.facts.mint,
      symbol: h.facts.symbol,
      score: h.score,
      verdict: h.verdict,
      valueUsd: h.valueUsd,
      liquidityUsd: h.facts.liquidityUsd,
      exitCostPct: h.exit.costPct,
    })),
  };
}

export function useSnapshots(address: string) {
  const [list, setList] = useStored<Snapshot[]>(`hs:history:${address}`, NO_SNAPSHOTS);
  const record = useCallback(
    (scan: WalletScan) =>
      setList((l) => {
        const last = l[l.length - 1];
        // One snapshot every 6 hours is plenty for a weekly view.
        if (last && new Date(scan.scannedAt).getTime() - new Date(last.takenAt).getTime() < 6 * 3_600_000) return l;
        return [...l, toSnapshot(scan)].slice(-60);
      }),
    [setList],
  );
  return { snapshots: list, record };
}

/* ---------- Recent wallets ---------- */
const NO_RECENT: string[] = [];
export function useRecentWallets() {
  const [recent, setRecent] = useStored<string[]>("hs:recent", NO_RECENT);
  const push = useCallback((addr: string) => setRecent((r) => [addr, ...r.filter((x) => x !== addr)].slice(0, 5)), [setRecent]);
  const clear = useCallback(() => setRecent([]), [setRecent]);
  return { recent, push, clear };
}
