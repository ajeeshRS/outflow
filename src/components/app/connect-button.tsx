"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useConnectModal } from "@/components/app/connect-modal";
import { ChevronDown, LogOut, ScanSearch, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { shortAddress } from "@/lib/utils";

export function ConnectButton() {
  const { publicKey, wallet, disconnect, connecting } = useWallet();
  const { open: openConnect } = useConnectModal();
  const router = useRouter();

  if (!publicKey) {
    return (
      <button type="button" onClick={() => openConnect()} className={buttonClass("secondary", "sm")} disabled={connecting}>
        <Wallet className="size-4" aria-hidden />
        {connecting ? "Connecting…" : "Connect wallet"}
      </button>
    );
  }

  const addr = publicKey.toBase58();
  return (
    <Menu>
      <MenuTrigger className={buttonClass("secondary", "sm", "pl-1.5 data-[state=open]:bg-[rgb(64_64_64/0.13)]")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {wallet?.adapter.icon ? <img src={wallet.adapter.icon} alt="" className="size-6 rounded-full" /> : <Wallet className="size-4" />}
        <span className="num">{shortAddress(addr)}</span>
        <ChevronDown className="size-3.5 text-mute" aria-hidden />
      </MenuTrigger>
      <MenuContent>
        <MenuItem onSelect={() => router.push(`/wallet/${addr}`)}>
          <ScanSearch aria-hidden /> Check this wallet
        </MenuItem>
        <MenuItem onSelect={() => disconnect()} className="text-mute data-[highlighted]:text-ink">
          <LogOut aria-hidden /> Disconnect
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
