import { ImageResponse } from "next/og";
import { VERDICT_COPY } from "@/lib/risk";
import { getTokenVerdict } from "@/lib/token-verdict";
import { isSolanaAddress } from "@/lib/utils";

const TONE = { safe: "#5c8cff", watch: "#f3b54a", exit: "#ff5a4f" } as const;

/** Square Blink image: the fan of light, the mark, the token and its current verdict. */
export async function GET(req: Request) {
  const mint = new URL(req.url).searchParams.get("mint") ?? "";
  const h = isSolanaAddress(mint) ? await getTokenVerdict(mint).catch(() => null) : null;
  const symbol = h?.facts.symbol ?? "TOKEN";
  const tone = h ? TONE[h.verdict] : "#5c8cff";

  const lines = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21;
    const x0 = 40 + t * 520;
    const bend = (t - 0.5) * 420;
    const c = 1 - Math.abs(t - 0.5) * 2;
    return { d: `M ${x0} 640 C ${x0 + bend * 0.1} 470, ${300 + bend * 0.8} 330, ${300 + bend * 1.5} -20`, w: 1 + c * 4, o: 0.2 + c * 0.6 };
  });

  return new ImageResponse(
    (
      <div style={{ width: 600, height: 600, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#000", position: "relative", color: "#eef2fc", fontFamily: "sans-serif" }}>
        <svg width="600" height="600" viewBox="0 0 600 600" style={{ position: "absolute", top: 0, left: 0 }}>
          <defs>
            <radialGradient id="g" cx="50%" cy="110%" r="80%">
              <stop offset="0%" stopColor="#2f6bff" stopOpacity="0.9" />
              <stop offset="60%" stopColor="#0b2fa8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="600" height="600" fill="url(#g)" />
          {lines.map((l, i) => (
            <path key={i} d={l.d} stroke="#5c8cff" strokeOpacity={l.o} strokeWidth={l.w} fill="none" />
          ))}
          <rect x="90" y="150" width="420" height="300" rx="36" fill="#000" fillOpacity="0.72" stroke="#96afff" strokeOpacity="0.25" />
        </svg>
        <svg width="72" height="72" viewBox="0 0 40 40" style={{ position: "relative" }}>
          <path d="M20 3 L37 20 L20 37 L3 20 Z" stroke="#b9cdff" strokeWidth="3.2" fill="none" strokeLinejoin="round" />
          <path d="M20 13.5 L26.5 20 L20 26.5 L13.5 20 Z" fill="#5c8cff" />
        </svg>
        <div style={{ display: "flex", marginTop: 22, fontSize: 46, fontWeight: 700, letterSpacing: -1, position: "relative" }}>Exit {symbol} safely</div>
        {h && (
          <div style={{ display: "flex", alignItems: "center", marginTop: 22, padding: "10px 22px", borderRadius: 999, border: `2px solid ${tone}`, color: tone, fontSize: 24, fontWeight: 600, position: "relative" }}>
            <div style={{ width: 12, height: 12, borderRadius: 999, background: tone, marginRight: 12 }} />
            {VERDICT_COPY[h.verdict].label}
          </div>
        )}
        <div style={{ display: "flex", marginTop: 26, fontSize: 20, color: "#949db3", position: "relative" }}>Routed by Jupiter</div>
      </div>
    ),
    { width: 600, height: 600, headers: { "cache-control": "public, max-age=300" } },
  );
}
