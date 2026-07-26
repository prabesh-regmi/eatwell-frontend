"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";

import { SpotlightTour } from "@/components/guides/spotlight-tour";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSidebar } from "@/components/ui/sidebar";
import { apiFetch } from "@/lib/api/client";
import type { GuideProgress, User } from "@/lib/api/types";
import {
  GUIDE_VERSIONS,
  SIDEBAR_GUIDE_STEPS,
  UPLOAD_TABS_GUIDE_STEPS,
  type GuideKey,
} from "@/lib/guides/definitions";

function needsGuide(
  guides: Record<string, GuideProgress> | undefined,
  key: GuideKey,
): boolean {
  const current = GUIDE_VERSIONS[key];
  const row = guides?.[key];
  if (!row) return true;
  if (row.version < current) return true;
  return false;
}

async function persistGuide(key: GuideKey, status: "completed" | "skipped") {
  return apiFetch<User>(`/auth/me/guides/${key}`, {
    method: "PUT",
    body: JSON.stringify({ status, version: GUIDE_VERSIONS[key] }),
  });
}

export function useGuideController(
  user: User | undefined,
  key: GuideKey,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled ?? true;
  const queryClient = useQueryClient();
  const [dismissedLocally, setDismissedLocally] = useState(false);

  const shouldShow = Boolean(
    enabled &&
      user?.profile_completed &&
      !dismissedLocally &&
      needsGuide(user.guides, key),
  );

  const mutation = useMutation({
    mutationFn: (status: "completed" | "skipped") => persistGuide(key, status),
    onSuccess: (next) => {
      queryClient.setQueryData<User>(["me"], next);
      setDismissedLocally(true);
    },
    onError: () => {
      setDismissedLocally(true);
    },
  });

  const finish = useCallback(
    (status: "completed" | "skipped") => {
      mutation.mutate(status);
    },
    [mutation],
  );

  return { shouldShow, finish };
}

export function SidebarNavGuide({ user }: { user?: User }) {
  const { shouldShow, finish } = useGuideController(user, "sidebar_nav");
  const { setOpen, setOpenMobile, isMobile } = useSidebar();
  const steps = useMemo(() => SIDEBAR_GUIDE_STEPS, []);
  const [phase, setPhase] = useState<"welcome" | "tour">("welcome");

  useEffect(() => {
    if (shouldShow) setPhase("welcome");
  }, [shouldShow]);

  useEffect(() => {
    if (!shouldShow || phase !== "tour") return;
    const id = requestAnimationFrame(() => {
      if (isMobile) setOpenMobile(true);
      else setOpen(true);
    });
    return () => cancelAnimationFrame(id);
  }, [shouldShow, phase, isMobile, setOpen, setOpenMobile]);

  const firstName = user?.first_name?.trim();
  const welcomeTitle = firstName ? `Welcome, ${firstName}` : "Welcome to EatWell";

  return (
    <>
      <Dialog
        open={shouldShow && phase === "welcome"}
        disablePointerDismissal
        onOpenChange={(open) => {
          if (!open) finish("skipped");
        }}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">{welcomeTitle}</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              A quick tour will highlight the main places you&apos;ll use in EatWell.
              Take a minute to look around — you can skip anytime.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 sm:justify-between">
            <Button type="button" variant="ghost" onClick={() => finish("skipped")}>
              Skip for now
            </Button>
            <Button type="button" onClick={() => setPhase("tour")}>
              Let&apos;s get started
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SpotlightTour
        open={shouldShow && phase === "tour"}
        steps={steps}
        onSkip={() => finish("skipped")}
        onComplete={() => finish("completed")}
      />
    </>
  );
}

export function UploadTabsGuide({ user }: { user?: User }) {
  const sidebarPending = needsGuide(user?.guides, "sidebar_nav");
  const { shouldShow, finish } = useGuideController(user, "upload_tabs", {
    enabled: !sidebarPending,
  });
  const steps = useMemo(() => UPLOAD_TABS_GUIDE_STEPS, []);

  return (
    <SpotlightTour
      open={shouldShow}
      steps={steps}
      onSkip={() => finish("skipped")}
      onComplete={() => finish("completed")}
    />
  );
}
