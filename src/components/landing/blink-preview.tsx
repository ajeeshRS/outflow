import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/** What the exit Blink looks like when it unfurls in a Blink-aware client. Mirrors the real Action response. */
export function BlinkPreview({ className, symbol = "SENATE", cost = "13.4%", value = "$1,464" }: { className?: string; symbol?: string; cost?: string; value?: string }) {
  return (
    <figure className={cn("mx-auto w-full max-w-md", className)} aria-label="Preview of an exit Blink">
      <div className="sheet overflow-hidden rounded-panel shadow-pop">
        <div className="grid aspect-[2] place-items-center bg-ink text-white">
          <div className="flex flex-col items-center gap-3">
            <LogoMark className="size-9" />
            <p className="text-lg font-semibold tracking-[-0.02em]">Exit {symbol} safely</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#fca5a5]">
              <span className="size-1.5 rounded-full bg-exit-bar" /> Exit recommended
            </span>
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs text-mute">Example Blink · simulated data</p>
          <p className="mt-1 font-semibold">Sell {symbol} to USDC via Jupiter</p>
          <p className="mt-1.5 text-sm leading-relaxed text-mute">
            Selling the full {value} position costs about {cost} in this example. Smaller sells cost less. You see the exact amount before you sign.
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {["Sell 25%", "Sell 50%", "Sell all"].map((l) => (
              <span key={l} className="grid h-10 place-items-center rounded-full bg-ink text-sm font-semibold text-white">
                {l}
              </span>
            ))}
          </div>
          <div className="mt-2 flex h-10 items-center justify-between rounded-full bg-card pl-4 pr-1 text-sm text-mute">
            <span>Custom % to sell</span>
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink shadow-sm">Sell</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
