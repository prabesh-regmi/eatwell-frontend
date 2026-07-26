"use client";

import { Suspense } from "react";

import { ContentAdminDetailView } from "@/components/admin/content-admin-detail-view";
import { RequireAuth } from "@/components/require-auth";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSkillDetailPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-md" />}>
        <ContentAdminDetailView kind="skill" />
      </Suspense>
    </RequireAuth>
  );
}
