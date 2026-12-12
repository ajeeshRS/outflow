import Link from "next/link";
import { cn } from "@/lib/utils";

/** The mark: a solid vault diamond with the held asset cut out of its centre. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-7", className)}>
      <path
        fillRule="evenodd"
        d="M17.2 2.9a4 4 0 0 1 5.6 0l14.3 14.3a4 4 0 0 1 0 5.6L22.8 37.1a4 4 0 0 1-5.6 0L2.9 22.8a4 4 0 0 1 0-5.6L17.2 2.9ZM20 13.6 13.6 20l6.4 6.4 6.4-6.4L20 13.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-ink", className)} aria-label="Hold Safe home">
      <LogoMark />
      <span className="text-[1.05rem] font-bold tracking-[-0.03em]">Hold Safe</span>
    </Link>
  );
}
