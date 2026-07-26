"use client";

import { useEffect } from "react";

import { restoreSession } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth-store";

/** Attempts to refresh the access token from the HttpOnly cookie on first load. */
export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (status !== "bootstrapping") return;
    void restoreSession();
  }, [status]);

  return <>{children}</>;
}
