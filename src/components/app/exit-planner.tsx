"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useConnectModal } from "@/components/app/connect-modal";
import { VersionedTransaction } from "@solana/web3.js";
import { ArrowDown, Check, ChevronRight, Copy, ExternalLink, Loader2, Share2, Zap } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/button";
import { TokenAvatar } from "@/components/ui/token-avatar";
import type { Holding } from "@/lib/types";
import { cn, formatAmount, formatPct, formatUsd, isSolanaAddress } from "@/lib/utils";

const SIZES = [25, 50, 75, 100] as const;
type Size = (typeof SIZES)[number];
type Q = { costPct: number | null; receiveUsd: number | null; route: string[]; source: "jupiter" | "estimate" | "none" };

function estimate(h: Holding, pct: number): Q {
  const v = h.valueUsd * (pct / 100);
  const l = h.facts.liquidityUsd;
  if (!l) return { costPct: null, receiveUsd: null, route: [], source: "none" };
  const cost = Math.min(99, (v / (l / 2 + v)) * 100 + 0.3);
  return { costPct: cost, receiveUsd: v * (1 - cost / 100), route: h.exit.route, source: "estimate" };
}

const noop = () => () => {};

function b64ToBytes(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function ExitPlanner({ holding, walletAddress }: { holding: Holding; walletAddress: string }) {
  const h = holding;
  const { facts } = h;
  const live = isSolanaAddress(facts.mint) && facts.kind !== "stable";
  const [size, setSize] = useState<Size>(h.verdict === "exit" ? 100 : 50);
  const [liveQuotes, setQuotes] = useState<Partial<Record<Size, Q | "error">>>({});
  const estimates = useMemo(() => Object.fromEntries(SIZES.map((s) => [s, estimate(h, s)])) as Record<Size, Q>, [h]);
  const quotes = live ? liveQuotes : estimates;
  const [busy, setBusy] = useState(false);
  const [sig, setSig] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { open: openConnect } = useConnectModal();

  // Price all four sizes at once so the trade-off is visible before choosing.
  useEffect(() => {
    let cancelled = false;
    if (!live) return;
    SIZES.forEach(async (s) => {
      const amount = h.amount * (s / 100);
      const params = new URLSearchParams({ mint: facts.mint, amount: String(amount), decimals: String(facts.decimals), valueUsd: String(h.valueUsd * (s / 100)) });
      try {
        const res = await fetch(`/api/quote?${params}`);
        const json = res.ok ? ((await res.json()) as Q) : null;
        if (!cancelled) setQuotes((q) => ({ ...q, [s]: json ?? estimate(h, s) }));
      } catch {
        if (!cancelled) setQuotes((q) => ({ ...q, [s]: "error" }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [facts.mint, facts.decimals, h, live]);

  const q = quotes[size];
  const quote = q && q !== "error" ? q : null;
  const sellAmount = h.amount * (size / 100);
  const sellValue = h.valueUsd * (size / 100);

  const actionUrl = `${origin}/api/actions/exit?mint=${facts.mint}`;
  const blinkUrl = `https://dial.to/?action=${encodeURIComponent(`solana-action:${actionUrl}`)}`;
  const isLocal = /localhost|127\.0\.0\.1/.test(origin);
  const foreignWallet = useMemo(() => publicKey && walletAddress !== "demo" && publicKey.toBase58() !== walletAddress, [publicKey, walletAddress]);

  async function sell() {
    if (!publicKey) return openConnect();
    setBusy(true);
    setSig(null);
    try {
      const res = await fetch(`/api/actions/exit?mint=${facts.mint}&pct=${size}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ account: publicKey.toBase58() }),
      });
      const json = (await res.json()) as { transaction?: string; message?: string };
      if (!res.ok || !json.transaction) throw new Error(json.message ?? "Couldn't prepare the swap.");
      const tx = VersionedTransaction.deserialize(b64ToBytes(json.transaction));
      const signature = await sendTransaction(tx, connection, { maxRetries: 3 });
      setSig(signature);
      toast.success(`Sell order sent for ${formatAmount(sellAmount)} ${facts.symbol}`, {
        description: "Confirming on Solana…",
        action: { label: "View", onClick: () => window.open(`https://solscan.io/tx/${signature}`, "_blank") },
      });
      connection
        .confirmTransaction(signature, "confirmed")
        .then((r) => (r.value.err ? toast.error("The swap failed on-chain. Your tokens are unchanged.") : toast.success(`Sold ${facts.symbol} for USDC`)))
        .catch(() => {});
    } catch (e) {
      const msg = (e as Error).message ?? "";
      toast.error(/reject|cancel/i.test(msg) ? "You cancelled the swap. Nothing was sent." : msg || "Couldn't prepare the swap.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="exit" aria-labelledby="exit-title" className="card scroll-mt-24 rounded-panel p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 id="exit-title" className="font-display text-xl">
          Prepare exit
        </h2>
        <span className="text-xs text-mute">{live ? "Live quote from Jupiter" : facts.kind === "stable" ? "Already a stablecoin" : "Estimate from pool depth"}</span>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="How much to sell">
        {SIZES.map((s) => {
          const sq = quotes[s];
          const c = sq && sq !== "error" ? sq.costPct : null;
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={size === s}
              onClick={() => setSize(s)}
              className={cn(
                "rounded-2xl px-1 py-3 text-center ring-1 transition-[background-color,box-shadow]",
                size === s ? "bg-ink text-white ring-ink" : "bg-white ring-transparent hover:ring-line-strong",
              )}
            >
              <span className="block text-sm font-semibold">{s === 100 ? "All" : `${s}%`}</span>
              <span className={cn("num mt-1 block text-[0.7rem]", size === s ? "text-white/70" : c == null ? "text-dim" : c >= 10 ? "text-exit" : c >= 3 ? "text-watch" : "text-mute")}>
                {sq === undefined ? "…" : c == null ? "no route" : `${formatPct(c, c < 1 ? 2 : 1)} cost`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Swap preview: two stacked sides joined by a round arrow, like a wallet's swap screen */}
      <div className="relative mt-5 space-y-1">
        <SwapSide label="You sell" amount={formatAmount(sellAmount)} usd={formatUsd(sellValue)} symbol={facts.symbol} image={facts.image} />
        <span className="absolute left-1/2 top-1/2 z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white ring-4 ring-card" aria-hidden>
          <ArrowDown className="size-4 text-ink" />
        </span>
        <SwapSide
          label="You receive"
          amount={q === undefined ? null : quote?.receiveUsd != null ? quote.receiveUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}
          usd={quote?.receiveUsd != null ? formatUsd(quote.receiveUsd) : q === undefined ? null : "No route right now"}
          symbol="USDC"
          image="https://coin-images.coingecko.com/coins/images/6319/large/usdc.png"
        />
      </div>

      <dl className="mt-3 divide-y divide-line rounded-2xl bg-white px-4 text-sm">
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-mute">Exit cost</dt>
          <dd className={cn("num font-semibold", quote?.costPct == null ? "text-dim" : quote.costPct >= 10 ? "text-exit" : quote.costPct >= 3 ? "text-watch" : "text-safe")}>
            {quote?.costPct != null && quote.receiveUsd != null
              ? // Dollars lost at the live marginal rate, so they agree with the percentage.
                `−${formatUsd((quote.receiveUsd * quote.costPct) / Math.max(1, 100 - quote.costPct))} (${formatPct(quote.costPct, quote.costPct < 1 ? 2 : 1)})`
              : "—"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-mute">Route</dt>
          <dd className="flex min-w-0 flex-wrap items-center justify-end gap-1 text-right font-medium">
            {quote?.route.length
              ? quote.route.map((r, i) => (
                  <span key={r} className="inline-flex items-center gap-1">
                    {i > 0 && <ChevronRight className="size-3.5 text-dim" aria-hidden />}
                    {r}
                  </span>
                ))
              : "—"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-mute">Max slippage</dt>
          <dd className="font-medium">1%</dd>
        </div>
      </dl>
      {live && <p className="mt-3 text-xs leading-relaxed text-mute">Routed only through established DEXes, so your wallet recognises every program it signs. We test-run the swap before your wallet sees it.</p>}

      {quote?.costPct != null && size === 100 && quote.costPct >= 5 && (quotes[50] as Q | undefined)?.costPct != null && (
        <p className="mt-4 rounded-xl bg-watch/10 p-3 text-xs leading-relaxed text-watch ring-1 ring-watch/25">
          Selling half now costs {formatPct((quotes[50] as Q).costPct!, 1)}. Splitting the exit into two sells can save money if the pool holds up.
        </p>
      )}

      <div className="mt-6 space-y-2">
        {live ? (
          <Button size="lg" className="w-full" onClick={sell} disabled={busy || !quote}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Zap className="size-4" aria-hidden />}
            {!publicKey ? "Connect wallet to sell" : busy ? "Waiting for your wallet…" : `Sell ${size === 100 ? "all" : `${size}%`} for USDC`}
          </Button>
        ) : (
          <p className="rounded-xl bg-white p-3 text-center text-xs text-mute">
            {facts.kind === "stable" ? "Nothing to exit: this is already a dollar." : "This is a demo token, so there's nothing to sell. Check a real wallet to sell for real."}
          </p>
        )}
        {foreignWallet && <p className="text-center text-xs text-watch">Your connected wallet isn&apos;t the one you&apos;re viewing. The sell uses its own {facts.symbol} balance.</p>}
        {sig && (
          <a href={`https://solscan.io/tx/${sig}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 text-xs text-ink hover:underline">
            View transaction on Solscan <ExternalLink className="size-3" aria-hidden />
          </a>
        )}
      </div>

      {live && (
        <div className="mt-6 border-t border-line pt-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Share2 className="size-4 text-ink" aria-hidden /> Share this exit as a Blink
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-mute">Anyone holding {facts.symbol} can open it from X, Discord or a Blink-aware wallet and sell their own bag.</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(blinkUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className={buttonClass("secondary", "sm", "flex-1")}
            >
              {copied ? <Check className="size-3.5 text-safe" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
              {copied ? "Copied" : "Copy Blink link"}
            </button>
            <a href={actionUrl} target="_blank" rel="noreferrer" className={buttonClass("ghost", "sm")}>
              Action JSON <ExternalLink className="size-3" aria-hidden />
            </a>
          </div>
          {isLocal && <p className="mt-2 text-[0.7rem] text-dim">Blinks need a public URL. Deploy first, then share.</p>}
        </div>
      )}
    </section>
  );
}

function SwapSide({ label, amount, usd, symbol, image }: { label: string; amount: string | null; usd: string | null; symbol: string; image: string | null }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-4">
      <p className="text-sm text-mute">{label}</p>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        {amount == null ? (
          <span className="skeleton h-8 w-32 rounded-lg" />
        ) : (
          <p className="num min-w-0 truncate text-[1.75rem] font-semibold leading-tight tracking-[-0.035em]">{amount}</p>
        )}
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-card py-1 pl-1 pr-3">
          <TokenAvatar symbol={symbol} image={image} size={26} shape="round" />
          <span className="max-w-[7rem] truncate text-sm font-semibold">{symbol}</span>
        </span>
      </div>
      <p className="num mt-1 text-sm text-mute">{usd ?? <span className="skeleton inline-block h-3.5 w-16 align-middle" />}</p>
    </div>
  );
}
