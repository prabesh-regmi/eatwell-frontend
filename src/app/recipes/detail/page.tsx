"use client";

import { Suspense } from "react";

import { RequireAuth } from "@/components/require-auth";
import { RecipeDetailView } from "@/components/recipes/recipe-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function RecipeDetailPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-md" />}>
        <RecipeDetailView />
      </Suspense>
    </RequireAuth>
  );
}
