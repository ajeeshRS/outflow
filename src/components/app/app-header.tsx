import { Wallet } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";
import { ConnectButton } from "./connect-button";
import { HeaderSearch } from "./header-search";

/**
 * `preview` (landing page product shot) swaps the live wallet button for a static one, so the
 * marketing page never shows the visitor's own connected wallet.
 */
export function AppHeader({ preview = false }: { preview?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Logo />
        <HeaderSearch className="mx-auto hidden max-w-md flex-1 sm:flex" />
        <div className="ml-auto sm:ml-0">
          {preview ? (
            <span className={buttonClass("secondary", "sm")}>
              <Wallet className="size-4" aria-hidden />
              Connect wallet
            </span>
          ) : (
            <ConnectButton />
          )}
        </div>
      </div>
    </header>
  );
}
