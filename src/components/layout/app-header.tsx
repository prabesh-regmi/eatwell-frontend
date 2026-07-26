"use client";

import { BrandLogo } from "@/components/brand-logo";
import { UserAccountMenu } from "@/components/layout/user-account-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import type { User } from "@/lib/api/types";

export function AppHeader({ user }: { user?: User }) {
  return (
    <header className="z-40 shrink-0 bg-primary text-primary-foreground shadow-sm">
      <div className="flex h-14 items-center gap-3 px-4 md:h-16 md:px-5">
        {/* Mobile only — desktop toggle lives in the sidebar header */}
        <SidebarTrigger className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground md:hidden" />
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <BrandLogo
            variant="onLight"
            size={64}
            className="h-12 w-12 md:h-14 md:w-14"
            priority
          />
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-primary-foreground md:text-lg">
              EatWell
            </h1>
            <p className="hidden truncate text-sm text-primary-foreground/70 sm:block">
              Cook. Learn. Thrive.
            </p>
          </div>
        </div>
        {user ? <UserAccountMenu user={user} variant="header" /> : null}
      </div>
    </header>
  );
}
