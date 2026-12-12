import { Suspense } from "react";
import { AccountBar, CheckedAgo, WalletTabs } from "@/components/app/wallet-header";
import { scanWallet } from "@/lib/scan";

/**
 * Shared by Holdings, Digest and Alerts. Layouts stay mounted when moving between sibling pages,
 * so the account bar and tabs never reload; only the content under the tabs streams in.
 */
export default function WalletTabsLayout({ children, params }: LayoutProps<"/wallet/[address]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<BarSkeleton />}>
        <Bar params={params} />
      </Suspense>
      <div className="mt-4">{children}</div>
    </div>
  );
}

async function Bar({ params }: { params: LayoutProps<"/wallet/[address]">["params"] }) {
  const address = decodeURIComponent((await params).address);
  const isDemo = address === "demo";
  return (
    <>
      <AccountBar
        address={address}
        isDemo={isDemo}
        status={
          isDemo ? (
            "Example data"
          ) : (
            <Suspense fallback="Checking…">
              <Checked address={address} />
            </Suspense>
          )
        }
      />
      <WalletTabs address={address} />
    </>
  );
}

async function Checked({ address }: { address: string }) {
  const res = await scanWallet(address);
  return res.ok ? <CheckedAgo iso={res.scan.scannedAt} /> : "Couldn't check";
}

function BarSkeleton() {
  return (
    <div aria-hidden>
      <div className="flex items-center gap-3">
        <div className="skeleton size-9 rounded-full" />
        <div className="flex-1">
          <div className="skeleton h-3.5 w-28" />
          <div className="skeleton mt-1.5 h-3 w-20" />
        </div>
        <div className="skeleton size-10 rounded-full" />
      </div>
      <div className="mt-6 h-11 rounded-full bg-card" />
    </div>
  );
}
