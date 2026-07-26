"use client";

import { Suspense } from "react";

import { RequireAuth } from "@/components/require-auth";
import { ProgramDetailView } from "@/components/admin/program-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminProgramDetailPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-md" />}>
        <ProgramDetailView />
      </Suspense>
    </RequireAuth>
  );
}
