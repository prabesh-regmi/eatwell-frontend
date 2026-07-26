"use client";

import Link from "next/link";
import { ChevronRight, ImageIcon } from "lucide-react";

export function AdminManageRow({
  href,
  title,
  thumbSrc,
  actionLabel = "Manage",
  leading,
  actions,
  children,
}: {
  href: string;
  title: string;
  thumbSrc?: string | null;
  actionLabel?: string;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <li>
      <div className="group flex items-start gap-3 px-4 py-4 transition-colors hover:bg-[#e8f6ee] sm:gap-4 sm:px-5">
        {leading}
        <Link href={href} className="flex min-w-0 flex-1 items-start gap-4">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border bg-muted/40">
            {thumbSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbSrc} alt="" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <ImageIcon className="size-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="truncate text-base font-semibold tracking-tight text-[#202020] transition-colors group-hover:text-[#0a5429]">
              {title}
            </h3>
            {children}
          </div>
          <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#0a5429]">
            {actionLabel}
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        {actions}
      </div>
    </li>
  );
}
