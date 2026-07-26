"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { AdminListControls } from "@/components/admin/admin-list-controls";
import { ContentCard } from "@/components/content/content-card";
import { RequireAuth } from "@/components/require-auth";
import { InfiniteScrollSentinel } from "@/components/shared/infinite-scroll-sentinel";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { Favorite, Skill } from "@/lib/api/types";
import { useInfiniteSlice } from "@/lib/hooks/use-infinite-slice";
import { skillHref } from "@/lib/routes";

const PAGE_SIZE = 12;

function SkillsContent() {
  const [search, setSearch] = useState("");

  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => apiFetch<Skill[]>("/skills"),
  });
  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
  });
  const favIds = useMemo(
    () =>
      new Set(
        (favorites.data ?? [])
          .filter((f) => f.target_type === "skill")
          .map((f) => f.target_id),
      ),
    [favorites.data],
  );

  const items = skills.data ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((s) => {
      const hay = `${s.name} ${s.description ?? ""}`.toLowerCase();
      return hay.includes(term);
    });
  }, [items, search]);

  const { visibleItems, hasMore, sentinelRef, total } = useInfiniteSlice(
    filtered,
    PAGE_SIZE,
    search,
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Skills" description="Culinary skills library." />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search skills…"
        searchAriaLabel="Search skills"
      />

      {skills.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-md" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-md border bg-white p-6 text-sm text-muted-foreground">No skills yet.</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No skills match your search.</p>
          <Button className="mt-4" variant="outline" onClick={() => setSearch("")}>
            Clear search
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Showing {visibleItems.length} of {total}
            {total !== items.length ? ` (filtered from ${items.length})` : ""}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((s) => (
              <ContentCard
                key={s.id}
                id={s.id}
                name={s.name}
                description={s.description}
                href={skillHref(s.id)}
                targetType="skill"
                favorited={favIds.has(s.id)}
                imageKey={s.image_key}
              />
            ))}
          </div>
          <InfiniteScrollSentinel sentinelRef={sentinelRef} hasMore={hasMore} />
        </>
      )}
    </div>
  );
}

export default function SkillsPage() {
  return (
    <RequireAuth>
      <SkillsContent />
    </RequireAuth>
  );
}
