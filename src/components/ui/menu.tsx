"use client";

import * as M from "@radix-ui/react-dropdown-menu";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dropdown menu. Rendered in a portal so it always sits above neighbouring rows,
 * with arrow-key navigation, typeahead and focus return handled by Radix.
 */
export const Menu = M.Root;
export const MenuTrigger = M.Trigger;

export function MenuContent({ children, className, align = "end" }: { children: ReactNode; className?: string; align?: "start" | "end" }) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        collisionPadding={12}
        className={cn(
          "z-50 min-w-56 origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-2xl bg-white p-1.5 shadow-pop ring-1 ring-line",
          "data-[state=open]:animate-[menu-in_140ms_cubic-bezier(0.2,0.8,0.2,1)]",
          className,
        )}
      >
        {children}
      </M.Content>
    </M.Portal>
  );
}

export function MenuItem({ className, ...props }: ComponentProps<typeof M.Item>) {
  return (
    <M.Item
      className={cn(
        "flex cursor-default select-none items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.95rem] outline-none data-[highlighted]:bg-card [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}
