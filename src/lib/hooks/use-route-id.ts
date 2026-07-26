"use client";

import { useSearchParams } from "next/navigation";

/** Detail pages use `?id=` because Next `output: "export"` cannot emit empty `[id]` paths. */
export function useRouteId(): string | null {
  const search = useSearchParams();
  return search.get("id");
}
