import { AppHeader } from "@/components/app/app-header";
import { HoldingsDashboard } from "@/components/app/holdings-dashboard";
import { AccountBar, WalletTabs } from "@/components/app/wallet-header";
import { buildDemoScan } from "@/lib/demo-scan";

// A fixed moment so the static page renders the same preview every time.
const PREVIEW_AT = Date.UTC(2026, 11, 12, 9);

/**
 * The product, shown the way a reference library shows a screen: a window on a gray stage.
 * It is the real app (same components, demo wallet data), made inert, so it can't drift from the UI.
 */
export function ProductFrame() {
  const scan = buildDemoScan(PREVIEW_AT);
  return (
    <div className="card relative isolate overflow-hidden rounded-frame px-3 pt-6 sm:px-10 sm:pt-12" role="img" aria-label="Hold Safe holdings screen for the demo wallet">
      <div inert className="sheet mx-auto h-[640px] max-w-5xl select-none overflow-hidden rounded-t-[1.25rem] border-b-0 shadow-soft">
        <AppHeader preview />
        <div className="mx-auto max-w-2xl px-4 pt-8 sm:px-6">
          <AccountBar address="demo" isDemo status="Example data" />
          <WalletTabs address="demo" />
          <div className="mt-4">
            <HoldingsDashboard scan={scan} preview />
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-card" />
    </div>
  );
}
