"use client";

import { ChefHat, CookingPot, Lightbulb } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { Suspense, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { UploadRecipeForm } from "@/components/admin/upload-recipe-form";
import { UploadSkillForm } from "@/components/admin/upload-skill-form";
import { UploadTipForm } from "@/components/admin/upload-tip-form";
import { UploadTabsGuide } from "@/components/guides/guide-runners";
import { RequireAuth } from "@/components/require-auth";
import { UnderlineTabsCard, TabsContent } from "@/components/shared/underline-tabs-card";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { adminUploadHref } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";

type UploadTab = "recipe" | "skill" | "tip";

function parseUploadTab(raw: string | null): UploadTab {
  if (raw === "skill" || raw === "tip") return raw;
  return "recipe";
}

function UploadTabs() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = parseUploadTab(searchParams.get("tab"));
  const accessToken = useAuthStore((s) => s.accessToken);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<User>("/auth/me"),
    enabled: Boolean(accessToken),
  });

  // Normalize missing/invalid tab params (default recipe → clean /admin/upload).
  useEffect(() => {
    const raw = searchParams.get("tab");
    if (raw === "skill" || raw === "tip") return;
    if (raw === "recipe" || raw != null) {
      router.replace(adminUploadHref(), { scroll: false });
    }
  }, [router, searchParams]);

  function setTab(next: UploadTab) {
    router.replace(adminUploadHref(next), { scroll: false });
  }

  return (
    <>
      <UnderlineTabsCard
        value={tab}
        onValueChange={(value) => {
          if (value === "recipe" || value === "skill" || value === "tip") setTab(value);
        }}
        list={
          <>
            <TabsTrigger value="recipe" data-guide="upload-tab-recipe">
              <CookingPot className="size-4" />
              Recipe
            </TabsTrigger>
            <TabsTrigger value="skill" data-guide="upload-tab-skill">
              <ChefHat className="size-4" />
              Skill
            </TabsTrigger>
            <TabsTrigger value="tip" data-guide="upload-tab-tip">
              <Lightbulb className="size-4" />
              Tip
            </TabsTrigger>
          </>
        }
      >
        <TabsContent value="recipe" className="m-0 mt-6">
          <UploadRecipeForm />
        </TabsContent>
        <TabsContent value="skill" className="m-0 mt-6">
          <UploadSkillForm />
        </TabsContent>
        <TabsContent value="tip" className="m-0 mt-6">
          <UploadTipForm />
        </TabsContent>
      </UnderlineTabsCard>
      <UploadTabsGuide user={me.data} />
    </>
  );
}

export default function UploadPage() {
  return (
    <RequireAuth>
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-64 w-full rounded-md" />
          </div>
        }
      >
        <UploadTabs />
      </Suspense>
    </RequireAuth>
  );
}
