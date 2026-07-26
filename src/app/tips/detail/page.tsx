"use client";

import { Suspense } from "react";

import { RequireAuth } from "@/components/require-auth";
import { TipDetailView } from "@/components/content/tip-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function TipDetailPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-md" />}>
        <TipDetailView />
      </Suspense>
    </RequireAuth>
  );
}
