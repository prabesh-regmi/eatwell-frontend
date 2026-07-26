"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  CookingPot,
  Heart,
  Lock,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { FormEvent, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRouter } from "nextjs-toploader/app";

import { AdminAuditMetadata, AdminMetaItem } from "@/components/admin/admin-audit-metadata";
import { AdminEditableField } from "@/components/admin/admin-editable-field";
import { RecipeAssetGallery } from "@/components/admin/recipe-asset-gallery";
import { BackLink } from "@/components/shared/back-link";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Recipe, Skill, Tip } from "@/lib/api/types";
import { formatAdminDateTime } from "@/lib/format-date";
import {
  recipeUploadSchema,
  type RecipeUploadValues,
} from "@/lib/forms/schemas";
import { useRouteId } from "@/lib/hooks/use-route-id";
import { cn } from "@/lib/utils";

type FieldKey =
  | "name"
  | "description"
  | "ingredients"
  | "allergens"
  | "recipe_fact"
  | "vimeo_id"
  | "survey_url"
  | "skill_id"
  | "tip_id"
  | "is_protected";

const LONG_TEXT_CHARS = 180;

const FIELD_LABELS: Record<FieldKey, string> = {
  name: "Name",
  description: "Description",
  ingredients: "Ingredients",
  allergens: "Allergens",
  recipe_fact: "Recipe fact",
  vimeo_id: "Vimeo ID",
  survey_url: "Survey URL",
  skill_id: "Linked skill",
  tip_id: "Linked tip",
  is_protected: "Protected",
};

function ExpandableText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > LONG_TEXT_CHARS;
  const shown = !isLong || expanded ? text : `${text.slice(0, LONG_TEXT_CHARS).trimEnd()}…`;

  return (
    <div className="space-y-1.5">
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#202020]">{shown}</p>
      {isLong ? (
        <button
          type="button"
          className="inline-flex items-center gap-1 text-sm font-medium text-[#0a5429] hover:underline"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? (
            <>
              View less <ChevronUp className="size-3.5" />
            </>
          ) : (
            <>
              View more <ChevronDown className="size-3.5" />
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground">—</p>;
}

type FormState = {
  name: string;
  description: string;
  ingredients: string;
  allergens: string;
  recipe_fact: string;
  vimeo_id: string;
  survey_url: string;
  skill_id: string | null;
  tip_id: string | null;
  is_protected: boolean;
};

function formFromRecipe(r: Recipe): FormState {
  return {
    name: r.name,
    description: r.description ?? "",
    ingredients: r.ingredients ?? "",
    allergens: r.allergens ?? "",
    recipe_fact: r.recipe_fact ?? "",
    vimeo_id: r.vimeo_id ?? "",
    survey_url: r.survey_url ?? "",
    skill_id: r.skill_id,
    tip_id: r.tip_id,
    is_protected: r.is_protected,
  };
}

const FULL_EDIT_DEFAULTS: RecipeUploadValues = {
  name: "",
  description: "",
  ingredients: "",
  allergens: "",
  recipe_fact: "",
  vimeo_id: "",
  survey_url: "",
  skill_id: null,
  tip_id: null,
  is_protected: false,
};

export function RecipeAdminDetailView() {
  const id = useRouteId();
  const router = useRouter();
  const qc = useQueryClient();

  const [fieldEdit, setFieldEdit] = useState<FieldKey | null>(null);
  const [fullEditOpen, setFullEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);

  const fullForm = useForm<RecipeUploadValues>({
    resolver: zodResolver(recipeUploadSchema),
    defaultValues: FULL_EDIT_DEFAULTS,
  });

  const recipe = useQuery({
    queryKey: ["recipe", id],
    queryFn: () => apiFetch<Recipe>(`/recipes/${id}`),
    enabled: Boolean(id),
  });

  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => apiFetch<Skill[]>("/skills"),
  });

  const tips = useQuery({
    queryKey: ["tips"],
    queryFn: () => apiFetch<Tip[]>("/tips"),
  });

  const skillItems = [
    { label: "None", value: null as string | null },
    ...(skills.data ?? []).map((s) => ({ label: s.name, value: s.id })),
  ];
  const tipItems = [
    { label: "None", value: null as string | null },
    ...(tips.data ?? []).map((t) => ({ label: t.name, value: t.id })),
  ];

  function openFieldEdit(key: FieldKey) {
    if (!recipe.data) return;
    setForm(formFromRecipe(recipe.data));
    setFieldEdit(key);
  }

  function openFullEdit() {
    if (!recipe.data) return;
    fullForm.reset(formFromRecipe(recipe.data));
    setFullEditOpen(true);
  }

  function closeFieldEdit() {
    setFieldEdit(null);
    setForm(null);
  }

  function closeFullEdit() {
    setFullEditOpen(false);
    fullForm.reset(FULL_EDIT_DEFAULTS);
  }

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<Recipe>(`/recipes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: async (updated) => {
      toast.success("Saved");
      setFieldEdit(null);
      setFullEditOpen(false);
      setForm(null);
      fullForm.reset(FULL_EDIT_DEFAULTS);
      await qc.setQueryData(["recipe", id], updated);
      await qc.invalidateQueries({ queryKey: ["recipes"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Update failed"),
  });

  const softDelete = useMutation({
    mutationFn: () => apiFetch(`/recipes/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success("Moved to trash");
      setDeleteOpen(false);
      await qc.invalidateQueries({ queryKey: ["recipes"] });
      router.push("/admin/recipes");
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  function patchFromField(key: FieldKey) {
    if (!form) return;
    if (key === "name") {
      if (!form.name.trim()) {
        toast.error("Name is required");
        return;
      }
      save.mutate({ name: form.name.trim() });
      return;
    }
    if (key === "is_protected") {
      save.mutate({ is_protected: form.is_protected });
      return;
    }
    if (key === "skill_id") {
      save.mutate({ skill_id: form.skill_id });
      return;
    }
    if (key === "tip_id") {
      save.mutate({ tip_id: form.tip_id });
      return;
    }
    const raw = form[key].trim();
    save.mutate({ [key]: raw || null });
  }

  function onFullSave(values: RecipeUploadValues) {
    save.mutate({
      name: values.name.trim(),
      description: values.description?.trim() || null,
      ingredients: values.ingredients?.trim() || null,
      allergens: values.allergens?.trim() || null,
      recipe_fact: values.recipe_fact?.trim() || null,
      vimeo_id: values.vimeo_id?.trim() || null,
      survey_url: values.survey_url?.trim() || null,
      skill_id: values.skill_id ?? null,
      tip_id: values.tip_id ?? null,
      is_protected: values.is_protected,
    });
  }

  function onAssetsChanged(updated: Recipe) {
    void qc.setQueryData(["recipe", id], updated);
    void qc.invalidateQueries({ queryKey: ["recipes"] });
  }

  if (!id) {
    return <p className="text-sm text-muted-foreground">Missing recipe id.</p>;
  }

  if (recipe.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-16 w-2/3" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-40 w-full rounded-md" />
          <Skeleton className="h-64 w-full rounded-md" />
        </div>
      </div>
    );
  }

  if (recipe.isError || !recipe.data) {
    return <p className="text-sm text-destructive">Recipe not found.</p>;
  }

  const r = recipe.data;
  const skillName = skills.data?.find((s) => s.id === r.skill_id)?.name;
  const tipName = tips.data?.find((t) => t.id === r.tip_id)?.name;

  function fieldDisplay(key: FieldKey) {
    switch (key) {
      case "name":
        return <p className="text-sm font-medium text-[#202020]">{r.name}</p>;
      case "description":
        return r.description ? <ExpandableText text={r.description} /> : <Empty />;
      case "ingredients":
        return r.ingredients ? <ExpandableText text={r.ingredients} /> : <Empty />;
      case "allergens":
        return r.allergens ? <ExpandableText text={r.allergens} /> : <Empty />;
      case "recipe_fact":
        return r.recipe_fact ? <ExpandableText text={r.recipe_fact} /> : <Empty />;
      case "vimeo_id":
        return r.vimeo_id ? (
          <p className="text-sm font-medium text-[#202020]">{r.vimeo_id}</p>
        ) : (
          <Empty />
        );
      case "survey_url":
        return r.survey_url ? (
          <p className="truncate text-sm font-medium text-[#0a5429]">{r.survey_url}</p>
        ) : (
          <Empty />
        );
      case "skill_id":
        return skillName || r.skill_id ? (
          <p className="text-sm font-medium text-[#202020]">{skillName ?? r.skill_id}</p>
        ) : (
          <Empty />
        );
      case "tip_id":
        return tipName || r.tip_id ? (
          <p className="text-sm font-medium text-[#202020]">{tipName ?? r.tip_id}</p>
        ) : (
          <Empty />
        );
      case "is_protected":
        return (
          <p
            className={cn(
              "text-sm font-semibold",
              r.is_protected ? "text-[#0a5429]" : "text-[#202020]",
            )}
          >
            {r.is_protected ? "Yes" : "No"}
          </p>
        );
    }
  }

  function renderFieldInput(key: FieldKey) {
    if (!form) return null;
    switch (key) {
      case "name":
        return (
          <Input
            className="h-10"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Lemon Herb Chicken"
            required
            autoFocus
          />
        );
      case "description":
      case "ingredients":
      case "allergens":
      case "recipe_fact":
        return (
          <Textarea
            rows={key === "recipe_fact" ? 3 : 5}
            className="min-h-24 text-sm"
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            placeholder={
              key === "description"
                ? "Brief overview of the recipe"
                : key === "ingredients"
                  ? "One ingredient per line"
                  : key === "allergens"
                    ? "e.g. Dairy, Nuts, Gluten"
                    : "A fun or helpful fact"
            }
            autoFocus
          />
        );
      case "vimeo_id":
      case "survey_url":
        return (
          <Input
            className="h-10"
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            placeholder={key === "vimeo_id" ? "123456789" : "https://forms.google.com/..."}
            autoFocus
          />
        );
      case "skill_id":
        return (
          <Select
            items={skillItems}
            value={form.skill_id}
            onValueChange={(v) => setForm({ ...form, skill_id: v as string | null })}
          >
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Select skill" />
            </SelectTrigger>
            <SelectContent>
              {skillItems.map((item) => (
                <SelectItem key={String(item.value)} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "tip_id":
        return (
          <Select
            items={tipItems}
            value={form.tip_id}
            onValueChange={(v) => setForm({ ...form, tip_id: v as string | null })}
          >
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Select tip" />
            </SelectTrigger>
            <SelectContent>
              {tipItems.map((item) => (
                <SelectItem key={String(item.value)} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "is_protected":
        return (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_protected}
              onChange={(e) => setForm({ ...form, is_protected: e.target.checked })}
            />
            Protected (cannot be permanently deleted)
          </label>
        );
    }
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="space-y-3">
        <BackLink href="/admin/recipes" label="Back to recipes" />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="group min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f6ee] text-[#0a5429]">
                <CookingPot className="size-5" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#202020]">
                Recipe: <span className="text-[#0a5429]">{r.name}</span>
              </h2>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 text-[#0a5429] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                aria-label="Edit recipe name"
                onClick={() => openFieldEdit("name")}
              >
                <Pencil className="size-4" />
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <TooltipProvider>
                {r.is_protected ? (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span className="inline-flex cursor-help items-center gap-1 rounded-full bg-[#e8f6ee] px-2.5 py-0.5 text-xs font-semibold text-[#0a5429]">
                          <ShieldCheck className="size-3.5" />
                          Protected
                        </span>
                      }
                    />
                    <TooltipContent className="max-w-xs">
                      Protected recipes cannot be permanently deleted from trash.
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span className="inline-flex cursor-help items-center gap-1 rounded-full bg-[#f0f2f1] px-2.5 py-0.5 text-xs font-medium text-[#3d4a43]">
                          <Lock className="size-3.5 opacity-60" />
                          Not protected
                        </span>
                      }
                    />
                    <TooltipContent className="max-w-xs">
                      Not protected means this recipe can be permanently deleted from
                      trash. Turn on Protected to prevent hard delete.
                    </TooltipContent>
                  </Tooltip>
                )}
              </TooltipProvider>
              <span className="text-[#d0d5d2]">·</span>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <CalendarClock className="size-3.5 text-[#0a5429]" />
                Updated {formatAdminDateTime(r.updated_at)}
                <span className="text-[#d0d5d2]">·</span>
                by {r.updated_by_name ?? "—"}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={openFullEdit}>
              <Pencil className="size-3.5" />
              Edit
            </Button>
            <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-3.5" />
              Move to trash
            </Button>
          </div>
        </div>
      </div>

      {/* Main: 2:1 — Details + Images (left) | Stats + Metadata (right) */}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Fields card */}
          <section className="rounded-md border bg-white p-4 sm:p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
              Details
            </p>
            <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              <AdminEditableField
                label="Description"
                onEdit={() => openFieldEdit("description")}
                className="sm:col-span-2"
              >
                {fieldDisplay("description")}
              </AdminEditableField>
              <AdminEditableField label="Ingredients" onEdit={() => openFieldEdit("ingredients")}>
                {fieldDisplay("ingredients")}
              </AdminEditableField>
              <AdminEditableField label="Allergens" onEdit={() => openFieldEdit("allergens")}>
                {fieldDisplay("allergens")}
              </AdminEditableField>
              <AdminEditableField
                label="Recipe fact"
                onEdit={() => openFieldEdit("recipe_fact")}
                className="sm:col-span-2"
              >
                {fieldDisplay("recipe_fact")}
              </AdminEditableField>
              <AdminEditableField label="Vimeo ID" onEdit={() => openFieldEdit("vimeo_id")}>
                {fieldDisplay("vimeo_id")}
              </AdminEditableField>
              <AdminEditableField label="Survey URL" onEdit={() => openFieldEdit("survey_url")}>
                {fieldDisplay("survey_url")}
              </AdminEditableField>
              <AdminEditableField label="Linked skill" onEdit={() => openFieldEdit("skill_id")}>
                {fieldDisplay("skill_id")}
              </AdminEditableField>
              <AdminEditableField label="Linked tip" onEdit={() => openFieldEdit("tip_id")}>
                {fieldDisplay("tip_id")}
              </AdminEditableField>
              <AdminEditableField label="Protected" onEdit={() => openFieldEdit("is_protected")}>
                {fieldDisplay("is_protected")}
              </AdminEditableField>
            </div>
          </section>

          {/* Images card */}
          <section className="rounded-md border bg-white p-4 sm:p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
              Images
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <RecipeAssetGallery
                recipeId={r.id}
                kind="COVER"
                assets={r.assets ?? []}
                multiple
                label="Cover images"
                onChanged={onAssetsChanged}
              />
              <RecipeAssetGallery
                recipeId={r.id}
                kind="INSTRUCTION"
                assets={r.assets ?? []}
                multiple
                label="Instruction files"
                onChanged={onAssetsChanged}
              />
              <RecipeAssetGallery
                recipeId={r.id}
                kind="NUTRITION"
                assets={r.assets ?? []}
                multiple
                label="Nutrition files"
                onChanged={onAssetsChanged}
              />
            </div>
          </section>
        </div>

        <div className="space-y-4 lg:col-span-1">
          {/* Stats card */}
          <section className="rounded-md border bg-white p-4 sm:p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
              Stats
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Star className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Rating</p>
                  <p className="text-sm font-semibold text-[#202020]">
                    {r.avg_rating.toFixed(1)}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({r.num_ratings})
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Heart className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Favorites</p>
                  <p className="text-sm font-semibold text-[#202020]">{r.num_favorites}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Metadata card */}
          <AdminAuditMetadata
            createdAt={r.created_at}
            createdByName={r.created_by_name}
            updatedAt={r.updated_at}
            updatedByName={r.updated_by_name}
          >
            <AdminMetaItem
              icon={<ShieldCheck className="size-4" />}
              iconTone="green"
              label="Protected"
              value={r.is_protected ? "Yes" : "No"}
            />
            <AdminMetaItem
              icon={<Lock className="size-4" />}
              iconTone="muted"
              label="Status"
              value={r.deleted_at ? "In trash" : "Active"}
            />
          </AdminAuditMetadata>
        </div>
      </div>

      {/* Single-field edit dialog */}
      <Dialog
        open={Boolean(fieldEdit)}
        disablePointerDismissal
        onOpenChange={(o) => {
          if (!o) closeFieldEdit();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {fieldEdit ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                patchFromField(fieldEdit);
              }}
            >
              <DialogHeader>
                <DialogTitle>Edit {FIELD_LABELS[fieldEdit]}</DialogTitle>
              </DialogHeader>
              <div className="mt-4 space-y-2">
                <Label>{FIELD_LABELS[fieldEdit]}</Label>
                {renderFieldInput(fieldEdit)}
              </div>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={closeFieldEdit}>
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending ? "Saving…" : "Save"}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Full edit dialog */}
      <Dialog
        open={fullEditOpen}
        disablePointerDismissal
        onOpenChange={(o) => {
          if (!o) closeFullEdit();
        }}
      >
        <DialogContent className="flex max-h-[90vh] w-[min(96vw,72rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
          <Form {...fullForm}>
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={fullForm.handleSubmit(onFullSave)}
              noValidate
            >
              <div className="border-b px-6 py-4">
                <DialogHeader>
                  <DialogTitle>Edit recipe</DialogTitle>
                </DialogHeader>
              </div>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={fullForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel required>Name</FormLabel>
                        <FormControl>
                          <Input
                            className="h-10"
                            placeholder="e.g. Lemon Herb Chicken"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={3}
                            className="min-h-20 text-sm"
                            placeholder="Brief overview of the recipe"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="ingredients"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ingredients</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={5}
                            className="min-h-28 text-sm"
                            placeholder="One ingredient per line"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="allergens"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Allergens</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={5}
                            className="min-h-28 text-sm"
                            placeholder="e.g. Dairy, Nuts, Gluten"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="recipe_fact"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Recipe fact</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={2}
                            className="min-h-16 text-sm"
                            placeholder="A fun or helpful fact"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="vimeo_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vimeo ID</FormLabel>
                        <FormControl>
                          <Input className="h-10" placeholder="123456789" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="survey_url"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Survey URL</FormLabel>
                        <FormControl>
                          <Input
                            className="h-10"
                            placeholder="https://forms.google.com/..."
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={fullForm.control}
                    name="skill_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Linked skill</FormLabel>
                        <Select
                          items={skillItems}
                          value={field.value ?? null}
                          onValueChange={(v) => field.onChange(v as string | null)}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10 w-full">
                              <SelectValue placeholder="Select skill" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {skillItems.map((item) => (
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
                    control={fullForm.control}
                    name="tip_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Linked tip</FormLabel>
                        <Select
                          items={tipItems}
                          value={field.value ?? null}
                          onValueChange={(v) => field.onChange(v as string | null)}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10 w-full">
                              <SelectValue placeholder="Select tip" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {tipItems.map((item) => (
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
                    control={fullForm.control}
                    name="is_protected"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
                          Protected (cannot be permanently deleted)
                        </label>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4 border-t pt-5">
                  <p className="text-sm font-semibold text-[#202020]">Images</p>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <RecipeAssetGallery
                      recipeId={r.id}
                      kind="COVER"
                      assets={r.assets ?? []}
                      multiple
                      label="Cover images"
                      onChanged={onAssetsChanged}
                    />
                    <RecipeAssetGallery
                      recipeId={r.id}
                      kind="INSTRUCTION"
                      assets={r.assets ?? []}
                      multiple
                      label="Instruction files"
                      onChanged={onAssetsChanged}
                    />
                    <RecipeAssetGallery
                      recipeId={r.id}
                      kind="NUTRITION"
                      assets={r.assets ?? []}
                      multiple
                      label="Nutrition files"
                      onChanged={onAssetsChanged}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter className="mx-0 mb-0 rounded-none border-t bg-muted/50 px-6 py-4">
                <Button type="button" variant="outline" onClick={closeFullEdit}>
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending ? "Saving…" : "Save changes"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Move to trash?"
        description="This item will be moved to trash and permanently deleted after 30 days. You can restore it from Trash."
        confirmLabel="Trash"
        destructive
        loading={softDelete.isPending}
        onOpenChange={setDeleteOpen}
        onConfirm={() => softDelete.mutate()}
      />
    </div>
  );
}
