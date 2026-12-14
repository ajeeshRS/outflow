import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ExitPlanner } from "@/components/app/exit-planner";
import { ScanError, ScanSkeleton } from "@/components/app/scan-states";
import { TokenActions } from "@/components/app/token-actions";
import { WalletHeader } from "@/components/app/wallet-header";
import { ButtonLink } from "@/components/ui/button";
import { TokenAvatar } from "@/components/ui/token-avatar";
import { ScoreRing, SignalMeter, statusTone, VerdictBadge, verdictTone } from "@/components/ui/verdict";
import { prettyDex, VERDICT_COPY } from "@/lib/risk";
import { getHolding } from "@/lib/scan";
import type { Holding } from "@/lib/types";
import { cn, formatAmount, formatPrice, formatSignedPct, formatUsd, isSolanaAddress } from "@/lib/utils";

type Params = PageProps<"/wallet/[address]/[mint]">["params"];

export default function TokenPage({ params }: PageProps<"/wallet/[address]/[mint]">) {
  return (
    <Suspense fallback={<ScanSkeleton />}>
      <TokenDetail params={params} />
    </Suspense>
  );
}

async function TokenDetail({ params }: { params: Params }) {
  const { address: rawAddress, mint } = await params;
  const address = decodeURIComponent(rawAddress);
  const { res, holding } = await getHolding(address, mint);
  if (!res.ok) return <ScanError res={res} />;
  const scan = res.scan;

  if (!holding) {
    return (
      <>
        <WalletHeader scan={scan} />
        <div className="py-16 text-center">
          <h2 className="font-display text-2xl">This wallet doesn&apos;t hold that token anymore</h2>
          <p className="mt-3 text-mute">It may have been sold, or it&apos;s a balance too small for us to score.</p>
          <ButtonLink href={`/wallet/${address}`} className="mt-8">
            Back to holdings
          </ButtonLink>
        </div>
      </>
    );
  }

  const h = holding;
  const f = h.facts;
  return (
    <>
      <WalletHeader scan={scan} />
      <Link href={`/wallet/${address}`} className="mb-6 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> All bags
      </Link>

      {/* Token header */}
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <TokenAvatar symbol={f.symbol} image={f.image} size={56} />
          <div>
            <h2 className="font-display text-[2rem] leading-none">{f.symbol}</h2>
            <p className="mt-2 text-sm text-mute">
              {f.name}
              {isSolanaAddress(f.mint) && (
                <a href={`https://www.geckoterminal.com/solana/tokens/${f.mint}`} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-dim hover:text-ink">
                  CoinGecko <ExternalLink className="size-3" aria-hidden />
                </a>
              )}
            </p>
          </div>
        </div>
        <dl className="flex gap-8 text-right">
          <div>
            <dt className="text-xs text-mute">Price</dt>
            <dd className="num mt-1 font-semibold">
              {formatPrice(f.priceUsd)}{" "}
              {f.change24h != null && <span className={cn("text-xs", f.change24h >= 0 ? "text-safe" : "text-exit")}>{formatSignedPct(f.change24h)}</span>}
            </dd>
          </div>
          {h.pnl?.unrealizedUsd != null && Math.abs(h.pnl.unrealizedUsd) >= 0.5 && (
            <div>
              <dt className="text-xs text-mute">{h.pnl.avgBuyPriceUsd != null ? `You paid ${formatPrice(h.pnl.avgBuyPriceUsd)} avg` : "Unrealized"}</dt>
              <dd className={cn("num mt-1 font-semibold", h.pnl.unrealizedUsd >= 0 ? "text-safe" : "text-exit")}>
                {h.pnl.unrealizedUsd >= 0 ? "+" : "−"}
                {formatUsd(Math.abs(h.pnl.unrealizedUsd))}
                {h.pnl.costBasisUsd ? <span className="ml-1 text-xs font-normal">{formatSignedPct((h.pnl.unrealizedUsd / h.pnl.costBasisUsd) * 100, 0)}</span> : null}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-mute">Your bag</dt>
            <dd className="num mt-1 font-semibold">
              {formatUsd(h.valueUsd)} <span className="text-xs font-normal text-mute">{formatAmount(h.amount)}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-6">
          <VerdictPanel h={h} wallet={address} />
          <section aria-labelledby="signals-title">
            <h3 id="signals-title" className="mb-4 mt-10 font-display text-xl">
              The six checks
            </h3>
            <ul className="grid gap-3 sm:grid-cols-2">
              {h.signals.map((s) => (
                <li key={s.key} className="sheet flex flex-col rounded-tile p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-mute">{s.label}</p>
                    <span className={cn("text-xs font-semibold", statusTone[s.status].text)}>{statusTone[s.status].label}</span>
                  </div>
                  <p className="mt-3 font-semibold leading-snug">{s.headline}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-mute">{s.detail}</p>
                  <div className="mt-auto pt-5">
                    <SignalMeter score={s.score} status={s.status} />
                    <div className="mt-2.5 flex items-center justify-between gap-3 text-[0.7rem] text-dim">
                      <span className="truncate">{scan.isDemo ? "Example data" : s.key === "exitCost" ? f.kind === "stable" ? "Exempt" : h.exit.source === "jupiter" ? "Jupiter quote" : h.exit.source === "estimate" ? "CoinGecko liquidity estimate" : "Quote unavailable" : s.source}</span>
                      <span className="num shrink-0 text-mute">{s.score == null ? "no data" : `${s.score}/100`}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <MarketFacts h={h} />
        </div>
        <div className="lg:sticky lg:top-24">
          <ExitPlanner holding={h} walletAddress={address} />
        </div>
      </div>
    </>
  );
}

function VerdictPanel({ h, wallet }: { h: Holding; wallet: string }) {
  return (
    <section aria-label="Verdict" className="card relative overflow-hidden rounded-panel p-6 sm:p-8">
      <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center">
        <ScoreRing score={h.score} verdict={h.verdict} size={132} stroke={7} />
        <div className="min-w-0 flex-1">
          <VerdictBadge verdict={h.verdict} size="lg" />
          <p className="mt-4 text-xl font-semibold leading-snug tracking-[-0.02em]">{VERDICT_COPY[h.verdict].description}</p>
          <ul className="mt-4 space-y-2">
            {h.reasons.map((r) => (
              <li key={r} className="flex gap-2.5 text-mute">
                <span className={cn("mt-[9px] size-1.5 shrink-0 rounded-full", verdictTone[h.verdict].dot)} aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="relative mt-8 border-t border-line pt-6">
        <TokenActions holding={h} wallet={wallet} />
      </div>
    </section>
  );
}

function MarketFacts({ h }: { h: Holding }) {
  const f = h.facts;
  const rows: [string, string][] = [
    ["Liquidity", formatUsd(f.liquidityUsd, { compact: true })],
    ["24h volume", formatUsd(f.volume24hUsd, { compact: true })],
    ["Market cap", formatUsd(f.marketCapUsd, { compact: true })],
    ["Holders", f.holders?.count ? f.holders.count.toLocaleString("en-US") : "—"],
    ["Main pool", f.topPool ? `${f.topPool.name} on ${prettyDex(f.topPool.dex)}` : "—"],
    ["Pools tracked", f.poolCount ? String(f.poolCount) : "—"],
    ["GeckoTerminal score", f.gtScore != null ? `${Math.round(f.gtScore)}/100` : "—"],
    ["Listed on CoinGecko", f.listed ? "Yes" : "No"],
  ];
  return (
    <section aria-labelledby="facts-title">
      <h3 id="facts-title" className="mb-4 mt-10 font-display text-xl">
        Market facts
      </h3>
      <dl className="grid overflow-hidden rounded-tile ring-1 ring-line sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3.5 text-sm sm:odd:border-r">
            <dt className="text-mute">{k}</dt>
            <dd className="num truncate text-right">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
