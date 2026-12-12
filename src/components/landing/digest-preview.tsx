import { FromTo } from "@/components/ui/from-to";
import { TokenAvatar } from "@/components/ui/token-avatar";
import { VerdictBadge } from "@/components/ui/verdict";
import { cn } from "@/lib/utils";

export function DigestPreview({ className }: { className?: string }) {
  return (
    <div className={cn("sheet mx-auto w-full max-w-md rounded-panel p-6 shadow-pop", className)} aria-label="Example weekly digest">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-lg font-semibold tracking-[-0.02em]">Your week</p>
        <p className="text-sm text-mute">Dec 5 to Dec 12</p>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          { n: 2, l: "got worse", c: "text-exit" },
          { n: 2, l: "got safer", c: "text-safe" },
          { n: 1, l: "new bag", c: "text-ink" },
        ].map((s) => (
          <div key={s.l} className="card rounded-2xl px-4 py-3">
            <p className={cn("num text-2xl font-semibold tracking-[-0.03em]", s.c)}>{s.n}</p>
            <p className="text-xs text-mute">{s.l}</p>
          </div>
        ))}
      </div>
      <ul className="mt-4 divide-y divide-line">
        {[
          { s: "SENATE", img: null, l: "Liquidity down 86%, from $142K to $19.4K", v: "exit" as const },
          { s: "JUP", img: "https://coin-images.coingecko.com/coins/images/34188/large/jup.png", l: <>Hold score <FromTo from={80} to={94} /></>, v: "safe" as const },
          { s: "GRORP", img: null, l: "New this week, still on a bonding curve", v: "watch" as const },
        ].map((r) => (
          <li key={r.s} className="flex items-center gap-3 py-3.5">
            <TokenAvatar symbol={r.s} image={r.img} size={34} shape="tile" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{r.s}</p>
              <p className="truncate text-[0.8rem] text-mute">{r.l}</p>
            </div>
            <VerdictBadge verdict={r.v} size="sm" />
          </li>
        ))}
      </ul>
      <div className="card mt-2 rounded-2xl p-4 text-sm">
        <p className="font-semibold">Worth doing this week</p>
        <p className="mt-1 text-mute">Sell SENATE while exiting costs 13.4%. Last week it cost 1.9%.</p>
      </div>
    </div>
  );
}
