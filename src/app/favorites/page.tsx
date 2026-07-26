"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { BookOpen, ChefHat, Lightbulb } from "lucide-react";
import { useState } from "react";

import { ContentCard } from "@/components/content/content-card";
import { RequireAuth } from "@/components/require-auth";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { PageHeader } from "@/components/shared/page-header";
import { TabsContent, UnderlineTabsCard } from "@/components/shared/underline-tabs-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api/client";
import type { Favorite, Recipe, Skill, Tip } from "@/lib/api/types";
import { skillHref, tipHref } from "@/lib/routes";

const PAGE_SIZE = 6;

function FavoritesContent() {
  const [visibleRecipes, setVisibleRecipes] = useState(PAGE_SIZE);
  const [visibleSkills, setVisibleSkills] = useState(PAGE_SIZE);
  const [visibleTips, setVisibleTips] = useState(PAGE_SIZE);

  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
  });

  const items = favorites.data ?? [];
  const recipeFavs = items.filter((f) => f.target_type === "recipe");
  const skillFavs = items.filter((f) => f.target_type === "skill");
  const tipFavs = items.filter((f) => f.target_type === "tip");

  const recipeQueries = useQueries({
    queries: recipeFavs.map((f) => ({
      queryKey: ["recipe", f.target_id],
      queryFn: () => apiFetch<Recipe>(`/recipes/${f.target_id}`),
    })),
  });

  const skillQueries = useQueries({
    queries: skillFavs.map((f) => ({
      queryKey: ["skill", f.target_id],
      queryFn: () => apiFetch<Skill>(`/skills/${f.target_id}`),
    })),
  });

  const tipQueries = useQueries({
    queries: tipFavs.map((f) => ({
      queryKey: ["tip", f.target_id],
      queryFn: () => apiFetch<Tip>(`/tips/${f.target_id}`),
    })),
  });

  const recipes = recipeQueries.map((q) => q.data).filter(Boolean) as Recipe[];
  const skills = skillQueries.map((q) => q.data).filter(Boolean) as Skill[];
  const tips = tipQueries.map((q) => q.data).filter(Boolean) as Tip[];

  const loading =
    favorites.isLoading ||
    recipeQueries.some((q) => q.isLoading) ||
    skillQueries.some((q) => q.isLoading) ||
    tipQueries.some((q) => q.isLoading);

  return (
    <div className="space-y-6">
      <PageHeader title="Favorites" description="Saved recipes, skills, and tips." />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-md" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-md border bg-white p-6 text-sm text-muted-foreground">
          No favorites yet. Heart a recipe, skill, or tip to save it here.
        </p>
      ) : (
        <UnderlineTabsCard
          defaultValue="recipes"
          list={
            <>
              <TabsTrigger value="recipes">
                <BookOpen className="size-4" />
                Recipes ({recipes.length})
              </TabsTrigger>
              <TabsTrigger value="skills">
                <ChefHat className="size-4" />
                Skills ({skills.length})
              </TabsTrigger>
              <TabsTrigger value="tips">
                <Lightbulb className="size-4" />
                Tips ({tips.length})
              </TabsTrigger>
            </>
          }
        >
            <TabsContent value="recipes" className="m-0 mt-6">
              <div className="space-y-4 rounded-md border bg-white p-6">
              {recipes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No favorite recipes yet.</p>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {recipes.slice(0, visibleRecipes).map((r) => (
                      <RecipeCard key={r.id} recipe={r} favorited />
                    ))}
                  </div>
                  {visibleRecipes < recipes.length ? (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={() => setVisibleRecipes((n) => n + PAGE_SIZE)}
                      >
                        View more
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
              </div>
            </TabsContent>

            <TabsContent value="skills" className="m-0 mt-6">
              <div className="space-y-4 rounded-md border bg-white p-6">
              {skills.length === 0 ? (
                <p className="text-sm text-muted-foreground">No favorite skills yet.</p>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {skills.slice(0, visibleSkills).map((s) => (
                      <ContentCard
                        key={s.id}
                        id={s.id}
                        name={s.name}
                        description={s.description}
                        href={skillHref(s.id)}
                        targetType="skill"
                        favorited
                        imageKey={s.image_key}
                      />
                    ))}
                  </div>
                  {visibleSkills < skills.length ? (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={() => setVisibleSkills((n) => n + PAGE_SIZE)}
                      >
                        View more
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
              </div>
            </TabsContent>

            <TabsContent value="tips" className="m-0 mt-6">
              <div className="space-y-4 rounded-md border bg-white p-6">
              {tips.length === 0 ? (
                <p className="text-sm text-muted-foreground">No favorite tips yet.</p>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {tips.slice(0, visibleTips).map((t) => (
                      <ContentCard
                        key={t.id}
                        id={t.id}
                        name={t.name}
                        description={t.description}
                        href={tipHref(t.id)}
                        targetType="tip"
                        favorited
                        imageKey={t.image_key}
                      />
                    ))}
                  </div>
                  {visibleTips < tips.length ? (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={() => setVisibleTips((n) => n + PAGE_SIZE)}
                      >
                        View more
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
              </div>
            </TabsContent>
        </UnderlineTabsCard>
      )}
    </div>
  );
}

export default function FavoritesPage() {
  return (
    <RequireAuth>
      <FavoritesContent />
    </RequireAuth>
  );
}
