"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useRecentWallets } from "@/lib/local";
import { cn, isSolanaAddress } from "@/lib/utils";

/** Quick wallet switcher in the app bar: paste an address, press Enter. */
export function HeaderSearch({ className }: { className?: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const { push } = useRecentWallets();
  return (
    <form
      role="search"
      className={cn("items-center gap-2 rounded-full bg-card px-4 transition-shadow focus-within:bg-white focus-within:shadow-[0_0_0_1.5px_#141414]", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const v = value.trim();
        if (!isSolanaAddress(v)) {
          toast.error("That isn't a Solana address.");
          return;
        }
        push(v);
        setValue("");
        router.push(`/wallet/${v}`);
      }}
    >
      <Search className="size-4 shrink-0 text-mute" aria-hidden />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Check another wallet"
        aria-label="Check another wallet address"
        spellCheck={false}
        autoComplete="off"
        className="h-10 min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-[#8a8a8a]"
      />
    </form>
  );
}
