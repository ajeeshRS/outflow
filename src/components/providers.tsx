"use client";

import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import type { WalletError } from "@solana/wallet-adapter-base";
import { useCallback, type ReactNode } from "react";
import { toast, Toaster } from "sonner";
import { ConnectModalProvider } from "@/components/app/connect-modal";
import * as Tooltip from "@radix-ui/react-tooltip";

const endpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";

export function Providers({ children }: { children: ReactNode }) {
  const onError = useCallback((e: WalletError) => {
    const msg = e.message || e.name;
    if (/reject|cancel|closed/i.test(msg)) toast("Connection cancelled");
    else toast.error(`Wallet error: ${msg}`);
  }, []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      {/* Wallet Standard discovers Phantom, Solflare, Backpack and others without per-wallet adapters. */}
      <WalletProvider wallets={[]} autoConnect onError={onError}>
        <ConnectModalProvider>
          <Tooltip.Provider delayDuration={250}>
            {children}
            <Toaster
              theme="light"
              position="bottom-center"
              toastOptions={{
                style: { background: "#141414", border: "none", color: "#ffffff", borderRadius: "16px", fontFamily: "var(--font-geist)" },
              }}
            />
          </Tooltip.Provider>
        </ConnectModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
