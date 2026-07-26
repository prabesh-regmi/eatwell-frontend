"use client";

import { useRouter } from "nextjs-toploader/app";
import { ChevronDown, ChevronUp, LogOut, UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch } from "@/lib/api/client";
import { roleBadgeLabel } from "@/lib/auth/navigation";
import type { User } from "@/lib/api/types";
import { mediaUrl } from "@/lib/media";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

function displayName(user: User) {
  const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return full || user.email.split("@")[0] || "Account";
}

function initials(user: User) {
  const fromName = [user.first_name?.[0], user.last_name?.[0]].filter(Boolean).join("");
  if (fromName) return fromName.toUpperCase();
  return (user.email?.[0] ?? "E").toUpperCase();
}

export function UserAccountMenu({
  user,
  variant = "sidebar",
}: {
  user: User;
  variant?: "sidebar" | "header";
}) {
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  const name = displayName(user);
  const role = roleBadgeLabel(user.role);
  const photo = mediaUrl(user.photo_url) ?? undefined;
  const isHeader = variant === "header";

  async function logout() {
    try {
      await apiFetch("/auth/logout", { method: "POST", auth: false });
    } finally {
      clear();
      router.push("/login");
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-guide={isHeader ? undefined : "profile-menu"}
        className={cn(
          "flex items-center gap-2.5 rounded-2xl text-left outline-none transition-colors",
          "focus-visible:ring-2",
          isHeader
            ? "max-w-[220px] border border-white/20 bg-white/10 p-1.5 pr-2.5 hover:bg-white/15 data-popup-open:bg-white/15 focus-visible:ring-white/40"
            : [
                "w-full border border-border bg-muted/50 p-2",
                "hover:bg-muted data-popup-open:bg-muted focus-visible:ring-ring/40",
                "group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0!",
              ],
        )}
      >
        <Avatar className="size-8 ring-2 ring-primary/20">
          {photo ? <AvatarImage src={photo} alt={name} /> : null}
          <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
            {initials(user)}
          </AvatarFallback>
        </Avatar>
        <div
          className={cn(
            "min-w-0 flex-1",
            !isHeader && "group-data-[collapsible=icon]:hidden",
          )}
        >
          <p
            className={cn(
              "truncate text-sm font-medium leading-tight",
              isHeader ? "text-white" : "text-foreground",
            )}
          >
            {name}
          </p>
          <p
            className={cn(
              "truncate text-[11px] leading-tight",
              isHeader ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {role}
          </p>
        </div>
        {isHeader ? (
          <ChevronDown className="size-3.5 shrink-0 text-white/70" />
        ) : (
          <ChevronUp className="size-3.5 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={isHeader ? "bottom" : "top"}
        align={isHeader ? "end" : "start"}
        sideOffset={10}
        className="sidebar-menu-shadow w-[280px] overflow-hidden rounded-2xl border border-border bg-card p-0 ring-1 ring-black/5"
      >
        <div className="sidebar-menu-header border-b border-border px-4 py-4">
          <div className="flex items-center gap-3">
            <Avatar className="size-12 ring-2 ring-white shadow-sm">
              {photo ? <AvatarImage src={photo} alt={name} /> : null}
              <AvatarFallback className="bg-primary text-base font-semibold text-primary-foreground">
                {initials(user)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold tracking-tight text-foreground">
                {name}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
              <span className="mt-1.5 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                {role}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1 bg-card p-2">
          <DropdownMenuItem
            className="h-11 gap-3 rounded-xl px-2.5 text-[13px] font-medium text-foreground focus:bg-accent focus:text-accent-foreground"
            onClick={() => router.push("/profile")}
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-accent text-primary">
              <UserRound className="size-4" />
            </span>
            <span className="flex flex-col items-start leading-tight">
              <span>Profile</span>
              <span className="text-[11px] font-normal text-muted-foreground">
                Account & preferences
              </span>
            </span>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="h-11 gap-3 rounded-xl px-2.5 text-[13px] font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
            onClick={() => void logout()}
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <LogOut className="size-4" />
            </span>
            <span className="flex flex-col items-start leading-tight">
              <span>Log out</span>
              <span className="text-[11px] font-normal text-destructive/70">
                End this session
              </span>
            </span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
