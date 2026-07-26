"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  AdminListControls,
  type AdminListSelectItem,
} from "@/components/admin/admin-list-controls";
import { AdminListPagination } from "@/components/admin/admin-list-pagination";
import { AdminManageRow } from "@/components/admin/admin-manage-row";
import { UserFilterCombobox } from "@/components/admin/user-filter-combobox";
import { RequireAuth } from "@/components/require-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { TrashItem, TrashItemType, TrashListResponse } from "@/lib/api/types";
import { formatAdminDate, formatAdminDateTime } from "@/lib/format-date";
import { mediaUrl } from "@/lib/media";
import { adminTrashHref } from "@/lib/routes";
import { cn } from "@/lib/utils";

type TypeFilter = "all" | TrashItemType;
type SortKey = "deleted-desc" | "deleted-asc" | "name-asc" | "name-desc" | "purge-asc";

const TYPE_ITEMS: AdminListSelectItem[] = [
  { label: "All types", value: "all" },
  { label: "Recipes", value: "recipe" },
  { label: "Skills", value: "skill" },
  { label: "Tips", value: "tip" },
];

const SORT_ITEMS: AdminListSelectItem[] = [
  { label: "Recently deleted", value: "deleted-desc" },
  { label: "Oldest deleted", value: "deleted-asc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Purge soonest", value: "purge-asc" },
];

function itemKey(item: TrashItem) {
  return `${item.type}:${item.id}`;
}

function typeLabel(type: TrashItemType) {
  switch (type) {
    case "recipe":
      return "Recipe";
    case "skill":
      return "Skill";
    case "tip":
      return "Tip";
  }
}

function TrashAdmin() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [deletedBy, setDeletedBy] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("deleted-desc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hardTarget, setHardTarget] = useState<TrashItem | null>(null);

  const trash = useQuery({
    queryKey: ["trash", typeFilter, deletedBy, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (deletedBy) params.set("deleted_by", deletedBy);
      if (search.trim()) params.set("q", search.trim());
      const qs = params.toString();
      return apiFetch<TrashListResponse>(`/trash${qs ? `?${qs}` : ""}`);
    },
  });

  const items = trash.data?.items ?? [];
  const deleters = trash.data?.deleters ?? [];

  const sorted = useMemo(() => {
    const list = [...items];
    list.sort((a, b) => {
      switch (sort) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "deleted-asc":
          return new Date(a.deleted_at).getTime() - new Date(b.deleted_at).getTime();
        case "deleted-desc":
          return new Date(b.deleted_at).getTime() - new Date(a.deleted_at).getTime();
        case "purge-asc":
          return new Date(a.purge_after).getTime() - new Date(b.purge_after).getTime();
        default:
          return 0;
      }
    });
    return list;
  }, [items, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, deletedBy, sort, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    setSelected(new Set());
  }, [typeFilter, deletedBy, search]);

  const rangeStart = sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, sorted.length);

  const pageKeys = pageItems.map(itemKey);
  const allPageSelected =
    pageKeys.length > 0 && pageKeys.every((k) => selected.has(k));

  function toggleOne(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageKeys.forEach((k) => next.delete(k));
      } else {
        pageKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  }

  const restore = useMutation({
    mutationFn: (refs: { type: TrashItemType; id: string }[]) =>
      apiFetch("/trash/restore", {
        method: "POST",
        body: JSON.stringify({ items: refs }),
      }),
    onSuccess: async (_data, refs) => {
      toast.success(
        refs.length === 1 ? "Item restored" : `${refs.length} items restored`,
      );
      setSelected(new Set());
      await qc.invalidateQueries({ queryKey: ["trash"] });
      await qc.invalidateQueries({ queryKey: ["recipes"] });
      await qc.invalidateQueries({ queryKey: ["skills"] });
      await qc.invalidateQueries({ queryKey: ["tips"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Restore failed"),
  });

  const hardDelete = useMutation({
    mutationFn: (item: TrashItem) =>
      apiFetch(`/trash/${item.type}/${item.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success("Permanently deleted");
      setHardTarget(null);
      await qc.invalidateQueries({ queryKey: ["trash"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  const selectedRefs = useMemo(() => {
    return sorted
      .filter((i) => selected.has(itemKey(i)))
      .map((i) => ({ type: i.type, id: i.id }));
  }, [sorted, selected]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trash"
        description="Items stay here for 30 days, then are permanently deleted automatically."
      />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search trash…"
        searchAriaLabel="Search trash"
        filter={typeFilter}
        onFilterChange={(v) => setTypeFilter((v as TypeFilter) || "all")}
        filterItems={TYPE_ITEMS}
        sort={sort}
        onSortChange={(v) => setSort((v as SortKey) || "deleted-desc")}
        sortItems={SORT_ITEMS}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        trailing={
          <UserFilterCombobox
            value={deletedBy}
            onChange={setDeletedBy}
            options={deleters}
            allLabel="Anyone"
            searchPlaceholder="Search users…"
          />
        }
      />

      {selectedRefs.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border bg-white px-4 py-3">
          <p className="mr-auto text-sm font-medium text-[#202020]">
            {selectedRefs.length} selected
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={restore.isPending}
            onClick={() => restore.mutate(selectedRefs)}
          >
            <RotateCcw className="size-3.5" />
            Restore selected
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-md border bg-white">
        {trash.isLoading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : sorted.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Trash is empty.</p>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b px-4 py-2.5 sm:px-5">
              <input
                type="checkbox"
                className="size-4 accent-[#0a5429]"
                checked={allPageSelected}
                onChange={togglePage}
                aria-label="Select all on this page"
              />
              <span className="text-xs font-medium text-muted-foreground">Select all</span>
            </div>
            <ul className="divide-y">
              {pageItems.map((item) => {
                const key = itemKey(item);
                const checked = selected.has(key);
                return (
                  <AdminManageRow
                    key={key}
                    href={adminTrashHref(item.type, item.id)}
                    title={item.name}
                    thumbSrc={mediaUrl(item.thumb_key)}
                    actionLabel="Detail"
                    leading={
                      <input
                        type="checkbox"
                        className="mt-5 size-4 shrink-0 accent-[#0a5429]"
                        checked={checked}
                        onChange={() => toggleOne(key)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Select ${item.name}`}
                      />
                    }
                    actions={
                      <div className="mt-1 flex shrink-0 flex-col gap-2 sm:flex-row">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={restore.isPending}
                          onClick={() =>
                            restore.mutate([{ type: item.type, id: item.id }])
                          }
                        >
                          <RotateCcw className="size-3.5" />
                          Restore
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={item.is_protected}
                          onClick={() => setHardTarget(item)}
                        >
                          <Trash2 className="size-3.5" />
                          Delete forever
                        </Button>
                      </div>
                    }
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
                          "bg-[#e8f6ee] text-[#0a5429]",
                        )}
                      >
                        {typeLabel(item.type)}
                      </span>
                      {item.is_protected ? (
                        <span className="text-xs text-amber-700">Protected</span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="size-3.5" />
                        Deleted {formatAdminDateTime(item.deleted_at)}
                      </span>
                      <span>·</span>
                      <span>by {item.deleted_by_name ?? "—"}</span>
                      <span>·</span>
                      <span>Purges {formatAdminDate(item.purge_after)}</span>
                    </div>
                  </AdminManageRow>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {sorted.length > 0 ? (
        <AdminListPagination
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          total={sorted.length}
          page={safePage}
          totalPages={totalPages}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(hardTarget)}
        title="Permanently delete?"
        description="This cannot be undone. Associated media will be cleaned up where applicable."
        confirmLabel="Delete forever"
        destructive
        loading={hardDelete.isPending}
        onOpenChange={(o) => !o && setHardTarget(null)}
        onConfirm={() => hardTarget && hardDelete.mutate(hardTarget)}
      />
    </div>
  );
}

export default function TrashPage() {
  return (
    <RequireAuth>
      <TrashAdmin />
    </RequireAuth>
  );
}
