"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  ChefHat,
  Lightbulb,
  RotateCcw,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";

import { AdminAuditMetadata } from "@/components/admin/admin-audit-metadata";
import { RequireAuth } from "@/components/require-auth";
import { BackLink } from "@/components/shared/back-link";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { TrashDetail, TrashItemType } from "@/lib/api/types";
import { formatAdminDate, formatAdminDateTime } from "@/lib/format-date";
import { mediaUrl } from "@/lib/media";
import { adminTrashHref } from "@/lib/routes";
import { cn } from "@/lib/utils";

function isTrashType(v: string | null): v is TrashItemType {
  return v === "recipe" || v === "skill" || v === "tip";
}

function typeMeta(type: TrashItemType) {
  switch (type) {
    case "recipe":
      return { label: "Recipe", Icon: UtensilsCrossed };
    case "skill":
      return { label: "Skill", Icon: ChefHat };
    case "tip":
      return { label: "Tip", Icon: Lightbulb };
  }
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground">—</p>;
}

function TrashDetailView() {
  const params = useSearchParams();
  const typeParam = params.get("type");
  const id = params.get("id");
  const router = useRouter();
  const qc = useQueryClient();
  const [hardOpen, setHardOpen] = useState(false);

  const valid = isTrashType(typeParam) && Boolean(id);
  const type = isTrashType(typeParam) ? typeParam : null;

  const detail = useQuery({
    queryKey: ["trash", type, id],
    queryFn: () => apiFetch<TrashDetail>(`/trash/${type}/${id}`),
    enabled: valid,
  });

  const restore = useMutation({
    mutationFn: () =>
      apiFetch(`/trash/${type}/${id}/restore`, { method: "POST" }),
    onSuccess: async () => {
      toast.success("Item restored");
      await qc.invalidateQueries({ queryKey: ["trash"] });
      await qc.invalidateQueries({ queryKey: ["recipes"] });
      await qc.invalidateQueries({ queryKey: ["skills"] });
      await qc.invalidateQueries({ queryKey: ["tips"] });
      router.push(adminTrashHref());
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Restore failed"),
  });

  const hardDelete = useMutation({
    mutationFn: () => apiFetch(`/trash/${type}/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success("Permanently deleted");
      setHardOpen(false);
      await qc.invalidateQueries({ queryKey: ["trash"] });
      router.push(adminTrashHref());
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  if (!valid || !type) {
    return <p className="text-sm text-muted-foreground">Missing trash item.</p>;
  }

  if (detail.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return <p className="text-sm text-destructive">Item not found in trash.</p>;
  }

  const data = detail.data;
  const meta = typeMeta(data.type);
  const Icon = meta.Icon;
  const thumb = mediaUrl(data.thumb_key ?? data.image_key);

  return (
    <div className="space-y-5 pb-8">
      <div className="space-y-3">
        <BackLink href={adminTrashHref()} label="Back to trash" />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f6ee] text-[#0a5429]">
                <Icon className="size-5" />
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[#202020]">
                {meta.label}: <span className="text-[#0a5429]">{data.name}</span>
              </h2>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarClock className="size-3.5 text-[#0a5429]" />
              Deleted {formatAdminDateTime(data.deleted_at)}
              <span className="text-[#d0d5d2]">·</span>
              by {data.deleted_by_name ?? "—"}
              <span className="text-[#d0d5d2]">·</span>
              Auto-deletes {formatAdminDate(data.purge_after)}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={restore.isPending}
              onClick={() => restore.mutate()}
            >
              <RotateCcw className="size-3.5" />
              Restore
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={data.is_protected}
              onClick={() => setHardOpen(true)}
            >
              <Trash2 className="size-3.5" />
              Delete forever
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-md border border-[#0a5429]/20 bg-[#e8f6ee]/50 px-4 py-3 text-sm text-[#0a5429]">
        This item is in trash. Restore it within 30 days or it will be permanently deleted
        automatically.
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="rounded-md border bg-white p-4 sm:p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
              Details
            </p>
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <Field label="Description" className="sm:col-span-2">
                {data.description ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#202020]">
                    {data.description}
                  </p>
                ) : (
                  <Empty />
                )}
              </Field>
              {data.type === "recipe" ? (
                <>
                  <Field label="Ingredients">
                    {data.ingredients ? (
                      <p className="whitespace-pre-wrap text-sm text-[#202020]">
                        {data.ingredients}
                      </p>
                    ) : (
                      <Empty />
                    )}
                  </Field>
                  <Field label="Allergens">
                    {data.allergens ? (
                      <p className="whitespace-pre-wrap text-sm text-[#202020]">
                        {data.allergens}
                      </p>
                    ) : (
                      <Empty />
                    )}
                  </Field>
                  <Field label="Recipe fact" className="sm:col-span-2">
                    {data.recipe_fact ? (
                      <p className="text-sm text-[#202020]">{data.recipe_fact}</p>
                    ) : (
                      <Empty />
                    )}
                  </Field>
                  <Field label="Survey URL">
                    {data.survey_url ? (
                      <p className="break-all text-sm text-[#202020]">{data.survey_url}</p>
                    ) : (
                      <Empty />
                    )}
                  </Field>
                </>
              ) : null}
              <Field label="Vimeo ID">
                {data.vimeo_id ? (
                  <p className="text-sm font-medium text-[#202020]">{data.vimeo_id}</p>
                ) : (
                  <Empty />
                )}
              </Field>
              {data.type === "recipe" ? (
                <Field label="Protected">
                  <p className="text-sm font-medium text-[#202020]">
                    {data.is_protected ? "Yes" : "No"}
                  </p>
                </Field>
              ) : null}
            </div>
          </section>

          <section className="rounded-md border bg-white p-4 sm:p-5">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
              Image
            </p>
            {thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumb}
                alt=""
                className="size-40 rounded-lg border object-cover"
              />
            ) : (
              <Empty />
            )}
          </section>
        </div>

        <div className="lg:col-span-1">
          <AdminAuditMetadata
            createdAt={data.created_at ?? data.deleted_at}
            createdByName={data.created_by_name}
            updatedAt={data.updated_at ?? data.deleted_at}
            updatedByName={data.updated_by_name}
          />
        </div>
      </div>

      <ConfirmDialog
        open={hardOpen}
        title="Permanently delete?"
        description="This cannot be undone. Associated media will be cleaned up where applicable."
        confirmLabel="Delete forever"
        destructive
        loading={hardDelete.isPending}
        onOpenChange={setHardOpen}
        onConfirm={() => hardDelete.mutate()}
      />
    </div>
  );
}

export default function TrashDetailPage() {
  return (
    <RequireAuth>
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-64 w-full rounded-md" />
          </div>
        }
      >
        <TrashDetailView />
      </Suspense>
    </RequireAuth>
  );
}
