"use client";

import { useRouter } from "nextjs-toploader/app";
import { useQuery } from "@tanstack/react-query";
import { Heart, ImageIcon, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  AdminListControls,
  type AdminListSelectItem,
} from "@/components/admin/admin-list-controls";
import { AdminListPagination } from "@/components/admin/admin-list-pagination";
import { AdminManageRow } from "@/components/admin/admin-manage-row";
import { RequireAuth } from "@/components/require-auth";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { Recipe } from "@/lib/api/types";
import { formatAdminDate } from "@/lib/format-date";
import { mediaUrl } from "@/lib/media";
import { adminRecipeHref, adminUploadHref } from "@/lib/routes";

type FilterKey = "all" | "protected" | "unprotected" | "has-covers" | "no-covers";
type SortKey =
  | "updated-desc"
  | "updated-asc"
  | "name-asc"
  | "name-desc"
  | "rating-desc"
  | "favorites-desc";

const FILTER_ITEMS: AdminListSelectItem[] = [
  { label: "All recipes", value: "all" },
  { label: "Protected", value: "protected" },
  { label: "Not protected", value: "unprotected" },
  { label: "Has covers", value: "has-covers" },
  { label: "No covers", value: "no-covers" },
];

const SORT_ITEMS: AdminListSelectItem[] = [
  { label: "Recently updated", value: "updated-desc" },
  { label: "Oldest update", value: "updated-asc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Highest rated", value: "rating-desc" },
  { label: "Most favorited", value: "favorites-desc" },
];

function coverCount(r: Recipe) {
  return (r.assets ?? []).filter((a) => a.kind === "COVER").length;
}

function firstCover(r: Recipe) {
  const cover = (r.assets ?? [])
    .filter((a) => a.kind === "COVER")
    .sort((a, b) => a.sort_order - b.sort_order)[0];
  if (!cover) return null;
  return mediaUrl(cover.url ?? cover.storage_key);
}

function AdminRecipes() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("updated-desc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const recipes = useQuery({
    queryKey: ["recipes", "catalog"],
    queryFn: () => apiFetch<Recipe[]>("/recipes?scope=catalog"),
  });

  const items = recipes.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = items.filter((r) => {
      if (term && !r.name.toLowerCase().includes(term)) return false;
      const covers = coverCount(r);
      switch (filter) {
        case "protected":
          return r.is_protected;
        case "unprotected":
          return !r.is_protected;
        case "has-covers":
          return covers > 0;
        case "no-covers":
          return covers === 0;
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
        case "updated-asc":
          return new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
        case "updated-desc":
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        case "rating-desc":
          return b.avg_rating - a.avg_rating;
        case "favorites-desc":
          return b.num_favorites - a.num_favorites;
        default:
          return 0;
      }
    });
    return list;
  }, [items, search, filter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, filter, sort, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage recipes"
        description="Browse and edit the recipe catalog."
        actionLabel="Upload recipe"
        onAction={() => router.push(adminUploadHref())}
      />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search recipes…"
        searchAriaLabel="Search recipes"
        filter={filter}
        onFilterChange={(v) => setFilter((v as FilterKey) || "all")}
        filterItems={FILTER_ITEMS}
        sort={sort}
        onSortChange={(v) => setSort((v as SortKey) || "updated-desc")}
        sortItems={SORT_ITEMS}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
      />

      {recipes.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-md" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No recipes yet.</p>
          <Button className="mt-4" onClick={() => router.push(adminUploadHref())}>
            Upload your first recipe
          </Button>
        </div>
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
        <div className="space-y-3">
          <ul className="divide-y overflow-hidden rounded-md border bg-white">
            {pageItems.map((r) => {
              const cover = firstCover(r);
              const covers = coverCount(r);
              return (
                <AdminManageRow
                  key={r.id}
                  href={adminRecipeHref(r.id)}
                  title={r.name}
                  thumbSrc={cover}
                >
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                      {r.avg_rating.toFixed(1)} ({r.num_ratings})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                      {r.num_favorites} fav{r.num_favorites === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                      {covers} cover{covers === 1 ? "" : "s"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Updated {formatAdminDate(r.updated_at)}
                    {r.is_protected ? " · Protected" : ""}
                  </p>
                </AdminManageRow>
              );
            })}
          </ul>

          <AdminListPagination
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={filtered.length}
            filteredFrom={items.length}
            page={safePage}
            totalPages={totalPages}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
          />
        </div>
      )}
    </div>
  );
}

export default function AdminRecipesPage() {
  return (
    <RequireAuth>
      <AdminRecipes />
    </RequireAuth>
  );
}
