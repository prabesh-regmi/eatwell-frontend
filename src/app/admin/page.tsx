"use client";

import Link from "next/link";
import {
  ChefHat,
  CookingPot,
  Folders,
  Lightbulb,
  MailPlus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";

import { RequireAuth } from "@/components/require-auth";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const LINKS = [
  { href: "/admin/users", title: "Users", description: "Search, roles, enroll, delete.", icon: Users },
  { href: "/admin/clients", title: "Clients", description: "Organization accounts and invites.", icon: Users },
  { href: "/admin/programs", title: "Programs", description: "Curriculum weeks and assignments.", icon: Folders },
  { href: "/admin/recipes", title: "Recipes", description: "Edit and soft-delete catalog recipes.", icon: CookingPot },
  { href: "/admin/skills", title: "Skills", description: "Manage culinary skills.", icon: ChefHat },
  { href: "/admin/tips", title: "Tips", description: "Manage cooking tips.", icon: Lightbulb },
  { href: "/admin/invites", title: "Invites", description: "Send secure invitation links.", icon: MailPlus },
  { href: "/admin/upload", title: "Upload", description: "Create recipes, skills, and tips.", icon: Upload },
  { href: "/admin/trash", title: "Trash", description: "Restore or hard-delete recipes.", icon: Trash2 },
] as const;

function ManageHome() {
  return (
    <div className="space-y-6">
      <PageHeader title="Manage" description="Administration hub for EatWell content and accounts." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LINKS.map((tab) => {
          const Icon = tab.icon;
          return (
            <Card key={tab.href} className="border bg-white shadow-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Icon className="size-4 text-primary" />
                  {tab.title}
                </CardTitle>
                <CardDescription>{tab.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button render={<Link href={tab.href} />}>Open</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <RequireAuth>
      <ManageHome />
    </RequireAuth>
  );
}
