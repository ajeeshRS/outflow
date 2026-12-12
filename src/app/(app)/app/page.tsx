import type { Metadata } from "next";
import { WalletInput } from "@/components/app/wallet-input";
import { RecentWallets } from "@/components/app/recent-wallets";
import { SIGNAL_META } from "@/lib/risk";

export const metadata: Metadata = { title: "Check a wallet" };

export default function CheckWalletPage() {
  return (
    <div className="mx-auto max-w-2xl pt-10 sm:pt-16">
      <h1 className="font-display text-[2.2rem] leading-[1.05] sm:text-[3rem]">Which wallet should we check?</h1>
      <p className="mt-4 max-w-lg leading-relaxed text-mute">
        Paste any public Solana address, or connect your wallet. We&apos;ll score every token in it and tell you which ones still deserve your trust.
      </p>
      <WalletInput className="mt-10" />
      <RecentWallets />

      <div className="mt-16 border-t border-line pt-10">
        <h2 className="text-sm font-semibold">What we look at for each token</h2>
        <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {Object.values(SIGNAL_META).map((m) => (
            <li key={m.label}>
              <p className="text-sm font-semibold text-ink">{m.label}</p>
              <p className="mt-1 text-sm leading-relaxed text-mute">{m.question}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
