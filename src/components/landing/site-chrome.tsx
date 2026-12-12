import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

const NAV = [
  { href: "#checks", label: "How it checks" },
  { href: "#verdicts", label: "Verdicts" },
  { href: "#actions", label: "Blinks" },
  { href: "#digest", label: "Digest" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <div className="flex items-center gap-6">
          <Logo />
          <nav aria-label="Main" className="hidden items-center md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-full px-3 py-2 text-[0.95rem] text-ink transition-colors hover:bg-card">
                {n.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/wallet/demo" className="hidden rounded-full px-3 py-2 text-[0.95rem] hover:bg-card sm:inline-flex">
            Demo
          </Link>
          <ButtonLink href="/app" size="sm" className="h-10 px-4">
            Check a wallet
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-[0.95rem] leading-relaxed text-mute">A holding companion for Solana. It reads the market so you know which bags still deserve your trust.</p>
        </div>
        <FooterCol
          title="Product"
          links={[
            { href: "/app", label: "Check a wallet" },
            { href: "/wallet/demo", label: "Demo wallet" },
            { href: "/wallet/demo/digest", label: "Weekly digest" },
            { href: "/wallet/demo/alerts", label: "Alerts" },
          ]}
        />
        <FooterCol
          title="Built on"
          links={[
            { href: "https://www.coingecko.com/en/api", label: "CoinGecko Onchain API", external: true },
            { href: "https://jup.ag", label: "Jupiter", external: true },
            { href: "https://solana.com/docs/advanced/actions", label: "Solana Actions", external: true },
          ]}
        />
        <FooterCol
          title="Developers"
          links={[
            { href: "/actions.json", label: "actions.json" },
            { href: "/api/actions/exit?mint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", label: "Exit Action" },
          ]}
        />
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 pb-10 text-sm text-mute sm:flex-row sm:justify-between sm:px-8">
        <p>© 2026 Hold Safe</p>
        <p>Risk signals, not financial advice. You sign every transaction yourself.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string; external?: boolean }[] }) {
  return (
    <div>
      <p className="text-[0.95rem] font-semibold">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[0.95rem] text-mute">
        {links.map((l) => (
          <li key={l.href}>
            {l.external ? (
              <a href={l.href} target="_blank" rel="noreferrer" className="hover:text-ink">
                {l.label}
              </a>
            ) : (
              <Link href={l.href} className="hover:text-ink">
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
