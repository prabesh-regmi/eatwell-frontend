import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  ChefHat,
  Heart,
  Home,
  Lightbulb,
  MailPlus,
  Trash2,
  Upload,
  Users,
  Folders,
  CookingPot,
  Settings2,
} from "lucide-react";

import type { Role, User } from "@/lib/api/types";
import { hasPermission } from "@/lib/auth/permissions";

export type NavLeaf = {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
  roles?: Role[];
};

export type NavNode =
  | (NavLeaf & { kind: "link"; group: "learn" | "account" | "ops" })
  | {
      kind: "group";
      id: string;
      label: string;
      icon: LucideIcon;
      permission?: string;
      roles?: Role[];
      group: "ops";
      children: NavLeaf[];
    };

/** Flat list + nested Manage/Upload per rebuild plan. */
export const NAV_TREE: NavNode[] = [
  {
    kind: "link",
    href: "/",
    label: "Home",
    icon: Home,
    permission: "home:participant",
    roles: ["USER"],
    group: "learn",
  },
  { kind: "link", href: "/recipes", label: "Recipes", icon: BookOpen, group: "learn" },
  {
    kind: "link",
    href: "/favorites",
    label: "Favorites",
    icon: Heart,
    permission: "engagement:favorites_ratings_notes",
    group: "learn",
  },
  {
    kind: "link",
    href: "/skills",
    label: "Skills",
    icon: ChefHat,
    permission: "content:skills_tips.read",
    group: "learn",
  },
  {
    kind: "link",
    href: "/tips",
    label: "Tips",
    icon: Lightbulb,
    permission: "content:skills_tips.read",
    group: "learn",
  },
  {
    kind: "group",
    id: "manage",
    label: "Manage",
    icon: Settings2,
    permission: "admin:users.manage",
    roles: ["ADMIN"],
    group: "ops",
    children: [
      { href: "/admin/users", label: "Users", icon: Users, permission: "admin:users.manage", roles: ["ADMIN"] },
      { href: "/admin/clients", label: "Clients", icon: Users, permission: "admin:clients.manage", roles: ["ADMIN"] },
      { href: "/admin/programs", label: "Programs", icon: Folders, permission: "admin:programs.manage", roles: ["ADMIN"] },
      { href: "/admin/recipes", label: "Recipes", icon: CookingPot, permission: "admin:recipes.write", roles: ["ADMIN"] },
      { href: "/admin/skills", label: "Skills", icon: ChefHat, permission: "admin:skills_tips.write", roles: ["ADMIN"] },
      { href: "/admin/tips", label: "Tips", icon: Lightbulb, permission: "admin:skills_tips.write", roles: ["ADMIN"] },
    ],
  },
  {
    kind: "link",
    href: "/admin/upload",
    label: "Upload",
    icon: Upload,
    permission: "admin:recipes.write",
    roles: ["ADMIN"],
    group: "ops",
  },
  {
    kind: "link",
    href: "/admin/invites",
    label: "Invites",
    icon: MailPlus,
    permission: "invites:create",
    roles: ["ADMIN"],
    group: "ops",
  },
  {
    kind: "link",
    href: "/admin/trash",
    label: "Trash",
    icon: Trash2,
    permission: "admin:trash",
    roles: ["ADMIN"],
    group: "ops",
  },
];

function leafAllowed(user: User, leaf: NavLeaf): boolean {
  if (leaf.roles && !leaf.roles.includes(user.role)) return false;
  if (leaf.permission && !hasPermission(user.permissions, leaf.permission)) return false;
  return true;
}

export function filterNavTree(user: User | undefined): NavNode[] {
  if (!user) return [];
  const out: NavNode[] = [];
  for (const node of NAV_TREE) {
    if (node.kind === "link") {
      if (leafAllowed(user, node)) out.push(node);
      continue;
    }
    if (node.roles && !node.roles.includes(user.role)) continue;
    if (node.permission && !hasPermission(user.permissions, node.permission)) continue;
    const children = node.children.filter((c) => leafAllowed(user, c));
    if (children.length) out.push({ ...node, children });
  }
  return out;
}

/** First sidebar destination after onboarding / login by role. */
export function firstNavHref(user: User): string {
  for (const node of filterNavTree(user)) {
    if (node.kind === "link") return node.href;
    if (node.kind === "group" && node.children[0]) return node.children[0].href;
  }
  return "/";
}

export function roleBadgeLabel(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "CLIENT":
      return "Organization";
    case "USER":
      return "Participant";
    default:
      return role;
  }
}

export function resolveTitle(pathname: string): { title: string; description?: string } {
  const map: Record<string, { title: string; description?: string }> = {
    "/": { title: "Home", description: "Your weekly program schedule" },
    "/recipes": { title: "Recipes", description: "Browse recipes for your role" },
    "/recipes/detail": { title: "Recipe", description: "Make this recipe" },
    "/favorites": { title: "Favorites", description: "Saved recipes, skills, and tips" },
    "/skills": { title: "Skills", description: "Culinary skills library" },
    "/skills/detail": { title: "Skill" },
    "/tips": { title: "Tips", description: "Cooking tips and techniques" },
    "/tips/detail": { title: "Tip" },
    "/profile": { title: "Profile", description: "Account and personal details" },
    "/admin": { title: "Manage", description: "Administration hub" },
    "/admin/users": { title: "Users", description: "Search and manage accounts" },
    "/admin/clients": { title: "Clients", description: "Organization accounts and invites" },
    "/admin/programs": { title: "Programs", description: "Create and configure programs" },
    "/admin/programs/detail": { title: "Program details" },
    "/admin/recipes": { title: "Manage recipes", description: "Browse and edit the recipe catalog" },
    "/admin/recipes/detail": { title: "Recipe details", description: "Edit recipe content and images" },
    "/admin/skills": { title: "Manage skills", description: "Edit culinary skills" },
    "/admin/skills/detail": { title: "Skill details", description: "Edit skill content and image" },
    "/admin/tips": { title: "Manage tips", description: "Edit cooking tips" },
    "/admin/tips/detail": { title: "Tip details", description: "Edit tip content and image" },
    "/admin/invites": { title: "Invites", description: "Send secure invitation links" },
    "/admin/upload": { title: "Upload", description: "Create recipes, skills, and tips" },
    "/admin/upload/recipe": { title: "Upload", description: "Create recipes, skills, and tips" },
    "/admin/upload/skill": { title: "Upload", description: "Create recipes, skills, and tips" },
    "/admin/upload/tip": { title: "Upload", description: "Create recipes, skills, and tips" },
    "/admin/trash": { title: "Trash", description: "Restore or permanently delete recipes" },
    "/complete-profile": { title: "Complete profile", description: "Finish onboarding" },
    "/survey": { title: "Survey", description: "Optional feedback survey" },
  };
  if (map[pathname]) return map[pathname];
  return { title: "EatWell" };
}
