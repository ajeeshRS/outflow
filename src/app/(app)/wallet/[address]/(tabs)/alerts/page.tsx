import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertsManager } from "@/components/app/alerts-manager";
import { ScanError, TabContentSkeleton } from "@/components/app/scan-states";
import { scanWallet } from "@/lib/scan";

export const metadata: Metadata = { title: "Alerts" };

export default function AlertsPage({ params }: PageProps<"/wallet/[address]/alerts">) {
  return (
    <Suspense fallback={<TabContentSkeleton />}>
      <Alerts params={params} />
    </Suspense>
  );
}

async function Alerts({ params }: { params: PageProps<"/wallet/[address]/alerts">["params"] }) {
  const { address } = await params;
  const res = await scanWallet(decodeURIComponent(address));
  if (!res.ok) return <ScanError res={res} />;
  return <AlertsManager scan={res.scan} />;
}
