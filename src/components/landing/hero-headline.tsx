"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, type ReactNode } from "react";
import { BRAND_TILES } from "@/components/ui/token-avatar";

const CG = "https://coin-images.coingecko.com/coins/images";
const TOKENS = [
  { name: "Jupiter", symbol: "JUP", src: `${CG}/34188/large/jup.png` },
  { name: "Bonk", symbol: "BONK", src: `${CG}/28600/large/bonk.jpg` },
  { name: "Solana", symbol: "SOL", src: `${CG}/4128/large/solana.png` },
  { name: "USD Coin", symbol: "USDC", src: `${CG}/6319/large/usdc.png` },
];

/**
 * The product's own mark in miniature: the hold-score ring, on a dark app-icon tile.
 * Same arc, same colours as the score rings in the app.
 */
function ScoreTile({ score, color }: { score: number; color: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const arc = 0.78;
  return (
    <span className="grid size-full place-items-center bg-[radial-gradient(120%_120%_at_30%_0%,#2a2a2a_0%,#141414_60%)]">
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
        <g transform="rotate(129 50 50)">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth="9" strokeDasharray={`${arc * c} ${c}`} strokeLinecap="round" />
          <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeDasharray={`${(score / 100) * arc * c} ${c}`} strokeLinecap="round" />
        </g>
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize="30" fontWeight="700" letterSpacing="-1.5" style={{ fontFamily: "var(--font-geist)" }}>
          {score}
        </text>
      </svg>
    </span>
  );
}

const VERDICTS: { name: string; node: ReactNode }[] = [
  { name: "Still safe, hold score 94", node: <ScoreTile score={94} color="#22c55e" /> },
  { name: "Watch closely, hold score 52", node: <ScoreTile score={52} color="#f59e0b" /> },
  { name: "Exit recommended, hold score 21", node: <ScoreTile score={21} color="#ef4444" /> },
];

/** An app-icon-sized tile set into the line of type. Click to cycle; it also cycles on its own. */
function Tile({ items, offset = 0, label }: { items: { name: string; node: ReactNode }[]; offset?: number; label: string }) {
  const [i, setI] = useState(offset % items.length);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % items.length), 2600 + offset * 350);
    return () => clearInterval(id);
  }, [items.length, offset]);
  const item = items[i];
  return (
    <button
      type="button"
      onClick={() => setI((n) => (n + 1) % items.length)}
      aria-label={`${label}: ${item.name}. Show next`}
      className="relative mx-[0.12em] inline-block size-[0.86em] -translate-y-[0.06em] overflow-hidden rounded-[24%] align-middle shadow-[0_6px_16px_-6px_rgb(0_0_0/0.35)] ring-1 ring-inset ring-black/10 transition-transform hover:-rotate-6 hover:scale-105"
    >
      <span key={i} className="absolute inset-0 animate-[swap-in_420ms_cubic-bezier(0.2,0.8,0.2,1)]">
        {item.node}
      </span>
    </button>
  );
}

const tokenItems = TOKENS.map((t) => {
  const brand = BRAND_TILES[t.symbol];
  return {
    name: t.name,
    node: (
      <span className="grid size-full place-items-center" style={{ background: brand?.bg ?? "#ffffff", padding: brand?.pad ? `${brand.pad * 100}%` : undefined }}>
        <img src={t.src} alt="" className={brand?.pad ? "size-full object-contain" : "size-full object-cover"} />
      </span>
    ),
  };
});

export function HeroHeadline() {
  return (
    <h1 className="text-center text-[2.7rem] font-[680] leading-[1.02] tracking-[-0.035em] sm:text-[4rem] lg:text-[4.6rem]">
      Is your <Tile items={tokenItems} label="Token" /> bag
      <br />
      still <Tile items={VERDICTS} label="Verdict" offset={0} /> safe
      <br />
      to <Tile items={tokenItems} offset={2} label="Token" /> hold?
    </h1>
  );
}
