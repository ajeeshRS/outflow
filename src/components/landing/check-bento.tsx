import type { ReactNode } from "react";
import { SIGNAL_META } from "@/lib/risk";
import type { SignalKey } from "@/lib/types";
import { cn } from "@/lib/utils";

function Tile({ k, children, className }: { k: SignalKey; children: ReactNode; className?: string }) {
  const meta = SIGNAL_META[k];
  return (
    <article className={cn("card flex flex-col overflow-hidden rounded-panel", className)}>
      <div className="px-7 pt-7 text-center">
        <h3 className="font-display text-[1.35rem]">{meta.label}</h3>
        <p className="mx-auto mt-2 max-w-xs text-[0.95rem] leading-snug text-mute">{meta.question}</p>
      </div>
      <div className="mt-7 flex flex-1 items-end justify-center px-7">{children}</div>
      <p className="px-7 pb-5 pt-4 text-center text-xs text-dim">{meta.source}</p>
    </article>
  );
}

function Sheet({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("sheet w-full max-w-sm rounded-t-2xl border-b-0 p-5 shadow-soft", className)}>{children}</div>;
}

export function CheckBento() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Tile k="exitCost" className="lg:col-span-2">
        <Sheet className="max-w-xl">
          <p className="text-sm font-semibold">Selling your 2.4M SENATE</p>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {[
              ["25%", "3.9%", "text-watch"],
              ["50%", "7.3%", "text-watch"],
              ["75%", "10.5%", "text-exit"],
              ["All", "13.4%", "text-exit"],
            ].map(([s, c, t], i) => (
              <div key={s} className={cn("rounded-xl py-3 ring-1 ring-line", i === 1 && "bg-ink text-white ring-ink")}>
                <p className="text-sm font-semibold">{s}</p>
                <p className={cn("num mt-0.5 text-xs", i === 1 ? "text-white/70" : t)}>{c} cost</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[0.8rem] text-mute">Priced live by Jupiter for your exact balance.</p>
        </Sheet>
      </Tile>

      <Tile k="liquidity">
        <Sheet>
          <div className="flex items-baseline justify-between">
            <p className="num text-2xl font-semibold tracking-[-0.03em]">$19.4K</p>
            <p className="num text-sm font-semibold text-exit">−86% this week</p>
          </div>
          <svg viewBox="0 0 240 70" className="mt-3 h-16 w-full" aria-hidden>
            <defs>
              <linearGradient id="liq" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ef4444" stopOpacity="0.22" />
                <stop offset="1" stopColor="#ef4444" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 10 L40 12 L80 9 L110 18 L140 30 L170 46 L200 58 L240 62 L240 70 L0 70Z" fill="url(#liq)" />
            <path d="M0 10 L40 12 L80 9 L110 18 L140 30 L170 46 L200 58 L240 62" fill="none" stroke="#ef4444" strokeWidth="2.2" strokeLinejoin="round" />
          </svg>
        </Sheet>
      </Tile>

      <Tile k="authorities">
        <Sheet>
          {[
            ["Mint authority", "Revoked", false],
            ["Freeze authority", "Still on", true],
          ].map(([l, v, on]) => (
            <div key={l as string} className="flex items-center justify-between py-2 first:pt-0">
              <div>
                <p className="text-sm font-semibold">{l}</p>
                <p className={cn("text-xs", on ? "text-exit" : "text-mute")}>{v}</p>
              </div>
              <span className={cn("flex h-6 w-10 items-center rounded-full p-0.5", on ? "justify-end bg-exit-bar" : "bg-card-2")}>
                <span className="size-5 rounded-full bg-white shadow" />
              </span>
            </div>
          ))}
        </Sheet>
      </Tile>

      <Tile k="holders">
        <Sheet>
          <p className="text-sm font-semibold">Top 10 wallets own 58%</p>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full">
            <span className="w-[58%] bg-watch-bar" />
            <span className="w-[16%] bg-[#fcd38a]" />
            <span className="flex-1 bg-card-2" />
          </div>
          <div className="mt-3 flex justify-between text-xs text-mute">
            <span>Top 10</span>
            <span>Next 20</span>
            <span>Everyone else</span>
          </div>
        </Sheet>
      </Tile>

      <Tile k="sellPressure">
        <Sheet>
          <div className="flex justify-between text-sm font-semibold">
            <span className="text-safe">Buys 26%</span>
            <span className="text-exit">Sells 74%</span>
          </div>
          <div className="mt-3 flex h-3 gap-1">
            <span className="w-[26%] rounded-full bg-safe-bar" />
            <span className="flex-1 rounded-full bg-exit-bar" />
          </div>
          <p className="mt-3 text-xs text-mute">By USD volume, last 300 trades</p>
        </Sheet>
      </Tile>

      <Tile k="maturity">
        <Sheet>
          <p className="text-sm font-semibold">Pool created 2 days ago</p>
          <p className="mt-0.5 text-xs text-mute">pump.fun bonding curve, 41% to graduation</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-card-2">
            <span className="block h-full w-[41%] rounded-full bg-ink" />
          </div>
        </Sheet>
      </Tile>

      <article className="flex flex-col justify-between overflow-hidden rounded-panel bg-ink p-7 text-white md:col-span-2 lg:col-span-2">
        <div>
          <h3 className="font-display text-[1.35rem]">One hold score, 0 to 100</h3>
          <p className="mt-2 max-w-md text-[0.95rem] leading-snug text-white/60">
            Weighted by what hurts holders most. Any failing check caps the verdict, so a good average can&apos;t hide one serious problem.
          </p>
        </div>
        <div className="mt-8">
          <div className="flex h-3 gap-1">
            {(Object.keys(SIGNAL_META) as SignalKey[]).map((k, i) => (
              <span key={k} className="rounded-full" style={{ width: `${SIGNAL_META[k].weight * 100}%`, background: `rgb(255 255 255 / ${0.9 - i * 0.12})` }} />
            ))}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-white/70 sm:grid-cols-3">
            {(Object.keys(SIGNAL_META) as SignalKey[]).map((k) => (
              <li key={k} className="flex justify-between gap-3">
                <span>{SIGNAL_META[k].label}</span>
                <span className="num text-white">{Math.round(SIGNAL_META[k].weight * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      </article>
    </div>
  );
}
