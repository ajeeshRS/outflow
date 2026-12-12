"use client";

/* eslint-disable @next/next/no-img-element -- wallet icons are data URIs supplied by the wallets */
import * as D from "@radix-ui/react-dialog";
import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";
import { ChevronRight, ExternalLink, ShieldCheck, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

const Ctx = createContext<{ open: () => void }>({ open: () => {} });

/** Our own connect sheet (replaces wallet-adapter-react-ui's modal) so it matches the app. */
export function useConnectModal() {
  return useContext(Ctx);
}

const SUGGESTED = [
  { name: "Phantom", url: "https://phantom.com/download", color: "#ab9ff2" },
  { name: "Solflare", url: "https://solflare.com/download", color: "#141414" },
  { name: "Backpack", url: "https://backpack.app/download", color: "#e33e3f" },
];

export function ConnectModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const { wallets, select, wallet, connect, connecting } = useWallet();
  const open = useCallback(() => setOpen(true), []);

  const detected = useMemo(() => wallets.filter((w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable), [wallets]);

  function choose(name: WalletName) {
    setOpen(false);
    // Selecting a wallet triggers autoConnect; re-picking the same one needs an explicit connect.
    if (wallet?.adapter.name === name) connect().catch(() => {});
    else select(name);
  }

  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <D.Root open={isOpen} onOpenChange={setOpen}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-[fade_160ms_ease-out]" />
          <D.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-[24px] bg-white shadow-pop outline-none data-[state=open]:animate-[pop_200ms_cubic-bezier(0.2,0.8,0.2,1)]">
            <div className="flex items-center justify-between px-6 pb-2 pt-5">
              <D.Title className="text-lg font-semibold tracking-[-0.02em]">Connect a wallet</D.Title>
              <D.Close className="-mr-2 grid size-9 place-items-center rounded-full text-mute transition-colors hover:bg-card hover:text-ink" aria-label="Close">
                <X className="size-[18px]" />
              </D.Close>
            </div>
            <D.Description className="px-6 text-sm leading-relaxed text-mute">Checking a wallet never needs a signature. You only sign when you choose to sell.</D.Description>

            <div className="px-3 pb-3 pt-4">
              {detected.length > 0 ? (
                <ul className="space-y-1">
                  {detected.map((w) => (
                    <li key={w.adapter.name}>
                      <button
                        type="button"
                        onClick={() => choose(w.adapter.name)}
                        disabled={connecting}
                        className="group flex w-full items-center gap-3.5 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-card focus-visible:bg-card focus-visible:outline-none disabled:opacity-60"
                      >
                        <img src={w.adapter.icon} alt="" className="size-10 shrink-0 rounded-xl" />
                        <span className="flex-1 font-semibold">{w.adapter.name}</span>
                        <span className="text-xs font-medium text-mute">Detected</span>
                        <ChevronRight className="size-4 text-dim transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-1">
                  <p className="px-3 text-sm font-semibold text-mute">No Solana wallet found in this browser</p>
                  <ul className="mt-3 space-y-1">
                    {SUGGESTED.map((s) => (
                      <li key={s.name}>
                        <a href={s.url} target="_blank" rel="noreferrer" className="flex items-center gap-3.5 rounded-2xl px-3 py-3 transition-colors hover:bg-card">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl text-base font-bold text-white" style={{ background: s.color }} aria-hidden>
                            {s.name[0]}
                          </span>
                          <span className="flex-1 font-semibold">Get {s.name}</span>
                          <ExternalLink className="size-4 text-dim" aria-hidden />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <p className="flex items-center gap-2 border-t border-line px-6 py-4 text-xs text-mute">
              <ShieldCheck className="size-4 shrink-0" aria-hidden />
              Hold Safe never holds your funds or asks for your seed phrase.
            </p>
          </D.Content>
        </D.Portal>
      </D.Root>
    </Ctx.Provider>
  );
}
