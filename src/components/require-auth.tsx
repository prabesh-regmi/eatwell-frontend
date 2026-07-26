"use client";

import { useRouter } from "nextjs-toploader/app";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { firstNavHref } from "@/lib/auth/navigation";
import { useAuthStore } from "@/stores/auth-store";

export function RequireAuth({
  children,
  requireProfile = true,
}: {
  children: React.ReactNode;
  requireProfile?: boolean;
}) {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const status = useAuthStore((s) => s.status);

  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<User>("/auth/me"),
    enabled: status === "authenticated" && Boolean(accessToken),
  });

  useEffect(() => {
    if (status === "bootstrapping") return;
    if (status === "anonymous" || !accessToken) {
      router.replace("/login");
      return;
    }
    if (me.isError) {
      useAuthStore.getState().clear();
      router.replace("/login");
      return;
    }
    if (!me.isSuccess || !me.data) return;
    if (requireProfile && !me.data.profile_completed) {
      router.replace("/complete-profile");
      return;
    }
    // Leave onboarding once the profile is finished (e.g. after submit).
    if (!requireProfile && me.data.profile_completed) {
      router.replace(firstNavHref(me.data));
    }
  }, [status, accessToken, me.isSuccess, me.isError, me.data, requireProfile, router]);

  if (status === "bootstrapping" || !accessToken || me.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#f8f8f8]">
        <div className="w-full max-w-sm space-y-3 rounded-md border bg-card p-6 shadow-sm">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (status === "anonymous" || me.isError) {
    return null;
  }

  // Avoid flashing the onboarding form when profile is already complete.
  if (!requireProfile && me.data?.profile_completed) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#f8f8f8]">
        <div className="w-full max-w-sm space-y-3 rounded-md border bg-card p-6 shadow-sm">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
