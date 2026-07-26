"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Pencil, Trash2, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  AdminListControls,
  type AdminListSelectItem,
} from "@/components/admin/admin-list-controls";
import { AdminListPagination } from "@/components/admin/admin-list-pagination";
import { RequireAuth } from "@/components/require-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api/client";
import type {
  AdminUser,
  AdminUserSearchResult,
  Program,
  Role,
  User,
} from "@/lib/api/types";
import { formatAdminDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

type EditField = "program" | "role" | "client";
type FilterKey = "all" | "USER" | "CLIENT" | "ADMIN" | "complete" | "incomplete";
type SortKey =
  | "email-asc"
  | "email-desc"
  | "name-asc"
  | "name-desc"
  | "role-asc"
  | "visits-desc"
  | "updated-desc";

const FILTER_ITEMS: AdminListSelectItem[] = [
  { label: "All users", value: "all" },
  { label: "Participants (USER)", value: "USER" },
  { label: "Clients", value: "CLIENT" },
  { label: "Admins", value: "ADMIN" },
  { label: "Profile complete", value: "complete" },
  { label: "Profile incomplete", value: "incomplete" },
];

const SORT_ITEMS: AdminListSelectItem[] = [
  { label: "Email A–Z", value: "email-asc" },
  { label: "Email Z–A", value: "email-desc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Role", value: "role-asc" },
  { label: "Most visits", value: "visits-desc" },
  { label: "Recently updated", value: "updated-desc" },
];

function displayName(u: AdminUser) {
  return [u.first_name, u.last_name].filter(Boolean).join(" ") || "—";
}

function AdminUsers() {
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("email-asc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [editField, setEditField] = useState<EditField | null>(null);
  const [programId, setProgramId] = useState<string | null>(null);
  const [role, setRole] = useState<Role>("USER");
  const [sponsorClientId, setSponsorClientId] = useState<string | null>(null);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);

  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<User>("/auth/me"),
  });

  const users = useQuery({
    queryKey: ["admin-users", ""],
    queryFn: () => apiFetch<AdminUserSearchResult>("/admin/users?limit=500"),
  });

  const programs = useQuery({
    queryKey: ["programs"],
    queryFn: () => apiFetch<Program[]>("/programs"),
  });

  const items = users.data?.items ?? [];
  const clients = items.filter((u) => u.role === "CLIENT");

  const programItems = [
    { label: "No program", value: null as string | null },
    ...(programs.data ?? []).map((p) => ({ label: p.name, value: p.id })),
  ];

  const roleItems = [
    { label: "USER", value: "USER" },
    { label: "CLIENT", value: "CLIENT" },
    { label: "ADMIN", value: "ADMIN" },
  ];

  const clientItems = [
    { label: "None", value: null as string | null },
    ...clients.map((c) => ({
      label: [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email,
      value: c.id,
    })),
  ];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = items.filter((u) => {
      if (term) {
        const hay = `${u.email} ${u.first_name ?? ""} ${u.last_name ?? ""} ${u.phone ?? ""}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      switch (filter) {
        case "USER":
        case "CLIENT":
        case "ADMIN":
          return u.role === filter;
        case "complete":
          return u.profile_completed;
        case "incomplete":
          return !u.profile_completed;
        default:
          return true;
      }
    });

    list.sort((a, b) => {
      switch (sort) {
        case "email-desc":
          return b.email.localeCompare(a.email);
        case "name-asc":
          return displayName(a).localeCompare(displayName(b));
        case "name-desc":
          return displayName(b).localeCompare(displayName(a));
        case "role-asc":
          return a.role.localeCompare(b.role) || a.email.localeCompare(b.email);
        case "visits-desc":
          return b.times_visited - a.times_visited;
        case "updated-desc": {
          const aT = new Date(a.updated_at ?? a.created_at ?? 0).getTime();
          const bT = new Date(b.updated_at ?? b.created_at ?? 0).getTime();
          return bT - aT;
        }
        case "email-asc":
        default:
          return a.email.localeCompare(b.email);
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

  useEffect(() => {
    setSelected(new Set());
  }, [search, filter]);

  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filtered.length);

  const myId = me.data?.id ?? null;
  const selectablePageIds = pageItems
    .map((u) => u.id)
    .filter((id) => id !== myId);
  const allPageSelected =
    selectablePageIds.length > 0 &&
    selectablePageIds.every((id) => selected.has(id));

  function toggleOne(id: string) {
    if (id === myId) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allPageSelected) selectablePageIds.forEach((id) => next.delete(id));
      else selectablePageIds.forEach((id) => next.add(id));
      // Never keep the current user selected
      if (myId) next.delete(myId);
      return next;
    });
  }

  function openEdit(field: EditField, user: AdminUser, e: React.MouseEvent) {
    e.stopPropagation();
    // Program enrollment and sponsor client only apply to participant (USER) accounts.
    if ((field === "program" || field === "client") && user.role !== "USER") {
      return;
    }
    setEditUser(user);
    setEditField(field);
    setProgramId(user.program_id);
    setRole(user.role);
    setSponsorClientId(user.sponsor_client_id);
  }

  const patchUser = useMutation({
    mutationFn: async () => {
      if (!editUser || !editField) return;
      const body: Record<string, unknown> = {};
      if (editField === "role") body.role = role;
      if (editField === "client") body.sponsor_client_id = sponsorClientId;
      if (editField === "program") body.program_id = programId;
      return apiFetch(`/admin/users/${editUser.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
    },
    onSuccess: async () => {
      toast.success(
        editField === "program"
          ? "Program updated"
          : editField === "role"
            ? "Role updated"
            : "Client updated",
      );
      setEditUser(null);
      setEditField(null);
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Update failed"),
  });

  const remove = useMutation({
    mutationFn: (ids: string[]) => {
      const safeIds = myId ? ids.filter((id) => id !== myId) : ids;
      if (safeIds.length === 0) {
        throw new ApiError(400, {
          detail: "You cannot delete your own account",
        });
      }
      return safeIds.length === 1
        ? apiFetch(`/admin/users/${safeIds[0]}`, { method: "DELETE" })
        : apiFetch("/admin/users/bulk-delete", {
            method: "POST",
            body: JSON.stringify({ ids: safeIds }),
          });
    },
    onSuccess: async (_data, ids) => {
      const count = myId ? ids.filter((id) => id !== myId).length : ids.length;
      toast.success(count === 1 ? "User deleted" : `${count} users deleted`);
      setDeleteIds(null);
      setSelected(new Set());
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  const selectedCount = selected.size;

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Search and manage accounts." />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by email or name…"
        searchAriaLabel="Search users"
        filter={filter}
        onFilterChange={(v) => setFilter((v as FilterKey) || "all")}
        filterItems={FILTER_ITEMS}
        sort={sort}
        onSortChange={(v) => setSort((v as SortKey) || "email-asc")}
        sortItems={SORT_ITEMS}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
      />

      {users.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-md" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No users yet.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No users match your search or filters.</p>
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
          <div className="overflow-hidden rounded-md border bg-white">
            <div className="flex items-center gap-3 border-b px-4 py-2.5 sm:px-5">
              <input
                type="checkbox"
                className="size-4 accent-[#0a5429]"
                checked={allPageSelected}
                onChange={togglePage}
                aria-label="Select all on this page"
              />
              <span className="text-xs font-medium text-muted-foreground">
                {selectedCount > 0 ? `${selectedCount} selected` : "Select all"}
              </span>
              {selectedCount > 0 ? (
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={remove.isPending}
                    onClick={() => setDeleteIds([...selected])}
                  >
                    <Trash2 className="size-3.5" />
                    Delete selected
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelected(new Set())}
                  >
                    Clear
                  </Button>
                </div>
              ) : null}
            </div>
            <ul className="divide-y">
              {pageItems.map((u) => {
                const open = expandedId === u.id;
                const checked = selected.has(u.id);
                const isSelf = me.data?.id === u.id;
                return (
                  <li
                    key={u.id}
                    className={cn(isSelf && "bg-muted/50")}
                  >
                    <div
                      className={cn(
                        "flex items-start gap-3 px-4 py-4 transition-colors sm:gap-4 sm:px-5",
                        isSelf ? "hover:bg-muted/70" : "hover:bg-[#e8f6ee]",
                        open && !isSelf && "bg-[#e8f6ee]/60",
                        open && isSelf && "bg-muted/70",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-5 size-4 shrink-0 accent-[#0a5429]"
                        checked={checked}
                        disabled={isSelf}
                        onChange={() => toggleOne(u.id)}
                        aria-label={`Select ${u.email}`}
                      />
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-start gap-4 text-left"
                        onClick={() => setExpandedId(open ? null : u.id)}
                      >
                        <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border bg-[#e8f6ee] text-[#0a5429]">
                          <UserRound className="size-6" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-base font-semibold tracking-tight text-[#202020]">
                              {u.email}
                            </h3>
                            <span className="rounded-md bg-[#e8f6ee] px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0a5429]">
                              {u.role}
                            </span>
                            {isSelf ? (
                              <span className="text-xs text-muted-foreground">(you)</span>
                            ) : null}
                          </div>
                          <p className="truncate text-sm text-muted-foreground">
                            {displayName(u)}
                            {u.role === "USER" && u.program_name ? ` · ${u.program_name}` : ""}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {u.profile_completed ? "Profile complete" : "Profile incomplete"}
                            {" · "}
                            {u.times_visited} visit{u.times_visited === 1 ? "" : "s"}
                            {u.updated_at
                              ? ` · Updated ${formatAdminDate(u.updated_at)}`
                              : ""}
                          </p>
                        </div>
                        <ChevronDown
                          className={cn(
                            "mt-1 size-4 shrink-0 text-[#0a5429] transition-transform",
                            open && "rotate-180",
                          )}
                        />
                      </button>
                    </div>

                    {open ? (
                      <div
                        className={cn(
                          "space-y-4 border-t px-4 py-4 text-sm sm:pl-[4.75rem]",
                          isSelf ? "border-muted bg-muted/40" : "bg-muted/20",
                        )}
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <p>
                            <span className="text-muted-foreground">Full name: </span>
                            {displayName(u)}
                          </p>
                          <p>
                            <span className="text-muted-foreground">Phone: </span>
                            {u.phone || "—"}
                          </p>
                          <p className="sm:col-span-2">
                            <span className="text-muted-foreground">Delivery address: </span>
                            {u.delivery_address || "—"}
                          </p>
                          {u.role === "USER" ? (
                            <div className="flex items-center gap-1">
                              <span className="text-muted-foreground">Program: </span>
                              <span>{u.program_name ?? "—"}</span>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Edit program"
                                onClick={(e) => openEdit("program", u, e)}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                            </div>
                          ) : null}
                          <div className="flex items-center gap-1">
                            <span className="text-muted-foreground">Role: </span>
                            <span>{u.role}</span>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label="Edit role"
                              onClick={(e) => openEdit("role", u, e)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                          </div>
                          {u.role === "USER" ? (
                            <div className="flex items-center gap-1">
                              <span className="text-muted-foreground">Client: </span>
                              <span>{u.sponsor_client_name ?? "—"}</span>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Edit client"
                                onClick={(e) => openEdit("client", u, e)}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                            </div>
                          ) : null}
                          <p>
                            <span className="text-muted-foreground">Profile: </span>
                            {u.profile_completed ? "Complete" : "Incomplete"}
                          </p>
                        </div>
                        <div className="pt-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={isSelf}
                            onClick={() => setDeleteIds([u.id])}
                          >
                            <Trash2 className="size-3.5" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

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

      <Dialog
        open={Boolean(editUser && editField)}
        onOpenChange={(o) => {
          if (!o) {
            setEditUser(null);
            setEditField(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editField === "program"
                ? "Change program"
                : editField === "role"
                  ? "Change role"
                  : "Change client"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>{editUser?.email}</Label>
            {editField === "program" ? (
              <Select
                items={programItems}
                value={programId}
                onValueChange={(v) => setProgramId(v as string | null)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {programItems.map((item) => (
                    <SelectItem key={String(item.value)} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {editField === "role" ? (
              <Select
                items={roleItems}
                value={role}
                onValueChange={(v) => setRole(v as Role)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roleItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {editField === "client" ? (
              <Select
                items={clientItems}
                value={sponsorClientId}
                onValueChange={(v) => setSponsorClientId(v as string | null)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {clientItems.map((item) => (
                    <SelectItem key={String(item.value)} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditUser(null);
                setEditField(null);
              }}
            >
              Cancel
            </Button>
            <Button disabled={patchUser.isPending} onClick={() => patchUser.mutate()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteIds?.length)}
        title={deleteIds && deleteIds.length > 1 ? "Delete users?" : "Delete user?"}
        description={
          deleteIds && deleteIds.length > 1
            ? `This permanently deletes ${deleteIds.length} accounts.`
            : "This permanently deletes the account."
        }
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onOpenChange={(o) => !o && setDeleteIds(null)}
        onConfirm={() => deleteIds && remove.mutate(deleteIds)}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <RequireAuth>
      <AdminUsers />
    </RequireAuth>
  );
}
