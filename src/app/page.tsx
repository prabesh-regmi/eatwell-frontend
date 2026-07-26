"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarDays, Heart } from "lucide-react";

import { RequireAuth } from "@/components/require-auth";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { Favorite, Recipe, User } from "@/lib/api/types";
import { roleBadgeLabel } from "@/lib/auth/navigation";
import { hasPermission } from "@/lib/auth/permissions";

function groupByWeek(recipes: Recipe[]): Map<number, Recipe[]> {
  const map = new Map<number, Recipe[]>();
  for (const r of recipes) {
    const w = r.week && r.week > 0 ? r.week : 0;
    if (!map.has(w)) map.set(w, []);
    map.get(w)!.push(r);
  }
  return map;
}

function ParticipantHome({ recipes, favIds }: { recipes: Recipe[]; favIds: Set<string> }) {
  const grouped = groupByWeek(recipes);
  const weeks = [...grouped.keys()].filter((w) => w > 0).sort((a, b) => a - b);
  const currentWeek = weeks.length ? Math.max(...weeks) : 0;
  const totalEstimate = Math.max(currentWeek, 8);
  const progress = totalEstimate > 0 ? Math.round((currentWeek / totalEstimate) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-md border bg-white p-6 md:p-8">
        <Badge variant="secondary" className="mb-3">
          Weekly program
        </Badge>
        <h2 className="text-2xl font-semibold tracking-tight text-[#202020] md:text-3xl">
          Your cooking weeks
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Recipes unlock week by week from your join date. Past and current weeks are shown below.
        </p>
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-[#202020]">
              Week {currentWeek || "—"} of ~{totalEstimate}
            </span>
            <span className="text-muted-foreground">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </section>

      {weeks.length === 0 ? (
        <Card className="border bg-white shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-5 text-primary" />
              No recipes yet
            </CardTitle>
            <CardDescription>
              You are enrolled, but no recipes are visible for your current week. Check back soon.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button render={<Link href="/recipes" />}>Browse recipes</Button>
          </CardContent>
        </Card>
      ) : (
        weeks.map((week) => (
          <section key={week} className="space-y-3">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold">Week {week}</h3>
              {week === currentWeek ? <Badge>Current</Badge> : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {(grouped.get(week) ?? []).map((r) => (
                <RecipeCard key={r.id} recipe={r} favorited={favIds.has(r.id)} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function StaffHome({ user }: { user: User }) {
  const isAdmin = hasPermission(user.permissions, "admin:users.manage");
  const isClient = user.role === "CLIENT";

  return (
    <div className="space-y-6">
      <section className="rounded-md border bg-white p-6 md:p-8">
        <Badge variant="secondary" className="mb-3">
          {roleBadgeLabel(user.role)}
        </Badge>
        <h2 className="text-2xl font-semibold tracking-tight text-[#202020] md:text-3xl">
          Welcome{user.first_name ? `, ${user.first_name}` : ""}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {isClient
            ? "Browse your assigned program recipes and manage invites for your organization."
            : "Manage programs, content, and enrollments from the sidebar."}
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border bg-white shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="size-4 text-primary" />
              Recipes
            </CardTitle>
            <CardDescription>
              {isClient ? "Full curriculum visibility for assigned programs." : "Catalog and content ops."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button render={<Link href="/recipes" />}>Open recipes</Button>
          </CardContent>
        </Card>
        {isAdmin ? (
          <Card className="border bg-white shadow-none">
            <CardHeader>
              <CardTitle className="text-lg">Manage</CardTitle>
              <CardDescription>Users, programs, uploads, and trash.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button render={<Link href="/admin/programs" />}>Programs</Button>
              <Button variant="outline" render={<Link href="/admin/invites" />}>
                Invites
              </Button>
              <Button variant="outline" render={<Link href="/admin/upload/recipe" />}>
                Upload
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border bg-white shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Heart className="size-4 text-primary" />
                Favorites
              </CardTitle>
              <CardDescription>Saved recipes, skills, and tips.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" render={<Link href="/favorites" />}>
                View favorites
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function Dashboard() {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<User>("/auth/me"),
  });

  const isParticipant = me.data
    ? hasPermission(me.data.permissions, "home:participant")
    : false;

  const recipes = useQuery({
    queryKey: ["recipes", "visible"],
    queryFn: () => apiFetch<Recipe[]>("/recipes?scope=visible"),
    enabled: isParticipant,
  });

  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
    enabled: isParticipant,
  });

  if (!me.data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-40 w-full rounded-md" />
        <Skeleton className="h-24 w-full rounded-md" />
      </div>
    );
  }

  if (!isParticipant) {
    return <StaffHome user={me.data} />;
  }

  if (recipes.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-40 w-full rounded-md" />
        <Skeleton className="h-48 w-full rounded-md" />
      </div>
    );
  }

  const favIds = new Set(
    (favorites.data ?? [])
      .filter((f) => f.target_type === "recipe")
      .map((f) => f.target_id),
  );

  return <ParticipantHome recipes={recipes.data ?? []} favIds={favIds} />;
}

export default function HomePage() {
  return (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  );
}
