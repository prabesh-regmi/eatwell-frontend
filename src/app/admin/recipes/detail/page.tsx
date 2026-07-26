"use client";

import { Suspense } from "react";

import { RequireAuth } from "@/components/require-auth";
import { RecipeAdminDetailView } from "@/components/admin/recipe-admin-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminRecipeDetailPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-md" />}>
        <RecipeAdminDetailView />
      </Suspense>
    </RequireAuth>
  );
}
