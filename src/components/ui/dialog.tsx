"use client";

import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/30 data-[state=open]:animate-[fade_160ms_ease-out]" />
      <D.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-panel bg-white p-6 shadow-pop sm:p-7",
          "data-[state=open]:animate-[pop_200ms_cubic-bezier(0.2,0.8,0.2,1)]",
          className,
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <D.Title className="font-display text-xl">{title}</D.Title>
            {description && <D.Description className="mt-1.5 text-[0.95rem] leading-relaxed text-mute">{description}</D.Description>}
          </div>
          <D.Close className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-card hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </D.Close>
        </div>
        {children}
      </D.Content>
    </D.Portal>
  );
}
