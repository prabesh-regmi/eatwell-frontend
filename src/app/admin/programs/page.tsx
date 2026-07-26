"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CookingPot,
  Users,
  Clock3,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { RequireAuth } from "@/components/require-auth";
import { PageHeader } from "@/components/shared/page-header";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Program } from "@/lib/api/types";
import {
  programCreateSchema,
  type ProgramCreateValues,
} from "@/lib/forms/schemas";
import { programHref } from "@/lib/routes";

type FilterKey =
  | "all"
  | "has-start"
  | "no-start"
  | "has-recipes"
  | "no-recipes"
  | "has-clients"
  | "no-clients";

type SortKey =
  | "name-asc"
  | "name-desc"
  | "created-desc"
  | "created-asc"
  | "start-asc"
  | "start-desc"
  | "weeks-desc"
  | "weeks-asc"
  | "recipes-desc"
  | "clients-desc";

const FILTER_ITEMS: { label: string; value: FilterKey }[] = [
  { label: "All programs", value: "all" },
  { label: "Has start date", value: "has-start" },
  { label: "No start date", value: "no-start" },
  { label: "Has recipes", value: "has-recipes" },
  { label: "No recipes", value: "no-recipes" },
  { label: "Has clients", value: "has-clients" },
  { label: "No clients", value: "no-clients" },
];

const SORT_ITEMS: { label: string; value: SortKey }[] = [
  { label: "Newest first", value: "created-desc" },
  { label: "Oldest first", value: "created-asc" },
  { label: "Name A–Z", value: "name-asc" },
  { label: "Name Z–A", value: "name-desc" },
  { label: "Start date (soonest)", value: "start-asc" },
  { label: "Start date (latest)", value: "start-desc" },
  { label: "Weeks (high–low)", value: "weeks-desc" },
  { label: "Weeks (low–high)", value: "weeks-asc" },
  { label: "Most recipes", value: "recipes-desc" },
  { label: "Most clients", value: "clients-desc" },
];

const PAGE_SIZE_ITEMS = [
  { label: "5 / page", value: "5" },
  { label: "10 / page", value: "10" },
  { label: "20 / page", value: "20" },
];

function formatDate(iso: string | null | undefined) {
  if (!iso) return "Not set";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not set";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function matchesFilter(p: Program, filter: FilterKey) {
  const recipeCount = p.recipe_count ?? 0;
  const clientCount = p.client_count ?? 0;
  switch (filter) {
    case "has-start":
      return Boolean(p.start_at);
    case "no-start":
      return !p.start_at;
    case "has-recipes":
      return recipeCount > 0;
    case "no-recipes":
      return recipeCount === 0;
    case "has-clients":
      return clientCount > 0;
    case "no-clients":
      return clientCount === 0;
    default:
      return true;
  }
}

function comparePrograms(a: Program, b: Program, sort: SortKey) {
  const recipeA = a.recipe_count ?? 0;
  const recipeB = b.recipe_count ?? 0;
  const clientA = a.client_count ?? 0;
  const clientB = b.client_count ?? 0;
  const startA = a.start_at ? new Date(a.start_at).getTime() : Number.POSITIVE_INFINITY;
  const startB = b.start_at ? new Date(b.start_at).getTime() : Number.POSITIVE_INFINITY;
  const createdA = new Date(a.created_at).getTime();
  const createdB = new Date(b.created_at).getTime();

  switch (sort) {
    case "name-asc":
      return a.name.localeCompare(b.name);
    case "name-desc":
      return b.name.localeCompare(a.name);
    case "created-asc":
      return createdA - createdB;
    case "created-desc":
      return createdB - createdA;
    case "start-asc":
      return startA - startB;
    case "start-desc":
      return startB - startA;
    case "weeks-asc":
      return a.number_of_weeks - b.number_of_weeks;
    case "weeks-desc":
      return b.number_of_weeks - a.number_of_weeks;
    case "recipes-desc":
      return recipeB - recipeA;
    case "clients-desc":
      return clientB - clientA;
    default:
      return 0;
  }
}

const PROGRAM_CREATE_DEFAULTS: ProgramCreateValues = {
  name: "",
  weeks: "8",
  start_at: "",
};

function ProgramsAdmin() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("created-desc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const form = useForm<ProgramCreateValues>({
    resolver: zodResolver(programCreateSchema),
    defaultValues: PROGRAM_CREATE_DEFAULTS,
  });

  const programs = useQuery({
    queryKey: ["programs"],
    queryFn: () => apiFetch<Program[]>("/programs"),
  });

  const create = useMutation({
    mutationFn: (values: ProgramCreateValues) =>
      apiFetch<Program>("/programs", {
        method: "POST",
        body: JSON.stringify({
          name: values.name.trim(),
          number_of_weeks: Number(values.weeks) || 8,
          start_at: values.start_at ? new Date(values.start_at).toISOString() : null,
        }),
      }),
    onSuccess: async () => {
      toast.success("Program created");
      setOpen(false);
      form.reset(PROGRAM_CREATE_DEFAULTS);
      await qc.invalidateQueries({ queryKey: ["programs"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Create failed"),
  });

  function resetDialog(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset(PROGRAM_CREATE_DEFAULTS);
    }
  }

  const items = programs.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items
      .filter((p) => matchesFilter(p, filter))
      .filter((p) => !term || p.name.toLowerCase().includes(term))
      .sort((a, b) => comparePrograms(a, b, sort));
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
        title="Programs"
        description="Create and configure programs."
        actionLabel="New program"
        onAction={() => setOpen(true)}
      />

      <div className="flex flex-col gap-3 rounded-md border bg-white p-3 sm:flex-row sm:flex-wrap sm:items-center sm:p-4">
        <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs…"
            className="h-10 pl-9"
            aria-label="Search programs"
          />
        </div>
        <Select
          items={FILTER_ITEMS}
          value={filter}
          onValueChange={(v) => setFilter((v as FilterKey) ?? "all")}
        >
          <SelectTrigger className="h-10 w-full sm:w-[180px]">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            {FILTER_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={SORT_ITEMS}
          value={sort}
          onValueChange={(v) => setSort((v as SortKey) ?? "created-desc")}
        >
          <SelectTrigger className="h-10 w-full sm:w-[200px]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            {SORT_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={PAGE_SIZE_ITEMS}
          value={String(pageSize)}
          onValueChange={(v) => setPageSize(Number(v) || 10)}
        >
          <SelectTrigger className="h-10 w-full sm:w-[130px]">
            <SelectValue placeholder="Page size" />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {programs.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-md" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No programs yet.</p>
          <Button className="mt-4" onClick={() => setOpen(true)}>
            Create your first program
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed bg-white px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No programs match your search or filters.</p>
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
            {pageItems.map((p) => {
              const recipeCount = p.recipe_count ?? 0;
              const clientCount = p.client_count ?? 0;
              return (
                <li key={p.id}>
                  <Link
                    href={programHref(p.id)}
                    className="group flex items-start justify-between gap-4 px-4 py-4 transition-colors hover:bg-[#e8f6ee] sm:px-5"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="truncate text-base font-semibold tracking-tight text-[#202020] transition-colors group-hover:text-[#0a5429]">
                        {p.name}
                      </h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                          Start {formatDate(p.start_at)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                          {`${p.number_of_weeks} week${p.number_of_weeks === 1 ? "" : "s"}`}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CookingPot className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                          {`${recipeCount} recipe${recipeCount === 1 ? "" : "s"}`}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="size-3.5 shrink-0 text-[#0a5429]" aria-hidden />
                          {`${clientCount} client${clientCount === 1 ? "" : "s"}`}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Created {formatDate(p.created_at)}
                      </p>
                    </div>
                    <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#0a5429]">
                      Manage
                      <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {rangeStart}–{rangeEnd} of {filtered.length}
              {filtered.length !== items.length ? ` (filtered from ${items.length})` : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <span className="min-w-[5.5rem] text-center text-sm text-muted-foreground">
                Page {safePage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={resetDialog}>
        <DialogContent className="sm:max-w-md">
          <Form {...form}>
            <form onSubmit={form.handleSubmit((values) => create.mutate(values))} noValidate>
              <DialogHeader>
                <DialogTitle>Create program</DialogTitle>
              </DialogHeader>
              <div className="mt-4 space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Program name</FormLabel>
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
                  name="start_at"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start date</FormLabel>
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
                <FormField
                  control={form.control}
                  name="weeks"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Number of weeks</FormLabel>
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
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => resetDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={create.isPending}>
                  {create.isPending ? "Creating…" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminProgramsPage() {
  return (
    <RequireAuth>
      <ProgramsAdmin />
    </RequireAuth>
  );
}
