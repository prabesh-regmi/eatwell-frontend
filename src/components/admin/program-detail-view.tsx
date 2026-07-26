"use client";

import { useRouter } from "nextjs-toploader/app";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { BackLink } from "@/components/shared/back-link";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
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
  Program,
  ProgramDetail,
  ProgramRecipe,
  Recipe,
} from "@/lib/api/types";
import {
  programCreateSchema,
  type ProgramCreateValues,
} from "@/lib/forms/schemas";
import { useRouteId } from "@/lib/hooks/use-route-id";
import { cn } from "@/lib/utils";

function toDateInputValue(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function formatStartDate(iso: string | null | undefined) {
  if (!iso) return "Not set";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "Not set";
  }
}

function weekOptions(numberOfWeeks: number) {
  return Array.from({ length: numberOfWeeks }, (_, i) => i + 1);
}

const FLIP_DURATION_MS = 700;

/** Smooth list-item reorder via FLIP + Web Animations API.
 * Prefer animating non-table elements — CSS transforms on <tr> are unreliable. */
function useFlipReorder(orderedIds: string[], durationMs = FLIP_DURATION_MS) {
  const refs = useRef(new Map<string, HTMLElement>());
  const prevTops = useRef(new Map<string, number>());
  const isFirst = useRef(true);
  const runId = useRef(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const orderKey = orderedIds.join("|");

  useLayoutEffect(() => {
    const id = ++runId.current;
    const entries: Array<[string, HTMLElement]> = [];
    for (const oid of orderedIds) {
      const el = refs.current.get(oid);
      if (el) entries.push([oid, el]);
    }

    // Cancel in-flight moves so measurements are layout (untransformed) positions.
    for (const [, el] of entries) {
      for (const anim of el.getAnimations()) anim.cancel();
    }

    const nextTops = new Map<string, number>();
    for (const [oid, el] of entries) {
      nextTops.set(oid, el.getBoundingClientRect().top);
    }

    if (isFirst.current) {
      isFirst.current = false;
      prevTops.current = nextTops;
      setIsAnimating(false);
      return;
    }

    const moving: Array<{ el: HTMLElement; dy: number }> = [];
    for (const [oid, el] of entries) {
      const prev = prevTops.current.get(oid);
      const next = nextTops.get(oid);
      if (prev == null || next == null) continue;
      const dy = prev - next;
      if (Math.abs(dy) < 0.5) continue;
      moving.push({ el, dy });
    }

    // Clip overflow while FLIP runs — transforms temporarily stick past the
    // shrunk layout height and would otherwise flash a scrollbar.
    let remaining = moving.length;
    setIsAnimating(remaining > 0);

    for (const { el, dy } of moving) {
      el.style.zIndex = "2";
      const animation = el.animate(
        [
          { transform: `translate3d(0, ${dy}px, 0)` },
          { transform: "translate3d(0, 0, 0)" },
        ],
        {
          duration: durationMs,
          // Slow start, then accelerate into place.
          easing: "cubic-bezier(0.55, 0.06, 0.68, 0.19)",
          fill: "none",
        },
      );
      const settle = () => {
        if (runId.current !== id) return;
        if (el.style.zIndex === "2") el.style.zIndex = "";
        remaining -= 1;
        if (remaining <= 0) setIsAnimating(false);
      };
      void animation.finished.then(settle).catch(settle);
    }

    prevTops.current = nextTops;
  }, [orderKey, durationMs]);

  const setFlipRef = (id: string) => (node: HTMLElement | null) => {
    if (node) refs.current.set(id, node);
    else refs.current.delete(id);
  };

  return { setFlipRef, isAnimating };
}

function EditProgramDialog({
  program,
  open,
  onOpenChange,
  onSaved,
}: {
  program: Program;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}) {
  const form = useForm<ProgramCreateValues>({
    resolver: zodResolver(programCreateSchema),
    defaultValues: {
      name: program.name,
      weeks: String(program.number_of_weeks),
      start_at: toDateInputValue(program.start_at),
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: program.name,
      weeks: String(program.number_of_weeks),
      start_at: toDateInputValue(program.start_at),
    });
  }, [open, program, form]);

  const save = useMutation({
    mutationFn: (values: ProgramCreateValues) =>
      apiFetch(`/programs/${program.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: values.name.trim(),
          number_of_weeks: Number(values.weeks) || 8,
          start_at: values.start_at ? new Date(values.start_at).toISOString() : null,
        }),
      }),
    onSuccess: async () => {
      toast.success("Program updated");
      onOpenChange(false);
      await onSaved();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Update failed"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Program</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => save.mutate(values))}
            noValidate
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Program Name</FormLabel>
                  <FormControl>
                    <Input
                      className="h-10"
                      placeholder="e.g. Spring Cooking Series"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="weeks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Number of Weeks</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={104}
                      className="h-10"
                      placeholder="8"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="start_at"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Date</FormLabel>
                  <FormControl>
                    <DatePicker
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      placeholder="Pick start date"
                      className="h-10"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function AddRecipesDialog({
  open,
  onOpenChange,
  catalog,
  onAssign,
  pending,
  programTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: Recipe[];
  onAssign: (ids: string[]) => void;
  pending: boolean;
  programTitle: string;
}) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Controlled close (e.g. after successful add) does not always fire onOpenChange.
  useEffect(() => {
    if (!open) {
      setSelected(new Set());
      setQ("");
    }
  }, [open]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return catalog;
    return catalog.filter((r) => r.name.toLowerCase().includes(term));
  }, [catalog, q]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(filtered.map((r) => r.id)));
  }

  function submit() {
    const ids = Array.from(selected);
    if (!ids.length) {
      toast.error("Select at least one recipe");
      return;
    }
    onAssign(ids);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setSelected(new Set());
          setQ("");
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Recipes {programTitle}</DialogTitle>
        </DialogHeader>
        <div className="min-w-0 space-y-3">
          <Input
            placeholder="Search recipes…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-10 focus-visible:ring-1 focus-visible:ring-inset"
          />
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={toggleAll}
            >
              {selected.size === filtered.length && filtered.length > 0
                ? "Clear all"
                : "Select all"}
            </button>
            <span className="text-muted-foreground">{selected.size} selected</span>
          </div>
          <ul className="scrollbar-thin max-h-[42vh] space-y-1 overflow-y-auto rounded-md border p-2">
            {filtered.map((r) => {
              const checked = selected.has(r.id);
              return (
                <li key={r.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted/60",
                      checked && "bg-[#e8f6ee]",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-[#0a5429]"
                      checked={checked}
                      onChange={() => toggle(r.id)}
                    />
                    <span className="truncate font-medium">{r.name}</span>
                  </label>
                </li>
              );
            })}
            {filtered.length === 0 ? (
              <li className="px-2 py-6 text-center text-sm text-muted-foreground">
                No recipes match.
              </li>
            ) : null}
          </ul>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={pending || selected.size === 0} onClick={submit}>
            {pending ? "Adding…" : `Add ${selected.size || ""}`.trim()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function clientDisplayName(c: AdminUser) {
  const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
  return name || c.email;
}

function AddClientsDialog({
  open,
  onOpenChange,
  clients,
  onAssign,
  pending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: AdminUser[];
  onAssign: (ids: string[]) => void;
  pending: boolean;
}) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) {
      setSelected(new Set());
      setQ("");
    }
  }, [open]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter((c) => {
      const hay = `${c.email} ${c.first_name ?? ""} ${c.last_name ?? ""}`.toLowerCase();
      return hay.includes(term);
    });
  }, [clients, q]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(filtered.map((c) => c.id)));
  }

  function submit() {
    const ids = Array.from(selected);
    if (!ids.length) {
      toast.error("Select at least one client");
      return;
    }
    onAssign(ids);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setSelected(new Set());
          setQ("");
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign Clients</DialogTitle>
        </DialogHeader>
        <div className="min-w-0 space-y-3">
          <Input
            placeholder="Search clients…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-10 focus-visible:ring-1 focus-visible:ring-inset"
          />
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={toggleAll}
            >
              {selected.size === filtered.length && filtered.length > 0
                ? "Clear all"
                : "Select all"}
            </button>
            <span className="text-muted-foreground">{selected.size} selected</span>
          </div>
          <ul className="scrollbar-thin max-h-[42vh] space-y-1 overflow-y-auto rounded-md border p-2">
            {filtered.map((c) => {
              const checked = selected.has(c.id);
              return (
                <li key={c.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted/60",
                      checked && "bg-[#e8f6ee]",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-[#0a5429]"
                      checked={checked}
                      onChange={() => toggle(c.id)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{clientDisplayName(c)}</span>
                      {c.first_name || c.last_name ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {c.email}
                        </span>
                      ) : null}
                    </span>
                  </label>
                </li>
              );
            })}
            {filtered.length === 0 ? (
              <li className="px-2 py-6 text-center text-sm text-muted-foreground">
                {clients.length === 0
                  ? "No unassigned clients available."
                  : "No clients match."}
              </li>
            ) : null}
          </ul>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={pending || selected.size === 0} onClick={submit}>
            {pending ? "Assigning…" : `Assign ${selected.size || ""}`.trim()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ProgramDetailView() {
  const id = useRouteId();
  const router = useRouter();
  const qc = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addClientsOpen, setAddClientsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<Set<string>>(new Set());
  const [animatingRowId, setAnimatingRowId] = useState<string | null>(null);

  const program = useQuery({
    queryKey: ["program", id],
    queryFn: () => apiFetch<ProgramDetail>(`/programs/${id}`),
    enabled: Boolean(id),
  });

  const catalog = useQuery({
    queryKey: ["recipes", "catalog"],
    queryFn: () => apiFetch<Recipe[]>("/recipes?scope=catalog"),
  });

  const users = useQuery({
    queryKey: ["admin-users", "clients"],
    queryFn: () => apiFetch<AdminUserSearchResult>("/admin/users?q=&limit=200"),
  });

  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["program", id] });
    await qc.invalidateQueries({ queryKey: ["programs"] });
  };

  const deleteProgram = useMutation({
    mutationFn: () => apiFetch(`/programs/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success("Program deleted");
      setDeleteOpen(false);
      await qc.invalidateQueries({ queryKey: ["programs"] });
      router.push("/admin/programs");
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  const assignRecipes = useMutation({
    mutationFn: (recipeIds: string[]) =>
      apiFetch<ProgramRecipe[]>(`/programs/${id}/recipes`, {
        method: "POST",
        body: JSON.stringify({ recipe_ids: recipeIds, week: 0 }),
      }),
    onSuccess: async (rows) => {
      toast.success(`Added ${rows.length} recipe(s)`);
      setAddOpen(false);
      await refresh();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Assign failed"),
  });

  const updateWeek = useMutation({
    mutationFn: ({ assignmentId, week }: { assignmentId: string; week: number }) =>
      apiFetch<ProgramRecipe>(`/programs/${id}/recipes/assignments/${assignmentId}`, {
        method: "PATCH",
        body: JSON.stringify({ week }),
      }),
    onMutate: async ({ assignmentId, week }) => {
      await qc.cancelQueries({ queryKey: ["program", id] });
      const previous = qc.getQueryData<ProgramDetail>(["program", id]);
      if (previous) {
        qc.setQueryData<ProgramDetail>(["program", id], {
          ...previous,
          recipes: previous.recipes.map((r) =>
            r.id === assignmentId ? { ...r, week } : r,
          ),
        });
      }
      setAnimatingRowId(assignmentId);
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(["program", id], ctx.previous);
      toast.error(err instanceof ApiError ? err.message : "Week update failed");
    },
    onSettled: async () => {
      await refresh();
      window.setTimeout(() => setAnimatingRowId(null), FLIP_DURATION_MS + 50);
    },
  });

  const removeRecipe = useMutation({
    mutationFn: (assignmentId: string) =>
      apiFetch(`/programs/${id}/recipes/assignments/${assignmentId}`, { method: "DELETE" }),
    onSuccess: async (_data, assignmentId) => {
      toast.success("Recipe removed");
      setSelectedRecipeIds((prev) => {
        if (!prev.has(assignmentId)) return prev;
        const next = new Set(prev);
        next.delete(assignmentId);
        return next;
      });
      await refresh();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Remove failed"),
  });

  const removeRecipesBulk = useMutation({
    mutationFn: async (assignmentIds: string[]) => {
      for (const assignmentId of assignmentIds) {
        await apiFetch(`/programs/${id}/recipes/assignments/${assignmentId}`, {
          method: "DELETE",
        });
      }
      return assignmentIds.length;
    },
    onSuccess: async (count) => {
      toast.success(`Removed ${count} recipe${count === 1 ? "" : "s"}`);
      setSelectedRecipeIds(new Set());
      setBulkDeleteOpen(false);
      await refresh();
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Bulk remove failed"),
  });

  const assignClients = useMutation({
    mutationFn: async (clientIds: string[]) => {
      for (const client_user_id of clientIds) {
        await apiFetch(`/programs/${id}/clients`, {
          method: "POST",
          body: JSON.stringify({ client_user_id }),
        });
      }
      return clientIds.length;
    },
    onSuccess: async (count) => {
      toast.success(`Assigned ${count} client(s)`);
      setAddClientsOpen(false);
      await refresh();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Assign failed"),
  });

  const removeClient = useMutation({
    mutationFn: (cid: string) =>
      apiFetch(`/programs/${id}/clients/${cid}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success("Client removed");
      await refresh();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Remove failed"),
  });

  const recipeNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of catalog.data ?? []) map.set(r.id, r.name);
    return map;
  }, [catalog.data]);

  const sortedRecipes = useMemo(() => {
    const recipes = program.data?.recipes ?? [];
    return [...recipes].sort((a, b) => {
      const aw = a.week === 0 ? 999 : a.week;
      const bw = b.week === 0 ? 999 : b.week;
      if (aw !== bw) return aw - bw;
      const an = recipeNameById.get(a.recipe_id) ?? a.recipe_id;
      const bn = recipeNameById.get(b.recipe_id) ?? b.recipe_id;
      return an.localeCompare(bn);
    });
  }, [program.data?.recipes, recipeNameById]);

  const sortedIds = useMemo(() => sortedRecipes.map((r) => r.id), [sortedRecipes]);
  const { setFlipRef, isAnimating: isFlipAnimating } = useFlipReorder(sortedIds);

  // Drop selections that no longer exist after removes / refreshes.
  useEffect(() => {
    const valid = new Set(sortedIds);
    setSelectedRecipeIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const sid of prev) {
        if (valid.has(sid)) next.add(sid);
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [sortedIds]);

  const allRecipesSelected =
    sortedIds.length > 0 && sortedIds.every((rid) => selectedRecipeIds.has(rid));
  const someRecipesSelected = selectedRecipeIds.size > 0;

  function toggleRecipeSelected(assignmentId: string) {
    setSelectedRecipeIds((prev) => {
      const next = new Set(prev);
      if (next.has(assignmentId)) next.delete(assignmentId);
      else next.add(assignmentId);
      return next;
    });
  }

  function toggleSelectAllRecipes() {
    if (allRecipesSelected) setSelectedRecipeIds(new Set());
    else setSelectedRecipeIds(new Set(sortedIds));
  }

  if (!id) return <p className="text-sm text-muted-foreground">Missing program id.</p>;
  if (program.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!program.data) return <p className="text-sm text-destructive">Program not found.</p>;

  const p = program.data;
  const weeks = weekOptions(p.number_of_weeks);
  const recipeName = (rid: string) => recipeNameById.get(rid) ?? rid.slice(0, 8);
  const clients = (users.data?.items ?? []).filter((u) => u.role === "CLIENT");
  const assignedClientIds = new Set(p.clients.map((c) => c.client_user_id));
  const availableClients = clients.filter((c) => !assignedClientIds.has(c.id));
  const clientLabel = (cid: string) => {
    const c = clients.find((u) => u.id === cid);
    if (!c) return cid.slice(0, 8);
    return clientDisplayName(c);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden sm:gap-5">
      <div className="shrink-0 space-y-3">
        <BackLink href="/admin/programs" label="Back to programs" />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-[#202020]">
                Program: {p.name}
              </h2>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 text-[#0a5429]"
                aria-label="Edit program"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="size-4" />
              </Button>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Start Date: {formatStartDate(p.start_at)}
              <span className="mx-2 text-[#d0d5d2]">·</span>
              Number of Weeks: {p.number_of_weeks}
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="shrink-0"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" />
            Delete program
          </Button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0 grid items-start gap-6 overflow-hidden lg:grid-cols-2">
          {/* Recipes column */}
          <section className="flex max-h-full w-full flex-col self-start overflow-hidden rounded-md border bg-white">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h3 className="text-base font-semibold">Recipes List</h3>
            <div className="flex flex-wrap items-center gap-2">
              {someRecipesSelected ? (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => setBulkDeleteOpen(true)}
                >
                  <Trash2 className="size-4" />
                  Delete selected ({selectedRecipeIds.size})
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAddOpen(true)}
              >
                Add recipe
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          <div
            className={cn(
              "min-h-0 flex-1 overscroll-contain scrollbar-thin",
              isFlipAnimating ? "overflow-hidden" : "overflow-auto",
            )}
          >
            <div
              className="sticky top-0 z-10 grid grid-cols-[auto_minmax(0,1fr)_140px_5.5rem] items-center gap-2 bg-black px-4 py-2.5 text-sm font-medium text-white sm:px-5"
              role="row"
            >
              <div className="flex items-center">
                <input
                  type="checkbox"
                  className="size-4 accent-white"
                  checked={allRecipesSelected}
                  disabled={sortedRecipes.length === 0}
                  aria-label="Select all recipes"
                  onChange={toggleSelectAllRecipes}
                />
              </div>
              <div>Recipe</div>
              <div>Schedule</div>
              <div className="text-right">Actions</div>
            </div>
            <ul className="m-0 list-none p-0">
              {sortedRecipes.map((pr) => {
                const weekItems = [
                  { label: "Not Assigned", value: "0" },
                  ...weeks.map((w) => ({ label: `Week ${w}`, value: String(w) })),
                ];
                const checked = selectedRecipeIds.has(pr.id);
                return (
                  <li
                    key={pr.id}
                    ref={setFlipRef(pr.id)}
                    className={cn(
                      "grid grid-cols-[auto_minmax(0,1fr)_140px_5.5rem] items-center gap-2 border-b px-4 py-2.5 will-change-transform sm:px-5",
                      animatingRowId === pr.id && "bg-[#e8f6ee]",
                      checked && "bg-[#e8f6ee]/50",
                    )}
                  >
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        className="size-4 accent-[#0a5429]"
                        checked={checked}
                        aria-label={`Select ${recipeName(pr.recipe_id)}`}
                        onChange={() => toggleRecipeSelected(pr.id)}
                      />
                    </div>
                    <div className="text-sm font-medium">{recipeName(pr.recipe_id)}</div>
                    <div>
                      <Select
                        items={weekItems}
                        value={String(pr.week)}
                        onValueChange={(v) => {
                          const week = Number(v);
                          if (week === pr.week) return;
                          updateWeek.mutate({ assignmentId: pr.id, week });
                        }}
                      >
                        <SelectTrigger className="h-9 w-[140px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {weekItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="text-right">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => removeRecipe.mutate(pr.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                );
              })}
              {sortedRecipes.length === 0 ? (
                <li className="px-4 py-3 text-sm text-muted-foreground sm:px-5">
                  No recipes yet. Use Add recipe to get started.
                </li>
              ) : null}
            </ul>
          </div>
        </section>

        {/* Clients column */}
        <section className="flex max-h-full w-full flex-col self-start overflow-hidden rounded-md border bg-white">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h3 className="text-base font-semibold">Assign Clients</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddClientsOpen(true)}
            >
              Assign client
              <Plus className="size-4" />
            </Button>
          </div>

          <Table containerClassName="min-h-0 flex-1 overscroll-contain px-4 pb-3 scrollbar-thin sm:px-5">
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.clients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{clientLabel(c.client_user_id)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => removeClient.mutate(c.client_user_id)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {p.clients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-muted-foreground">
                      No clients assigned. Use Assign client to get started.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
        </section>
        </div>
      </div>

      <EditProgramDialog
        key={`${p.id}-${p.name}-${p.number_of_weeks}-${p.start_at}`}
        program={p}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={refresh}
      />

      <AddRecipesDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        catalog={catalog.data ?? []}
        pending={assignRecipes.isPending}
        programTitle={p.name}
        onAssign={(ids) => assignRecipes.mutate(ids)}
      />

      <AddClientsDialog
        open={addClientsOpen}
        onOpenChange={setAddClientsOpen}
        clients={availableClients}
        pending={assignClients.isPending}
        onAssign={(ids) => assignClients.mutate(ids)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete program?"
        description={`This permanently deletes “${p.name}” and its recipe and client assignments. This cannot be undone.`}
        confirmLabel="Delete program"
        destructive
        loading={deleteProgram.isPending}
        onConfirm={() => deleteProgram.mutate()}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title="Remove selected recipes?"
        description={`Remove ${selectedRecipeIds.size} recipe assignment${selectedRecipeIds.size === 1 ? "" : "s"} from this program.`}
        confirmLabel="Remove selected"
        destructive
        loading={removeRecipesBulk.isPending}
        onConfirm={() => removeRecipesBulk.mutate(Array.from(selectedRecipeIds))}
      />
    </div>
  );
}
