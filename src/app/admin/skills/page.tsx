"use client";

import { useRouter } from "nextjs-toploader/app";
import { useQuery } from "@tanstack/react-query";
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
import type { Skill } from "@/lib/api/types";
import { formatAdminDate } from "@/lib/format-date";
import { mediaUrl } from "@/lib/media";
import { adminSkillHref, adminUploadHref } from "@/lib/routes";

type SortKey = "updated-desc" | "updated-asc" | "name-asc" | "name-desc";

const SORT_ITEMS: AdminListSelectItem[] = [
  { label: "Recently updated", value: "updated-desc" },
  { label: "Oldest update", value: "updated-asc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
];

function sortTimestamp(s: Skill) {
  return new Date(s.updated_at || s.created_at).getTime();
}

function AdminSkills() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("updated-desc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => apiFetch<Skill[]>("/skills"),
  });

  const items = skills.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = items.filter((s) => {
      if (term && !s.name.toLowerCase().includes(term)) return false;
      return true;
    });

    list.sort((a, b) => {
      switch (sort) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "updated-asc":
          return sortTimestamp(a) - sortTimestamp(b);
        case "updated-desc":
          return sortTimestamp(b) - sortTimestamp(a);
        default:
          return 0;
      }
    });
    return list;
  }, [items, search, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, sort, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage skills"
        description="Browse and edit culinary skills."
        actionLabel="Upload skill"
        onAction={() => router.push(adminUploadHref("skill"))}
      />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search skills…"
        searchAriaLabel="Search skills"
        sort={sort}
        onSortChange={(v) => setSort((v as SortKey) || "updated-desc")}
        sortItems={SORT_ITEMS}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
      />

      {skills.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-md" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No skills yet.</p>
          <Button className="mt-4" onClick={() => router.push(adminUploadHref("skill"))}>
            Upload your first skill
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No skills match your search.</p>
          <Button className="mt-4" variant="outline" onClick={() => setSearch("")}>
            Clear search
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <ul className="divide-y overflow-hidden rounded-md border bg-white">
            {pageItems.map((s) => (
              <AdminManageRow
                key={s.id}
                href={adminSkillHref(s.id)}
                title={s.name}
                thumbSrc={s.image_key ? mediaUrl(s.image_key) : null}
              >
                <p className="text-xs text-muted-foreground">
                  Updated {formatAdminDate(s.updated_at || s.created_at)}
                </p>
              </AdminManageRow>
            ))}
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

export default function AdminSkillsPage() {
  return (
    <RequireAuth>
      <AdminSkills />
    </RequireAuth>
  );
}
