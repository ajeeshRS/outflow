"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useConnectModal } from "@/components/app/connect-modal";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { useRecentWallets } from "@/lib/local";
import { cn, isSolanaAddress, shortAddress } from "@/lib/utils";

export function WalletInput({ className, size = "lg", showDemo = true, align = "start" }: { className?: string; size?: "md" | "lg"; showDemo?: boolean; align?: "start" | "center" }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { publicKey } = useWallet();
  const { open: openConnect } = useConnectModal();
  const { push } = useRecentWallets();

  function go(address: string) {
    push(address);
    start(() => router.push(`/wallet/${address}`));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v) return setError("Paste a Solana wallet address to check it.");
    if (!isSolanaAddress(v)) return setError("That isn't a Solana address. It should be 32–44 letters and numbers.");
    setError(null);
    go(v);
  }

  const connected = publicKey?.toBase58();

  return (
    <div className={cn("w-full", className)}>
      <form onSubmit={submit} noValidate>
        <label htmlFor={id} className="sr-only">
          Solana wallet address
        </label>
        <div
          className={cn(
            "flex items-center gap-2 rounded-full bg-[rgb(64_64_64/0.07)] p-1.5 pl-5 transition-shadow focus-within:bg-white focus-within:shadow-[0_0_0_1.5px_#141414]",
            error && "shadow-[0_0_0_1.5px_var(--color-exit)]",
          )}
        >
          <input
            id={id}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste a wallet address"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-err` : undefined}
            className={cn("min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-[#8a8a8a]", size === "lg" ? "h-11 text-base" : "h-9 text-[0.95rem]")}
          />
          <button
            type="submit"
            disabled={pending}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink font-semibold text-white transition-[background-color,transform] hover:bg-ink-2 active:scale-[0.97] disabled:opacity-60",
              size === "lg" ? "h-11 px-5 text-[0.95rem]" : "h-9 px-4 text-sm",
            )}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            <span className="hidden sm:inline">Check my bags</span>
            <span className="sm:hidden">Check</span>
            {!pending && <ArrowRight className="size-4" aria-hidden />}
          </button>
        </div>
      </form>
      <div className={cn("mt-4 flex min-h-5 flex-wrap items-center gap-x-5 gap-y-2 text-[0.95rem] text-mute", align === "center" ? "justify-center" : "px-2")}>
        {error ? (
          <p id={`${id}-err`} role="alert" className="text-exit">
            {error}
          </p>
        ) : (
          <>
            {connected ? (
              <button type="button" onClick={() => go(connected)} className="font-medium text-ink underline-offset-4 hover:underline">
                Check connected wallet {shortAddress(connected)}
              </button>
            ) : (
              <button type="button" onClick={() => openConnect()} className="font-medium text-ink underline-offset-4 hover:underline">
                Connect a wallet
              </button>
            )}
            {showDemo && (
              <Link href="/wallet/demo" className="font-medium text-ink underline-offset-4 hover:underline">
                Try the demo wallet
              </Link>
            )}
            <span>Read-only. No signature to scan.</span>
          </>
        )}
      </div>
    </div>
  );
}
