"use client";

import { BellRing, ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { buttonClass } from "@/components/ui/button";
import { useDegenMarks } from "@/lib/local";
import type { Holding } from "@/lib/types";
import { AlertDialog } from "./alert-dialog";

export function TokenActions({ holding, wallet }: { holding: Holding; wallet: string }) {
  const [alertOpen, setAlertOpen] = useState(false);
  const { isMarked, toggle } = useDegenMarks(wallet);
  const marked = isMarked(holding.facts.mint);
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={buttonClass("secondary", "md")} onClick={() => setAlertOpen(true)}>
        <BellRing className="size-4" aria-hidden /> Set liquidity alert
      </button>
      <button
        type="button"
        className={buttonClass("ghost", "md")}
        aria-pressed={marked}
        onClick={() => {
          toggle(holding.facts.mint);
          toast(marked ? `${holding.facts.symbol} is back in your risk totals` : `${holding.facts.symbol} marked as an intentional degen`);
        }}
      >
        {marked ? <ShieldCheck className="size-4" aria-hidden /> : <ShieldOff className="size-4" aria-hidden />}
        {marked ? "Track risk again" : "Mark as intentional degen"}
      </button>
      {alertOpen && <AlertDialog holding={holding} wallet={wallet} open onOpenChange={setAlertOpen} />}
    </div>
  );
}
