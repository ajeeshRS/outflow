"use client";

import { Check, Copy, RefreshCw } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { rescanWallet } from "@/app/actions";
import type { WalletScan } from "@/lib/types";
import { cn, shortAddress } from "@/lib/utils";

/** "Checked 3 min ago", ticking on the client. */
export function CheckedAgo({ iso }: { iso: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  const mins = now == null ? 0 : Math.floor((now - new Date(iso).getTime()) / 60_000);
  return <>Checked {mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : `${Math.floor(mins / 60)} h ago`}</>;
}

/** Deterministic two-tone avatar from the address, like a wallet account icon. */
export function AccountAvatar({ address, size = 36 }: { address: string; size?: number }) {
  const h = [...address].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      aria-hidden
      className="shrink-0 rounded-full ring-1 ring-inset ring-black/5"
      style={{ width: size, height: size, background: `linear-gradient(135deg, hsl(${h} 80% 62%), hsl(${(h + 70) % 360} 75% 48%))` }}
    />
  );
}

/** Account row: avatar, address, copy, a status line, and a re-check button. */
export function AccountBar({ address, isDemo, status }: { address: string; isDemo: boolean; status: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-3">
      <AccountAvatar address={isDemo ? "demo-wallet" : address} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <h1 className="num truncate text-[0.95rem] font-semibold">{isDemo ? "Demo wallet" : shortAddress(address, 4)}</h1>
          {!isDemo && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(address);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="grid size-7 place-items-center rounded-full text-mute transition-colors hover:bg-card hover:text-ink"
              aria-label={copied ? "Address copied" : "Copy address"}
            >
              {copied ? <Check className="size-3.5 text-safe" /> : <Copy className="size-3.5" />}
            </button>
          )}
        </div>
        <p className="text-xs text-mute">{status}</p>
      </div>
      <button
        type="button"
        onClick={() => start(() => rescanWallet(address))}
        disabled={pending}
        className="grid size-10 place-items-center rounded-full bg-card text-ink transition-colors hover:bg-card-2 disabled:opacity-60"
        aria-label={pending ? "Checking again" : "Check again"}
        title="Check again"
      >
        <RefreshCw className={cn("size-4", pending && "animate-spin")} aria-hidden />
      </button>
    </div>
  );
}

/**
 * Segmented tabs. The pill looks plain at rest; the liquid feel is only in the glide:
 * the leading edge races ahead and the trailing edge catches up, so the pill stretches like a
 * droplet and squashes for a beat before settling. It moves on click, before the route loads.
 */
const EDGE_FAST = "300ms cubic-bezier(0.3, 0.8, 0.25, 1)";
const EDGE_SLOW = "520ms cubic-bezier(0.65, 0, 0.25, 1) 70ms";

export function WalletTabs({ address }: { address: string }) {
  const pathname = usePathname();
  const base = `/wallet/${address}`;
  const tabs = [
    { href: base, label: "Holdings" },
    { href: `${base}/digest`, label: "Digest" },
    { href: `${base}/alerts`, label: "Alerts" },
  ];
  const routeIndex = Math.max(
    0,
    tabs.findIndex((t, i) => (i === 0 ? pathname === base : pathname.startsWith(t.href))),
  );
  // Optimistic: remember which tab was clicked from which path; once the path changes, the route wins.
  const [clicked, setClicked] = useState<{ index: number; from: string } | null>(null);
  const active = clicked && clicked.from === pathname ? clicked.index : routeIndex;

  // Track direction and a move counter (to restart the squash) whenever the active tab changes.
  const [glide, setGlide] = useState({ at: active, dir: 0, moves: 0 });
  if (glide.at !== active) setGlide({ at: active, dir: active > glide.at ? 1 : -1, moves: glide.moves + 1 });

  const seg = "((100% - 0.5rem) / 3)";
  const n = tabs.length - 1;
  const transition = glide.dir === 0 ? "none" : glide.dir > 0 ? `right ${EDGE_FAST}, left ${EDGE_SLOW}` : `left ${EDGE_FAST}, right ${EDGE_SLOW}`;

  const geometry = {
    left: `calc(0.25rem + ${active} * ${seg})`,
    right: `calc(0.25rem + ${n - active} * ${seg})`,
    transition,
  };
  const ease = "560ms cubic-bezier(0.3, 0.7, 0.3, 1)";
  const pair = glide.moves % 2 ? "a" : "b";

  return (
    <nav aria-label="Wallet sections" className="relative mt-6 grid grid-cols-3 rounded-full bg-card p-1">
      {/* Solid pill under the labels: what you see at rest. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-1 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08),0_2px_8px_-2px_rgb(0_0_0/0.08)]"
        style={{ ...geometry, animation: glide.moves ? `liquid-${pair} ${ease}` : undefined }}
      />
      {/* Glass lens over the labels: only visible mid-glide, refracting the text beneath it. */}
      <span
        aria-hidden
        className="liquid-lens pointer-events-none absolute inset-y-1 z-20 rounded-full"
        style={{ ...geometry, animation: glide.moves ? `lens-${pair} ${ease}` : undefined }}
      />
      {tabs.map((t, i) => (
        <Link
          key={t.href}
          href={t.href}
          onClick={() => setClicked({ index: i, from: pathname })}
          aria-current={i === routeIndex ? "page" : undefined}
          className={cn(
            "relative z-10 rounded-full py-2 text-center text-sm font-semibold transition-colors duration-300",
            i === active ? "text-ink" : "text-mute hover:text-ink",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Header for pages outside the tab group (token detail): account row only. */
export function WalletHeader({ scan }: { scan: Pick<WalletScan, "address" | "scannedAt" | "isDemo"> }) {
  return (
    <div className="mb-8">
      <AccountBar address={scan.address} isDemo={scan.isDemo} status={scan.isDemo ? "Example data" : <CheckedAgo iso={scan.scannedAt} />} />
    </div>
  );
}
