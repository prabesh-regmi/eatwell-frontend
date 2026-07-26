"use client";

import { Suspense } from "react";

import { RequireAuth } from "@/components/require-auth";
import { SkillDetailView } from "@/components/content/skill-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function SkillDetailPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-md" />}>
        <SkillDetailView />
      </Suspense>
    </RequireAuth>
  );
}
