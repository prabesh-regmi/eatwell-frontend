"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, ChevronDown, MailPlus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, apiFetch } from "@/lib/api/client";
import type {
  AdminUser,
  AdminUserSearchResult,
  InvitationCreateResponse,
  Program,
  ProgramDetail,
} from "@/lib/api/types";
import {
  clientInviteSchema,
  type ClientInviteValues,
} from "@/lib/forms/schemas";
import { formatAdminDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

type FilterKey = "all" | "complete" | "incomplete" | "has-users" | "no-users";
type SortKey =
  | "email-asc"
  | "email-desc"
  | "name-asc"
  | "name-desc"
  | "users-desc"
  | "updated-desc";

const FILTER_ITEMS: AdminListSelectItem[] = [
  { label: "All clients", value: "all" },
  { label: "Profile complete", value: "complete" },
  { label: "Profile incomplete", value: "incomplete" },
  { label: "Has sponsored users", value: "has-users" },
  { label: "No sponsored users", value: "no-users" },
];

const SORT_ITEMS: AdminListSelectItem[] = [
  { label: "Email A–Z", value: "email-asc" },
  { label: "Email Z–A", value: "email-desc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Most sponsored", value: "users-desc" },
  { label: "Recently updated", value: "updated-desc" },
];

const CLIENT_INVITE_DEFAULTS: ClientInviteValues = {
  email: "",
  program_id: "",
  sponsor_client_id: null,
};

function displayName(u: AdminUser) {
  return [u.first_name, u.last_name].filter(Boolean).join(" ") || "—";
}

function AdminClients() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("email-asc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [forClient, setForClient] = useState<AdminUser | null>(null);
  const [result, setResult] = useState<InvitationCreateResponse | null>(null);

  const form = useForm<ClientInviteValues>({
    resolver: zodResolver(clientInviteSchema),
    defaultValues: CLIENT_INVITE_DEFAULTS,
  });

  const users = useQuery({
    queryKey: ["admin-users", ""],
    queryFn: () => apiFetch<AdminUserSearchResult>("/admin/users?limit=500"),
  });

  const programs = useQuery({
    queryKey: ["programs"],
    queryFn: () => apiFetch<Program[]>("/programs"),
  });

  const programDetails = useQueries({
    queries: (programs.data ?? []).map((p) => ({
      queryKey: ["program", p.id],
      queryFn: () => apiFetch<ProgramDetail>(`/programs/${p.id}`),
      enabled: Boolean(programs.data?.length),
    })),
  });

  const allUsers = users.data?.items ?? [];
  const clients = allUsers.filter((u) => u.role === "CLIENT");
  const details = programDetails.map((q) => q.data).filter(Boolean) as ProgramDetail[];

  const programItems = [
    { label: "Select program…", value: null as string | null },
    ...(programs.data ?? []).map((p) => ({ label: p.name, value: p.id })),
  ];

  const sponsorItems = [
    { label: "None", value: null as string | null },
    ...clients.map((c) => ({ label: c.email, value: c.id })),
  ];

  function programsForClient(clientId: string) {
    return details.filter((d) => d.clients.some((c) => c.client_user_id === clientId));
  }

  function usersUnderClient(clientId: string) {
    return allUsers.filter((u) => u.sponsor_client_id === clientId);
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = clients.filter((c) => {
      if (term) {
        const hay = `${c.email} ${c.first_name ?? ""} ${c.last_name ?? ""}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      const sponsored = usersUnderClient(c.id).length;
      switch (filter) {
        case "complete":
          return c.profile_completed;
        case "incomplete":
          return !c.profile_completed;
        case "has-users":
          return sponsored > 0;
        case "no-users":
          return sponsored === 0;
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
        case "users-desc":
          return usersUnderClient(b.id).length - usersUnderClient(a.id).length;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- usersUnderClient uses allUsers
  }, [clients, search, filter, sort, allUsers]);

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

  const pageIds = pageItems.map((c) => c.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selected.has(id));

  function toggleOne(id: string) {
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
      if (allPageSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  }

  const invite = useMutation({
    mutationFn: (values: ClientInviteValues) =>
      apiFetch<InvitationCreateResponse>("/invitations", {
        method: "POST",
        body: JSON.stringify({
          email: values.email.trim(),
          kind: "email",
          role_hint: "USER",
          program_id: values.program_id,
          sponsor_client_id: values.sponsor_client_id ?? null,
        }),
      }),
    onSuccess: (res) => {
      setResult(res);
      toast.success("Invite created");
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Invite failed"),
  });

  const remove = useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1
        ? apiFetch(`/admin/users/${ids[0]}`, { method: "DELETE" })
        : apiFetch("/admin/users/bulk-delete", {
            method: "POST",
            body: JSON.stringify({ ids }),
          }),
    onSuccess: async (_data, ids) => {
      toast.success(ids.length === 1 ? "Client deleted" : `${ids.length} clients deleted`);
      setDeleteIds(null);
      setSelected(new Set());
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  function openInvite(client?: AdminUser) {
    const sponsor = client ?? null;
    setForClient(sponsor);
    setResult(null);
    form.reset({
      email: "",
      program_id: "",
      sponsor_client_id: sponsor?.id ?? null,
    });
    setInviteOpen(true);
  }

  function onInviteOpenChange(next: boolean) {
    setInviteOpen(next);
    if (!next) {
      setResult(null);
      form.reset(CLIENT_INVITE_DEFAULTS);
      setForClient(null);
    }
  }

  const selectedCount = selected.size;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description="Organization accounts and participants they sponsor."
        actionLabel="Invite for client"
        onAction={() => openInvite()}
      />

      <AdminListControls
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search clients…"
        searchAriaLabel="Search clients"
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
      ) : clients.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No CLIENT accounts yet. Change a user role on Users, or invite with role CLIENT.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No clients match your search or filters.</p>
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
              {pageItems.map((c) => {
                const open = expandedId === c.id;
                const checked = selected.has(c.id);
                const assignedPrograms = programsForClient(c.id);
                const sponsoredUsers = usersUnderClient(c.id);
                return (
                  <li key={c.id}>
                    <div
                      className={cn(
                        "flex items-start gap-3 px-4 py-4 transition-colors hover:bg-[#e8f6ee] sm:gap-4 sm:px-5",
                        open && "bg-[#e8f6ee]/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-5 size-4 shrink-0 accent-[#0a5429]"
                        checked={checked}
                        onChange={() => toggleOne(c.id)}
                        aria-label={`Select ${c.email}`}
                      />
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-start gap-4 text-left"
                        onClick={() => setExpandedId(open ? null : c.id)}
                      >
                        <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border bg-[#e8f6ee] text-[#0a5429]">
                          <Building2 className="size-6" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <h3 className="truncate text-base font-semibold tracking-tight text-[#202020]">
                            {c.email}
                          </h3>
                          <p className="truncate text-sm text-muted-foreground">
                            {displayName(c)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {sponsoredUsers.length} sponsored · {assignedPrograms.length} program
                            {assignedPrograms.length === 1 ? "" : "s"}
                            {c.updated_at ? ` · Updated ${formatAdminDate(c.updated_at)}` : ""}
                          </p>
                        </div>
                        <ChevronDown
                          className={cn(
                            "mt-1 size-4 shrink-0 text-[#0a5429] transition-transform",
                            open && "rotate-180",
                          )}
                        />
                      </button>
                      <div className="mt-1 flex shrink-0 flex-col gap-2 sm:flex-row">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openInvite(c)}
                        >
                          <MailPlus className="size-3.5" />
                          Invite
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeleteIds([c.id])}
                        >
                          <Trash2 className="size-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>

                    {open ? (
                      <div className="space-y-5 border-t bg-muted/20 px-4 py-4 text-sm sm:pl-[4.75rem]">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <p>
                            <span className="text-muted-foreground">Phone: </span>
                            {c.phone || "—"}
                          </p>
                          <p>
                            <span className="text-muted-foreground">Profile: </span>
                            {c.profile_completed ? "Complete" : "Incomplete"}
                          </p>
                          <p className="sm:col-span-2">
                            <span className="text-muted-foreground">Delivery address: </span>
                            {c.delivery_address || "—"}
                          </p>
                          <p>
                            <span className="text-muted-foreground">Visits: </span>
                            {c.times_visited}
                          </p>
                        </div>

                        <div>
                          <h4 className="mb-2 font-medium text-foreground">Assigned programs</h4>
                          <div className="overflow-hidden rounded-md border bg-white">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Program</TableHead>
                                  <TableHead>Weeks</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {assignedPrograms.map((p) => (
                                  <TableRow key={p.id}>
                                    <TableCell>{p.name}</TableCell>
                                    <TableCell>{p.number_of_weeks}</TableCell>
                                  </TableRow>
                                ))}
                                {assignedPrograms.length === 0 ? (
                                  <TableRow>
                                    <TableCell colSpan={2} className="text-muted-foreground">
                                      No programs assigned.
                                    </TableCell>
                                  </TableRow>
                                ) : null}
                              </TableBody>
                            </Table>
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-2 font-medium text-foreground">
                            Users under this client
                          </h4>
                          <div className="overflow-hidden rounded-md border bg-white">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Email</TableHead>
                                  <TableHead>Name</TableHead>
                                  <TableHead>Program</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {sponsoredUsers.map((u) => (
                                  <TableRow key={u.id}>
                                    <TableCell>{u.email}</TableCell>
                                    <TableCell>{displayName(u)}</TableCell>
                                    <TableCell>{u.program_name ?? "—"}</TableCell>
                                  </TableRow>
                                ))}
                                {sponsoredUsers.length === 0 ? (
                                  <TableRow>
                                    <TableCell colSpan={3} className="text-muted-foreground">
                                      No sponsored users yet.
                                    </TableCell>
                                  </TableRow>
                                ) : null}
                              </TableBody>
                            </Table>
                          </div>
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
            filteredFrom={clients.length}
            page={safePage}
            totalPages={totalPages}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
          />
        </div>
      )}

      <Dialog open={inviteOpen} onOpenChange={onInviteOpenChange}>
        <DialogContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((values) => invite.mutate(values))}
              noValidate
            >
              <DialogHeader>
                <DialogTitle>
                  {forClient ? `Invite participant for ${forClient.email}` : "Create invite"}
                </DialogTitle>
              </DialogHeader>
              <div className="mt-4 space-y-3">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Participant email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="participant@company.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="program_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Program</FormLabel>
                      <Select
                        items={programItems}
                        value={field.value || null}
                        onValueChange={(v) => field.onChange((v as string | null) ?? "")}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {programItems.map((item) => (
                            <SelectItem key={String(item.value)} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sponsor_client_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sponsor client (optional)</FormLabel>
                      <Select
                        items={sponsorItems}
                        value={field.value ?? null}
                        onValueChange={(v) => {
                          const id = v as string | null;
                          field.onChange(id);
                          setForClient(clients.find((x) => x.id === id) ?? null);
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {sponsorItems.map((item) => (
                            <SelectItem key={String(item.value)} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {result ? (
                  <p className="break-all rounded-lg border border-primary/20 bg-accent p-3 text-sm text-primary">
                    {result.invite_url}
                  </p>
                ) : null}
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => onInviteOpenChange(false)}>
                  Close
                </Button>
                <Button type="submit" disabled={invite.isPending}>
                  {invite.isPending ? "Creating…" : "Create invite"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteIds?.length)}
        title={deleteIds && deleteIds.length > 1 ? "Delete clients?" : "Delete client?"}
        description={
          deleteIds && deleteIds.length > 1
            ? `This permanently deletes ${deleteIds.length} client accounts.`
            : "This permanently deletes the client account."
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

export default function AdminClientsPage() {
  return (
    <RequireAuth>
      <AdminClients />
    </RequireAuth>
  );
}
