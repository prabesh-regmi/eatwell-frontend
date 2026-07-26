"use client";

import { useQuery } from "@tanstack/react-query";

import { SidebarNavGuide } from "@/components/guides/guide-runners";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { useAuthStore } from "@/stores/auth-store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<User>("/auth/me"),
    enabled: Boolean(accessToken),
  });

  return (
    <SidebarProvider
      defaultOpen
      className="flex h-svh flex-col overflow-hidden bg-[#eef2f0]"
    >
      <AppHeader user={me.data} />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <AppSidebar user={me.data} />
        <SidebarInset className="m-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 bg-background shadow-none">
          {/* Fixed-height scrollport: content can grow (page scroll) or fill (flex layouts). */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-6 pb-8 md:px-8">
            <div className="flex min-h-full flex-col">{children}</div>
          </div>
        </SidebarInset>
      </div>
      <SidebarNavGuide user={me.data} />
    </SidebarProvider>
  );
}
