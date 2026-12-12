import { CircleAlert } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { ScanResult } from "@/lib/scan";

export function ScanError({ res }: { res: Extract<ScanResult, { ok: false }> }) {
  const title =
    res.reason === "invalid" ? "That address doesn't look right" : res.reason === "empty" ? "Nothing to check here" : res.reason === "busy" ? "Market data is busy" : "We couldn't reach Solana";
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-exit/10 ring-1 ring-exit/30">
        <CircleAlert className="size-5 text-exit" aria-hidden />
      </span>
      <h1 className="mt-6 font-display text-2xl">{title}</h1>
      <p className="mt-3 leading-relaxed text-mute">{res.message}</p>
      <div className="mt-8 flex justify-center gap-2">
        <ButtonLink href="/app">Check another wallet</ButtonLink>
        <ButtonLink href="/wallet/demo" variant="secondary">
          Open the demo
        </ButtonLink>
      </div>
    </div>
  );
}

const STEPS = ["Reading balances from Solana", "Pricing tokens on CoinGecko", "Checking pools, holders and trades", "Quoting your exits on Jupiter"];

/** Loading state that says what's happening; scans can take a few seconds on the public API. */
export function ScanSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="mb-8">
        <div className="skeleton h-3 w-14" />
        <div className="skeleton mt-3 h-7 w-56" />
        <div className="mt-6 h-px bg-line" />
      </div>
      <div className="card rounded-panel p-6 sm:p-8">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton mt-3 h-10 w-48" />
        <div className="skeleton mt-8 h-3 w-full rounded-full" />
        <ol className="mt-8 grid gap-3 text-sm text-mute sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-3 opacity-0 animate-rise" style={{ animationDelay: `${i * 900}ms` }}>
              <span className="relative grid size-5 place-items-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-ink/40" />
                <span className="size-2 rounded-full bg-ink" />
              </span>
              {s}
            </li>
          ))}
        </ol>
      </div>
      <ul className="mt-12 space-y-2.5">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="sheet flex items-center gap-4 rounded-tile p-5">
            <div className="skeleton size-10 rounded-full" />
            <div className="flex-1">
              <div className="skeleton h-3.5 w-20" />
              <div className="skeleton mt-2 h-3 w-40" />
            </div>
            <div className="skeleton h-6 w-24 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Loading state for the content under the wallet tabs (the account bar and tabs stay put). */
export function TabContentSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="flex flex-col items-center pb-6 pt-2">
        <div className="skeleton h-12 w-44 rounded-2xl" />
        <div className="skeleton mt-3 h-4 w-32" />
      </div>
      <div className="skeleton h-16 w-full rounded-2xl" />
      <ul className="mt-8 space-y-1">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex items-center gap-3 px-3 py-3">
            <div className="skeleton size-11 rounded-[24%]" />
            <div className="flex-1">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton mt-2 h-3 w-40" />
            </div>
            <div className="flex flex-col items-end">
              <div className="skeleton h-3.5 w-16" />
              <div className="skeleton mt-2 h-3 w-10" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
