"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import {
  AdminListControls,
  type AdminListSelectItem,
} from "@/components/admin/admin-list-controls";
import { RequireAuth } from "@/components/require-auth";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { InfiniteScrollSentinel } from "@/components/shared/infinite-scroll-sentinel";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { Favorite, Recipe } from "@/lib/api/types";
import { useInfiniteSlice } from "@/lib/hooks/use-infinite-slice";

type FilterKey = "all" | "favorites" | "with-video" | "has-week";
type SortKey =
  | "week-asc"
  | "name-asc"
  | "name-desc"
  | "rating-desc"
  | "newest";

const FILTER_ITEMS: AdminListSelectItem[] = [
  { label: "All recipes", value: "all" },
  { label: "Favorites", value: "favorites" },
  { label: "Has video", value: "with-video" },
  { label: "Assigned week", value: "has-week" },
];

const SORT_ITEMS: AdminListSelectItem[] = [
  { label: "Week (low → high)", value: "week-asc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Highest rated", value: "rating-desc" },
  { label: "Newest", value: "newest" },
];

const PAGE_SIZE = 12;

function RecipesContent() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("week-asc");

  const recipes = useQuery({
    queryKey: ["recipes", "visible"],
    queryFn: () => apiFetch<Recipe[]>("/recipes?scope=visible"),
  });

  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
  });

  const favIds = useMemo(
    () =>
      new Set(
        (favorites.data ?? [])
          .filter((f) => f.target_type === "recipe")
          .map((f) => f.target_id),
      ),
    [favorites.data],
  );

  const items = recipes.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = items.filter((r) => {
      if (term) {
        const hay = `${r.name} ${r.description ?? ""} ${r.ingredients ?? ""}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      switch (filter) {
        case "favorites":
          return favIds.has(r.id);
        case "with-video":
          return Boolean(r.vimeo_id);
        case "has-week":
          return r.week != null && r.week > 0;
        default:
          return true;
      }
    });

    list.sort((a, b) => {
      switch (sort) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "rating-desc":
          return b.avg_rating - a.avg_rating || a.name.localeCompare(b.name);
        case "newest":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case "week-asc":
        default: {
          const aw = a.week != null && a.week > 0 ? a.week : 999;
          const bw = b.week != null && b.week > 0 ? b.week : 999;
          return aw - bw || a.name.localeCompare(b.name);
        }
      }
    });
    return list;
  }, [items, search, filter, sort, favIds]);

  const { visibleItems, hasMore, sentinelRef, total } = useInfiniteSlice(
    filtered,
    PAGE_SIZE,
    `${search}|${filter}|${sort}`,
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Recipes" description="Browse recipes available for your role." />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search recipes…"
        searchAriaLabel="Search recipes"
        filter={filter}
        onFilterChange={(v) => setFilter((v as FilterKey) || "all")}
        filterItems={FILTER_ITEMS}
        sort={sort}
        onSortChange={(v) => setSort((v as SortKey) || "week-asc")}
        sortItems={SORT_ITEMS}
      />

      {recipes.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-md" />
          ))}
        </div>
      ) : recipes.isError ? (
        <p className="text-sm text-destructive">Unable to load recipes.</p>
      ) : items.length === 0 ? (
        <p className="rounded-md border bg-white p-6 text-sm text-muted-foreground">
          No recipes to show yet.
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No recipes match your search or filters.</p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Showing {visibleItems.length} of {total}
            {total !== items.length ? ` (filtered from ${items.length})` : ""}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((r) => (
              <RecipeCard key={r.id} recipe={r} favorited={favIds.has(r.id)} />
            ))}
          </div>
          <InfiniteScrollSentinel sentinelRef={sentinelRef} hasMore={hasMore} />
        </>
      )}
    </div>
  );
}

export default function RecipesPage() {
  return (
    <RequireAuth>
      <RecipesContent />
    </RequireAuth>
  );
}
