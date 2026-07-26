"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarClock,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Pencil,
  Trash2,
} from "lucide-react";
import { FormEvent, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRouter } from "nextjs-toploader/app";

import { AdminAuditMetadata } from "@/components/admin/admin-audit-metadata";
import { AdminEditableField } from "@/components/admin/admin-editable-field";
import { ContentImageField } from "@/components/admin/content-image-field";
import { BackLink } from "@/components/shared/back-link";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Skill, Tip } from "@/lib/api/types";
import { formatAdminDateTime } from "@/lib/format-date";
import {
  skillUploadSchema,
  tipUploadSchema,
  type SkillUploadValues,
  type TipUploadValues,
} from "@/lib/forms/schemas";
import { useRouteId } from "@/lib/hooks/use-route-id";

type ContentKind = "skill" | "tip";
type ContentItem = Skill | Tip;
type FieldKey = "name" | "description" | "vimeo_id";

const LONG_TEXT_CHARS = 180;

const FIELD_LABELS: Record<FieldKey, string> = {
  name: "Name",
  description: "Description",
  vimeo_id: "Vimeo ID",
};

const KIND_CONFIG = {
  skill: {
    title: "Skill",
    listHref: "/admin/skills",
    listLabel: "Back to skills",
    apiPath: "/skills",
    queryKey: "skills",
    singularQuery: "skill",
    Icon: ChefHat,
    namePlaceholder: "e.g. Knife skills",
    descriptionPlaceholder: "What this skill covers",
    deleteDescription:
      "This item will be moved to trash and permanently deleted after 30 days. You can restore it from Trash.",
  },
  tip: {
    title: "Tip",
    listHref: "/admin/tips",
    listLabel: "Back to tips",
    apiPath: "/tips",
    queryKey: "tips",
    singularQuery: "tip",
    Icon: Lightbulb,
    namePlaceholder: "e.g. Season to taste",
    descriptionPlaceholder: "Helpful tip details",
    deleteDescription:
      "This item will be moved to trash and permanently deleted after 30 days. You can restore it from Trash.",
  },
} as const;

type FormState = {
  name: string;
  description: string;
  vimeo_id: string;
  image_key: string | null;
};

type ContentUploadValues = SkillUploadValues | TipUploadValues;

function formFromItem(item: ContentItem): FormState {
  return {
    name: item.name,
    description: item.description ?? "",
    vimeo_id: item.vimeo_id ?? "",
    image_key: item.image_key,
  };
}

const FULL_EDIT_DEFAULTS: ContentUploadValues = {
  name: "",
  description: "",
  vimeo_id: "",
  image_key: null,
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

export function ContentAdminDetailView({ kind }: { kind: ContentKind }) {
  const id = useRouteId();
  const router = useRouter();
  const qc = useQueryClient();
  const cfg = KIND_CONFIG[kind];
  const Icon = cfg.Icon;
  const uploadSchema = kind === "skill" ? skillUploadSchema : tipUploadSchema;

  const [fieldEdit, setFieldEdit] = useState<FieldKey | null>(null);
  const [fullEditOpen, setFullEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);

  const fullForm = useForm<ContentUploadValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: FULL_EDIT_DEFAULTS,
  });

  const item = useQuery({
    queryKey: [cfg.singularQuery, id],
    queryFn: () => apiFetch<ContentItem>(`${cfg.apiPath}/${id}`),
    enabled: Boolean(id),
  });

  function openFieldEdit(key: FieldKey) {
    if (!item.data) return;
    setForm(formFromItem(item.data));
    setFieldEdit(key);
  }

  function openFullEdit() {
    if (!item.data) return;
    fullForm.reset(formFromItem(item.data));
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
      apiFetch<ContentItem>(`${cfg.apiPath}/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: async (updated) => {
      toast.success("Saved");
      setFieldEdit(null);
      setFullEditOpen(false);
      setForm(null);
      fullForm.reset(FULL_EDIT_DEFAULTS);
      await qc.setQueryData([cfg.singularQuery, id], updated);
      await qc.invalidateQueries({ queryKey: [cfg.queryKey] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Update failed"),
  });

  const remove = useMutation({
    mutationFn: () => apiFetch(`${cfg.apiPath}/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success(`${cfg.title} moved to trash`);
      setDeleteOpen(false);
      await qc.invalidateQueries({ queryKey: [cfg.queryKey] });
      router.push(cfg.listHref);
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
    if (key === "description") {
      save.mutate({ description: form.description.trim() || null });
      return;
    }
    save.mutate({ vimeo_id: form.vimeo_id.trim() || null });
  }

  function onFullSave(values: ContentUploadValues) {
    save.mutate({
      name: values.name.trim(),
      description: values.description?.trim() || null,
      vimeo_id: values.vimeo_id?.trim() || null,
      image_key: values.image_key ?? null,
    });
  }

  if (!id) {
    return <p className="text-sm text-muted-foreground">Missing {kind} id.</p>;
  }

  if (item.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-16 w-2/3" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 w-full rounded-md lg:col-span-2" />
          <Skeleton className="h-48 w-full rounded-md" />
        </div>
      </div>
    );
  }

  if (item.isError || !item.data) {
    return <p className="text-sm text-destructive">{cfg.title} not found.</p>;
  }

  const data = item.data;
  const updatedAt = data.updated_at || data.created_at;

  return (
    <div className="space-y-5 pb-8">
      <div className="space-y-3">
        <BackLink href={cfg.listHref} label={cfg.listLabel} />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="group min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f6ee] text-[#0a5429]">
                <Icon className="size-5" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#202020]">
                {cfg.title}: <span className="text-[#0a5429]">{data.name}</span>
              </h2>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 text-[#0a5429] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                aria-label={`Edit ${kind} name`}
                onClick={() => openFieldEdit("name")}
              >
                <Pencil className="size-4" />
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarClock className="size-3.5 text-[#0a5429]" />
              Updated {formatAdminDateTime(updatedAt)}
              <span className="text-[#d0d5d2]">·</span>
              by {data.updated_by_name ?? "—"}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={openFullEdit}>
              <Pencil className="size-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-3.5" />
              Move to trash
            </Button>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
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
                {data.description ? <ExpandableText text={data.description} /> : <Empty />}
              </AdminEditableField>
              <AdminEditableField label="Vimeo ID" onEdit={() => openFieldEdit("vimeo_id")}>
                {data.vimeo_id ? (
                  <p className="text-sm font-medium text-[#202020]">{data.vimeo_id}</p>
                ) : (
                  <Empty />
                )}
              </AdminEditableField>
            </div>
          </section>

          <section className="rounded-md border bg-white p-4 sm:p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
              Image
            </p>
            <ContentImageField
              imageKey={data.image_key}
              onChange={(key) => save.mutate({ image_key: key })}
              label="Thumbnail"
              busy={save.isPending}
            />
          </section>
        </div>

        <div className="lg:col-span-1">
          <AdminAuditMetadata
            createdAt={data.created_at}
            createdByName={data.created_by_name}
            updatedAt={updatedAt}
            updatedByName={data.updated_by_name}
          />
        </div>
      </div>

      {/* Single-field edit */}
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
                {fieldEdit === "name" ? (
                  <Input
                    className="h-10"
                    value={form?.name ?? ""}
                    onChange={(e) => form && setForm({ ...form, name: e.target.value })}
                    placeholder={cfg.namePlaceholder}
                    required
                    autoFocus
                  />
                ) : null}
                {fieldEdit === "description" ? (
                  <Textarea
                    rows={5}
                    className="min-h-24 text-sm"
                    value={form?.description ?? ""}
                    onChange={(e) =>
                      form && setForm({ ...form, description: e.target.value })
                    }
                    placeholder={cfg.descriptionPlaceholder}
                    autoFocus
                  />
                ) : null}
                {fieldEdit === "vimeo_id" ? (
                  <Input
                    className="h-10"
                    value={form?.vimeo_id ?? ""}
                    onChange={(e) =>
                      form && setForm({ ...form, vimeo_id: e.target.value })
                    }
                    placeholder="123456789"
                    autoFocus
                  />
                ) : null}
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

      {/* Full edit */}
      <Dialog
        open={fullEditOpen}
        disablePointerDismissal
        onOpenChange={(o) => {
          if (!o) closeFullEdit();
        }}
      >
        <DialogContent className="flex max-h-[90vh] w-[min(96vw,48rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <Form {...fullForm}>
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={fullForm.handleSubmit(onFullSave)}
              noValidate
            >
              <div className="border-b px-6 py-4">
                <DialogHeader>
                  <DialogTitle>Edit {kind}</DialogTitle>
                </DialogHeader>
              </div>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <div className="space-y-4">
                  <FormField
                    control={fullForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Name</FormLabel>
                        <FormControl>
                          <Input
                            className="h-10"
                            placeholder={cfg.namePlaceholder}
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
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={4}
                            className="min-h-24 text-sm"
                            placeholder={cfg.descriptionPlaceholder}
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
                    name="image_key"
                    render={({ field }) => (
                      <FormItem className="space-y-2 border-t pt-5">
                        <ContentImageField
                          imageKey={field.value ?? null}
                          onChange={field.onChange}
                          label="Thumbnail"
                          busy={save.isPending}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
        description={cfg.deleteDescription}
        confirmLabel="Move to trash"
        destructive
        loading={remove.isPending}
        onOpenChange={setDeleteOpen}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}
