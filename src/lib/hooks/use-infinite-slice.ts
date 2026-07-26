"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Client-side infinite reveal for an already-loaded list (search/filter results).
 * Loads `pageSize` items at a time when the sentinel enters the viewport.
 *
 * Pass `resetKey` (e.g. search/filter/sort) so favoriting an item does not
 * collapse the revealed window.
 */
export function useInfiniteSlice<T>(
  items: T[],
  pageSize = 12,
  resetKey: string | number = "",
) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [resetKey, pageSize]);

  // Clamp if the list shrinks (e.g. filter results fewer items).
  useEffect(() => {
    setVisibleCount((count) => Math.min(count, Math.max(pageSize, items.length)));
  }, [items.length, pageSize]);

  const hasMore = visibleCount < items.length;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((count) => Math.min(count + pageSize, items.length));
        }
      },
      { root: null, rootMargin: "240px 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, items.length, pageSize, visibleCount]);

  return {
    visibleItems: items.slice(0, visibleCount),
    hasMore,
    sentinelRef,
    visibleCount,
    total: items.length,
  };
}
