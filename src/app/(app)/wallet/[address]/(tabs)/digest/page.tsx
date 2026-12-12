import type { Metadata } from "next";
import { Suspense } from "react";
import { ScanError, TabContentSkeleton } from "@/components/app/scan-states";
import { WeeklyDigest } from "@/components/app/weekly-digest";
import { scanWallet } from "@/lib/scan";

export const metadata: Metadata = { title: "Weekly digest" };

export default function DigestPage({ params }: PageProps<"/wallet/[address]/digest">) {
  return (
    <Suspense fallback={<TabContentSkeleton />}>
      <Digest params={params} />
    </Suspense>
  );
}

async function Digest({ params }: { params: PageProps<"/wallet/[address]/digest">["params"] }) {
  const { address } = await params;
  const res = await scanWallet(decodeURIComponent(address));
  if (!res.ok) return <ScanError res={res} />;
  return <WeeklyDigest scan={res.scan} />;
}
