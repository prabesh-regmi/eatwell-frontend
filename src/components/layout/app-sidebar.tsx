"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { UserAccountMenu } from "@/components/layout/user-account-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { filterNavTree, roleBadgeLabel, type NavNode } from "@/lib/auth/navigation";
import type { User } from "@/lib/api/types";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const navIdle =
  "rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground";

const navActive =
  "rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary hover:text-primary-foreground data-active:bg-primary data-active:text-primary-foreground";

const navParentActive =
  "rounded-lg bg-accent font-medium text-accent-foreground hover:bg-accent data-active:bg-accent data-active:text-accent-foreground";

const navButtonClass =
  "h-10 gap-2.5 px-3 text-[13px] font-medium group-data-[collapsible=icon]:h-8! group-data-[collapsible=icon]:w-8! group-data-[collapsible=icon]:rounded-lg!";

const GUIDE_BY_HREF: Record<string, string> = {
  "/admin/users": "manage-users",
  "/admin/clients": "manage-clients",
  "/admin/programs": "manage-programs",
  "/admin/recipes": "manage-recipes",
  "/admin/skills": "manage-skills",
  "/admin/tips": "manage-tips",
  "/admin/upload": "upload",
  "/admin/invites": "invites",
  "/admin/trash": "trash",
};

function NestedChildren({
  items,
  pathname,
}: {
  items: Extract<NavNode, { kind: "group" }>["children"];
  pathname: string;
}) {
  return (
    <ul className="ml-4 mt-1 space-y-1 border-l border-border pl-3 group-data-[collapsible=icon]:hidden">
      {items.map((child) => {
        const Icon = child.icon;
        const active = isActive(pathname, child.href);
        const guide = GUIDE_BY_HREF[child.href];
        return (
          <li key={child.href} data-guide={guide}>
            <Link
              href={child.href}
              className={cn(
                "flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] transition-colors",
                active
                  ? "bg-primary font-semibold text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{child.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CollapsedGroupNav({
  node,
  pathname,
}: {
  node: Extract<NavNode, { kind: "group" }>;
  pathname: string;
}) {
  const Icon = node.icon;
  const childActive = node.children.some((c) => isActive(pathname, c.href));

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <SidebarMenuButton
          render={<DropdownMenuTrigger />}
          tooltip={node.label}
          isActive={childActive}
          className={cn(navButtonClass, childActive ? navParentActive : navIdle)}
          data-guide={node.id === "manage" ? "manage-group" : undefined}
        >
          <Icon className="size-4 shrink-0" />
          <span>{node.label}</span>
        </SidebarMenuButton>
        <DropdownMenuContent
          side="right"
          align="start"
          sideOffset={10}
          className="min-w-48 rounded-lg border border-border bg-popover p-1 shadow-md"
        >
          {node.children.map((child) => {
            const ChildIcon = child.icon;
            const active = isActive(pathname, child.href);
            const guide = GUIDE_BY_HREF[child.href];
            return (
              <DropdownMenuItem
                key={child.href}
                render={<Link href={child.href} />}
                data-guide={guide}
                className={cn(
                  "h-9 gap-2 rounded-lg px-3 text-[13px]",
                  active
                    ? "bg-primary font-semibold text-primary-foreground focus:bg-primary focus:text-primary-foreground data-highlighted:bg-primary data-highlighted:text-primary-foreground"
                    : "text-muted-foreground focus:bg-accent focus:text-accent-foreground",
                )}
              >
                <ChildIcon className="size-3.5 shrink-0" />
                <span className="truncate">{child.label}</span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
}

function NavNodes({ nodes, pathname }: { nodes: NavNode[]; pathname: string }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const { state, setOpen: setSidebarOpen } = useSidebar();
  const collapsed = state === "collapsed";

  useEffect(() => {
    function onExpand(e: Event) {
      const target = e.target as HTMLElement | null;
      const guide = target?.getAttribute("data-guide");
      if (guide !== "manage-group") return;
      setSidebarOpen(true);
      setOpen((s) => ({ ...s, manage: true }));
    }
    document.addEventListener("guide:expand", onExpand);
    return () => document.removeEventListener("guide:expand", onExpand);
  }, [setSidebarOpen]);

  return (
    <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
      {nodes.map((node) => {
        if (node.kind === "link") {
          const Icon = node.icon;
          const active = isActive(pathname, node.href);
          const guide = GUIDE_BY_HREF[node.href];
          return (
            <SidebarMenuItem key={node.href} data-guide={guide}>
              <SidebarMenuButton
                render={<Link href={node.href} />}
                isActive={active}
                tooltip={node.label}
                className={cn(navButtonClass, active ? navActive : navIdle)}
              >
                <Icon className="size-4 shrink-0" />
                <span>{node.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        }

        if (collapsed) {
          return <CollapsedGroupNav key={node.id} node={node} pathname={pathname} />;
        }

        const Icon = node.icon;
        const childActive = node.children.some((c) => isActive(pathname, c.href));
        const expanded = open[node.id] ?? true;
        return (
          <SidebarMenuItem key={node.id}>
            <SidebarMenuButton
              type="button"
              tooltip={node.label}
              isActive={childActive}
              data-guide={node.id === "manage" ? "manage-group" : undefined}
              onClick={() => setOpen((s) => ({ ...s, [node.id]: !expanded }))}
              className={cn(navButtonClass, childActive ? navParentActive : navIdle)}
            >
              <Icon className="size-4 shrink-0" />
              <span>{node.label}</span>
              <ChevronDown
                className={cn(
                  "ml-auto size-4 shrink-0 transition-transform group-data-[collapsible=icon]:hidden",
                  expanded ? "rotate-0" : "-rotate-90",
                )}
              />
            </SidebarMenuButton>
            {expanded ? (
              <NestedChildren items={node.children} pathname={pathname} />
            ) : null}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

export function AppSidebar({ user }: { user?: User }) {
  const pathname = usePathname();
  const tree = filterNavTree(user);
  const learn = tree.filter((n) => n.group === "learn");
  const ops = tree.filter((n) => n.group === "ops");
  const roleLabel = user ? roleBadgeLabel(user.role) : "EatWell";

  return (
    <Sidebar
      collapsible="icon"
      variant="floating"
      className="top-14! bottom-auto! h-[calc(100svh-3.5rem)] pt-3 pr-0 pb-3 pl-3 md:top-16! md:h-[calc(100svh-4rem)]"
    >
      <SidebarHeader className="flex flex-row items-center gap-1 border-b border-border/70 px-2 py-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 px-1 py-1 group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!">
          <BrandLogo
            variant="onLight"
            size={56}
            className="h-11 w-11 group-data-[collapsible=icon]:h-9 group-data-[collapsible=icon]:w-9"
            priority
          />
          <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">
              EatWell
            </span>
            <span className="truncate text-[11px] text-muted-foreground">
              {roleLabel} Dashboard
            </span>
          </div>
        </div>
        <SidebarTrigger className="shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground group-data-[collapsible=icon]:hidden" />
      </SidebarHeader>

      <SidebarContent className="px-2.5 py-4 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-2">
        {learn.length ? (
          <SidebarGroup
            className="p-0 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:items-center"
            data-guide="learn-nav"
          >
            <SidebarGroupContent className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
              <NavNodes nodes={learn} pathname={pathname} />
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
        {ops.length ? (
          <SidebarGroup className="mt-5 p-0 group-data-[collapsible=icon]:mt-2 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:items-center">
            <SidebarGroupLabel className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Admin
            </SidebarGroupLabel>
            <SidebarGroupContent className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
              <NavNodes nodes={ops} pathname={pathname} />
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>

      <SidebarFooter className="mt-auto flex flex-col gap-2 border-t border-border/70 p-2.5 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-2.5">
        <SidebarTrigger className="hidden text-muted-foreground hover:bg-accent hover:text-foreground group-data-[collapsible=icon]:inline-flex" />
        {user ? <UserAccountMenu user={user} variant="sidebar" /> : null}
      </SidebarFooter>
      <SidebarRail className="after:bg-transparent hover:after:bg-primary/35" />
    </Sidebar>
  );
}
