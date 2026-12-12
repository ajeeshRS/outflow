import { VERDICT_COPY } from "@/lib/risk";
import type { SignalStatus, Verdict } from "@/lib/types";
import { cn } from "@/lib/utils";

export const verdictTone: Record<Verdict, { text: string; bg: string; ring: string; dot: string; hex: string }> = {
  safe: { text: "text-safe", bg: "bg-[#e9f7ee]", ring: "ring-safe/40", dot: "bg-safe-bar", hex: "#22c55e" },
  watch: { text: "text-watch", bg: "bg-[#fdf3e1]", ring: "ring-watch/40", dot: "bg-watch-bar", hex: "#f59e0b" },
  exit: { text: "text-exit", bg: "bg-[#fdecec]", ring: "ring-exit/40", dot: "bg-exit-bar", hex: "#ef4444" },
};

export const statusTone: Record<SignalStatus, { text: string; bar: string; hex: string; label: string }> = {
  good: { text: "text-safe", bar: "bg-safe-bar", hex: "#22c55e", label: "Fine" },
  warn: { text: "text-watch", bar: "bg-watch-bar", hex: "#f59e0b", label: "Watch" },
  bad: { text: "text-exit", bar: "bg-exit-bar", hex: "#ef4444", label: "Problem" },
  unknown: { text: "text-dim", bar: "bg-dim", hex: "#a1a1a1", label: "No data" },
};

export function VerdictBadge({ verdict, size = "md", className }: { verdict: Verdict; size?: "sm" | "md" | "lg"; className?: string }) {
  const t = verdictTone[verdict];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-semibold",
        t.text,
        t.bg,
        size === "sm" && "h-6 px-2.5 text-xs",
        size === "md" && "h-7 px-3 text-[0.8rem]",
        size === "lg" && "h-9 px-3.5 text-sm",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", t.dot)} aria-hidden />
      {VERDICT_COPY[verdict].label}
    </span>
  );
}

/** Hold score as an open arc. */
export function ScoreRing({ score, verdict, size = 56, stroke = 4, className, label = true }: { score: number; verdict: Verdict; size?: number; stroke?: number; className?: string; label?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const arc = 0.78;
  const filled = (score / 100) * arc * c;
  const tone = verdictTone[verdict];
  return (
    <div className={cn("relative grid shrink-0 place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[129deg]" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(20 20 20 / 0.08)" strokeWidth={stroke} strokeDasharray={`${arc * c} ${c}`} strokeLinecap="round" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone.hex} strokeWidth={stroke} strokeDasharray={`${filled} ${c}`} strokeLinecap="round" />
      </svg>
      {label && (
        <span className="num absolute font-semibold tracking-[-0.03em]" style={{ fontSize: size * 0.3 }} aria-label={`Hold score ${score} out of 100`}>
          {score}
        </span>
      )}
    </div>
  );
}

export function SignalMeter({ score, status, className }: { score: number | null; status: SignalStatus; className?: string }) {
  const t = statusTone[status];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[rgb(20_20_20/0.07)]", className)} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score ?? undefined} aria-label={t.label}>
      <div className={cn("h-full rounded-full", t.bar)} style={{ width: `${score ?? 8}%`, opacity: score == null ? 0.5 : 1 }} />
    </div>
  );
}
