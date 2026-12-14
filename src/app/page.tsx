import Image from "next/image";
import { BellRing, Droplets, KeyRound, LogOut, ShieldOff, TrendingDown, Zap } from "lucide-react";
import { WalletInput } from "@/components/app/wallet-input";
import { BlinkPreview } from "@/components/landing/blink-preview";
import { CheckBento } from "@/components/landing/check-bento";
import { DigestPreview } from "@/components/landing/digest-preview";
import { HeroHeadline } from "@/components/landing/hero-headline";
import { ProductFrame } from "@/components/landing/product-frame";
import { SiteFooter, SiteHeader } from "@/components/landing/site-chrome";
import { ButtonLink } from "@/components/ui/button";
import { VerdictBadge } from "@/components/ui/verdict";
import type { Verdict } from "@/lib/types";

const AFTER_BUY = [
  { icon: Droplets, title: "Liquidity drains", body: "LPs pull out quietly. The chart looks fine until you try to sell." },
  { icon: KeyRound, title: "Controls stay on", body: "A live mint or freeze authority means someone can dilute or lock your tokens." },
  { icon: TrendingDown, title: "Holders head out", body: "Sell pressure can build even when the price looks steady." },
  { icon: LogOut, title: "Exits get pricey", body: "The bigger your bag relative to the pool, the more you lose just by selling." },
];

const VERDICTS: { v: Verdict; when: string; then: string }[] = [
  { v: "safe", when: "Every check is healthy, or the only soft spot is normal for this kind of token.", then: "Check again when you revisit your wallet." },
  { v: "watch", when: "One check has turned. Liquidity is thinning, a control is still on, or the pool is brand new.", then: "Set a threshold to check on your next visit." },
  { v: "exit", when: "Two checks are failing, or one is serious: a freeze key on an unlisted token, a honeypot, or an exit that already costs 25%.", then: "Compare sale sizes and stress-test the pool." },
];

const FAQ = [
  { q: "Do I need to connect my wallet?", a: "No. Paste any public address and Hold Safe reads it. You only connect a wallet when you choose to sell, and you sign that swap yourself." },
  { q: "Where does the data come from?", a: "Prices, pools, holders, token controls and trades come from the CoinGecko Onchain API. We request Jupiter quotes for your sale size and label estimates separately." },
  { q: "Does Hold Safe ever hold my tokens?", a: "Never. Exits are ordinary Jupiter swaps from your wallet to USDC. Hold Safe builds the transaction; your wallet shows it before you sign." },
  { q: "Is a verdict financial advice?", a: "No. It's a plain reading of market risk signals. You decide what to do with your bags." },
];

function SectionHeading({ lead, rest, center }: { lead: string; rest: string; center?: boolean }) {
  return (
    <h2 className={`font-display text-[2rem] leading-[1.08] sm:text-[2.8rem] ${center ? "mx-auto max-w-3xl text-center" : "max-w-xl"}`}>
      {lead}
      <br />
      <span className="text-mute">{rest}</span>
    </h2>
  );
}

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
          <HeroHeadline />
          <p className="mx-auto mt-7 max-w-xl text-center text-lg leading-relaxed text-mute sm:text-xl">
            Check thinly traded Solana tokens in your wallet. Compare Jupiter quotes with what you might get if half the liquidity disappeared, using CoinGecko pool data.
          </p>
          <WalletInput className="mx-auto mt-10 max-w-xl" align="center" />
        </section>

        <section className="mx-auto max-w-7xl px-3 sm:px-8" aria-label="Product preview">
          <ProductFrame />
        </section>

        {/* Built on */}
        <section className="mx-auto max-w-7xl px-5 py-16 text-center sm:px-8" aria-labelledby="built-on">
          <p id="built-on" className="text-[0.95rem] text-mute">
            Built on the data and rails Solana already trusts
          </p>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-xl font-bold tracking-[-0.03em] text-[#9a9a9a]">
            <li>
              <Image src="/coingecko-api.png" alt="CoinGecko API" width={512} height={89} className="h-7 w-auto" unoptimized />
            </li>
            <li>GeckoTerminal</li>
            <li>Jupiter</li>
            <li>Solana Actions</li>
          </ul>
        </section>

        {/* After the buy */}
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8" aria-labelledby="after-buy">
          <div id="after-buy">
            <SectionHeading lead="Most tools check a token before you buy." rest="The risk shows up after." />
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AFTER_BUY.map(({ icon: Icon, title, body }) => (
              <div key={title} className="card rounded-panel p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-white shadow-soft">
                  <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                </span>
                <h3 className="mt-10 text-lg font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-1.5 leading-relaxed text-mute">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Six checks */}
        <section id="checks" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-20 sm:px-8" aria-labelledby="checks-title">
          <div id="checks-title" className="mb-12">
            <SectionHeading lead="Six checks on every bag." rest="Every time you look." center />
          </div>
          <p className="mb-5 text-center text-sm text-mute">Illustrative data from the demo wallet</p>
          <CheckBento />
        </section>

        {/* Verdicts */}
        <section id="verdicts" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-20 sm:px-8" aria-labelledby="verdicts-title">
          <div id="verdicts-title" className="mb-12">
            <SectionHeading lead="Three answers." rest="No charts to decode." center />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {VERDICTS.map(({ v, when, then }) => (
              <article key={v} className="card flex flex-col rounded-panel p-7">
                <VerdictBadge verdict={v} size="lg" className="self-start" />
                <p className="mt-8 text-lg leading-snug tracking-[-0.01em]">{when}</p>
                <p className="mt-auto pt-8 text-mute">{then}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Blinks */}
        <section id="actions" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-20 sm:px-8" aria-labelledby="actions-title">
          <div className="card grid items-center gap-12 overflow-hidden rounded-frame p-8 sm:p-14 lg:grid-cols-2">
            <div>
              <h2 id="actions-title" className="font-display text-[2rem] leading-[1.08] sm:text-[2.6rem]">
                Compare sale sizes.
                <br />
                <span className="text-mute">See the cost first.</span>
              </h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-mute">
                When Jupiter finds a route, review a swap to USDC in your wallet or share a Blink with other holders. Each person uses their own balance.
              </p>
              <ul className="mt-8 space-y-4">
                {[
                  { icon: Zap, t: "Preview a swap", d: "Sell 25%, 50% or all of it to USDC. See the cost first." },
                  { icon: BellRing, t: "Set a liquidity alert", d: "Check for a drop on your next visit." },
                  { icon: ShieldOff, t: "Mark it as an intentional degen", d: "Keep the bag, drop the nagging." },
                ].map(({ icon: Icon, t, d }) => (
                  <li key={t} className="flex gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white shadow-soft">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold">{t}</p>
                      <p className="text-mute">{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <BlinkPreview />
          </div>
        </section>

        {/* Digest */}
        <section id="digest" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-20 sm:px-8" aria-labelledby="digest-title">
          <div className="card grid items-center gap-12 overflow-hidden rounded-frame p-8 sm:p-14 lg:grid-cols-2">
            <DigestPreview className="order-2 lg:order-1" />
            <div className="order-1 lg:order-2">
              <h2 id="digest-title" className="font-display text-[2rem] leading-[1.08] sm:text-[2.6rem]">
                Once a week,
                <br />
                <span className="text-mute">what changed.</span>
              </h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-mute">
                The digest compares your bags with last week: which got safer, which got worse, what&apos;s new, and the one or two things worth doing about it. History stays on your device.
              </p>
              <ButtonLink href="/wallet/demo/digest" variant="secondary" className="mt-8">
                See an example digest
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-[rgb(64_64_64/0.05)] py-24" aria-labelledby="faq-title">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
            <h2 id="faq-title" className="font-display text-[2rem] leading-[1.08] sm:text-[2.6rem]">
              Questions,
              <br />
              <span className="text-mute">answered.</span>
            </h2>
            <dl className="divide-y divide-line">
              {FAQ.map((f) => (
                <div key={f.q} className="py-6 first:pt-0">
                  <dt className="text-lg font-semibold tracking-[-0.01em]">{f.q}</dt>
                  <dd className="mt-2 leading-relaxed text-mute">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 py-28 sm:px-8" aria-labelledby="cta-title">
          <h2 id="cta-title" className="text-center font-display text-[2.4rem] leading-[1.04] sm:text-[3.6rem]">
            Find what&apos;s risky.
            <br />
            <span className="text-mute">Keep what&apos;s safe.</span>
          </h2>
          <WalletInput className="mx-auto mt-10 max-w-xl" align="center" />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
