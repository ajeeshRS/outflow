import { Suspense } from "react";
import { HoldingsDashboard } from "@/components/app/holdings-dashboard";
import { ScanError, TabContentSkeleton } from "@/components/app/scan-states";
import { scanWallet } from "@/lib/scan";

export default function WalletPage({ params }: PageProps<"/wallet/[address]">) {
  return (
    <Suspense fallback={<TabContentSkeleton />}>
      <Holdings params={params} />
    </Suspense>
  );
}

async function Holdings({ params }: { params: PageProps<"/wallet/[address]">["params"] }) {
  const { address } = await params;
  const res = await scanWallet(decodeURIComponent(address));
  if (!res.ok) return <ScanError res={res} />;
  return <HoldingsDashboard scan={res.scan} />;
}
