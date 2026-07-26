"use client";

import type { RefObject } from "react";

import { Skeleton } from "@/components/ui/skeleton";

/** Sentinel + optional loading skeletons for client-side infinite scroll. */
export function InfiniteScrollSentinel({
  sentinelRef,
  hasMore,
  label = "Loading more…",
}: {
  sentinelRef: RefObject<HTMLDivElement | null>;
  hasMore: boolean;
  label?: string;
}) {
  if (!hasMore) return null;

  return (
    <div
      ref={sentinelRef}
      className="flex flex-col items-center gap-3 py-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-md" />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
