"use client";

import { ChevronRight, History } from "lucide-react";
import Link from "next/link";
import { useRecentWallets } from "@/lib/local";
import { shortAddress } from "@/lib/utils";

export function RecentWallets() {
  const { recent, clear } = useRecentWallets();
  if (!recent.length) return null;
  return (
    <section className="mt-10" aria-labelledby="recent-title">
      <div className="flex items-center justify-between">
        <h2 id="recent-title" className="flex items-center gap-2 text-sm font-semibold">
          <History className="size-4 text-dim" aria-hidden /> Checked before
        </h2>
        <button type="button" onClick={clear} className="text-xs text-dim hover:text-ink">
          Clear
        </button>
      </div>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-tile ring-1 ring-line">
        {recent.map((a) => (
          <li key={a}>
            <Link href={`/wallet/${a}`} className="flex items-center justify-between bg-white px-4 py-3.5 text-sm transition-colors hover:bg-card">
              <span className="num">{a === "demo" ? "Demo wallet" : shortAddress(a, 6)}</span>
              <ChevronRight className="size-4 text-dim" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
