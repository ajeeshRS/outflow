/* eslint-disable @next/next/no-img-element -- token logos come from arbitrary hosts (IPFS, Arweave, CDNs) */
import { cn } from "@/lib/utils";

/**
 * Logos that are transparent or round need the brand's own tile colour, or the icon floats on
 * the page (SOL) or shows tinted corners (USDC). `pad` insets the mark inside the tile.
 */
export const BRAND_TILES: Record<string, { bg: string; pad?: number }> = {
  SOL: { bg: "#000000", pad: 0.22 },
  WSOL: { bg: "#000000", pad: 0.22 },
  USDC: { bg: "#2775ca" },
  USDT: { bg: "#26a17b" },
};

const TINTS = ["#e8efff", "#fdeee4", "#e9f7ee", "#f3e9fd", "#fff6d6", "#e4f5f7"];
const INKS = ["#2f5bd3", "#c2551b", "#1d7a45", "#7a3cc2", "#8a6a00", "#1b7480"];

/** Token logo. `shape="tile"` gives the app-icon look used in headlines and product frames. */
export function TokenAvatar({ symbol, image, size = 40, shape = "tile", className }: { symbol: string; image: string | null; size?: number; shape?: "round" | "tile"; className?: string }) {
  const i = [...symbol].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TINTS.length;
  const brand = image ? BRAND_TILES[symbol.toUpperCase()] : undefined;
  return (
    <span
      className={cn("relative grid shrink-0 place-items-center overflow-hidden ring-1 ring-inset ring-black/[0.06]", shape === "round" ? "rounded-full" : "rounded-[24%]", className)}
      style={{ width: size, height: size, background: brand?.bg ?? (image ? "#ffffff" : TINTS[i]), padding: brand?.pad ? size * brand.pad : undefined }}
    >
      {image ? (
        <img src={image} alt="" width={size} height={size} loading="lazy" className={cn("size-full", brand?.pad ? "object-contain" : "object-cover")} referrerPolicy="no-referrer" />
      ) : (
        <span className="font-bold tracking-[-0.04em]" style={{ fontSize: size * 0.34, color: INKS[i] }} aria-hidden>
          {symbol.slice(0, 2).toUpperCase()}
        </span>
      )}
    </span>
  );
}
