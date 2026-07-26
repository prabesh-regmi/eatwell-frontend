"use client";

import { Eye, FileText, ImagePlus, Pencil, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ImageLightbox } from "@/components/shared/image-lightbox";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ApiError, apiFetch } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/upload";
import type { Recipe, RecipeAsset } from "@/lib/api/types";
import { isPdfAsset, mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

/** Thumbnail size — 10rem (double the original 5rem boxes). */
const BOX = "size-40";

type AssetKind = "COVER" | "INSTRUCTION" | "NUTRITION";

const overlayBtn =
  "size-8 border-0 shadow-md backdrop-blur-sm transition-colors";
const overlayBtnNeutral =
  `${overlayBtn} bg-[#0a5429]/90 text-white hover:bg-[#0a5429]`;
const overlayBtnDanger =
  `${overlayBtn} bg-[#ff604f]/90 text-white hover:bg-[#e5483a]`;

function acceptForKind(kind: AssetKind): string {
  return kind === "COVER" ? "image/*" : "image/*,application/pdf";
}

export function RecipeAssetGallery({
  recipeId,
  kind,
  assets,
  multiple,
  label,
  onChanged,
}: {
  recipeId: string;
  kind: AssetKind;
  assets: RecipeAsset[];
  multiple: boolean;
  label: string;
  onChanged: (recipe: Recipe) => void;
}) {
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const items = assets
    .filter((a) => a.kind === kind)
    .sort((a, b) => a.sort_order - b.sort_order);

  const imageSlides = useMemo(
    () =>
      items
        .filter((a) => !isPdfAsset(a.content_type, a.storage_key))
        .map((a) => {
          const src = mediaUrl(a.url ?? a.storage_key);
          return src ? { src, alt: label } : null;
        })
        .filter((s): s is { src: string; alt: string } => Boolean(s)),
    [items, label],
  );

  async function onAdd(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      let latest: Recipe | null = null;
      for (const file of Array.from(files)) {
        if (!multiple && items.length > 0) break;
        const uploaded = await uploadFile(file);
        latest = await apiFetch<Recipe>(`/recipes/${recipeId}/assets`, {
          method: "POST",
          body: JSON.stringify({
            storage_key: uploaded.key,
            kind,
            content_type: uploaded.content_type,
          }),
        });
        if (!multiple) break;
      }
      if (latest) {
        onChanged(latest);
        toast.success("Asset added");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (addRef.current) addRef.current.value = "";
    }
  }

  async function onReplace(files: FileList | null) {
    if (!files?.[0] || !replaceId) return;
    setBusy(true);
    try {
      const uploaded = await uploadFile(files[0]);
      const latest = await apiFetch<Recipe>(`/recipes/${recipeId}/assets/${replaceId}`, {
        method: "PUT",
        body: JSON.stringify({
          storage_key: uploaded.key,
          content_type: uploaded.content_type,
        }),
      });
      onChanged(latest);
      toast.success("Asset replaced");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Replace failed");
    } finally {
      setBusy(false);
      setReplaceId(null);
      if (replaceRef.current) replaceRef.current.value = "";
    }
  }

  async function onDelete() {
    if (!deleteId) return;
    setBusy(true);
    try {
      const latest = await apiFetch<Recipe>(`/recipes/${recipeId}/assets/${deleteId}`, {
        method: "DELETE",
      });
      onChanged(latest);
      toast.success("Asset deleted");
      setDeleteId(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  function openViewer(asset: RecipeAsset) {
    const src = mediaUrl(asset.url ?? asset.storage_key);
    if (!src) return;
    if (isPdfAsset(asset.content_type, asset.storage_key)) {
      window.open(src, "_blank", "noopener,noreferrer");
      return;
    }
    const slideIndex = imageSlides.findIndex((s) => s.src === src);
    setViewerIndex(slideIndex >= 0 ? slideIndex : 0);
    setViewerOpen(true);
  }

  const canAdd = multiple || items.length === 0;
  const accept = acceptForKind(kind);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[#202020]">{label}</p>
      <TooltipProvider>
        <ul className="flex flex-wrap gap-2">
          {items.map((asset) => {
            const src = mediaUrl(asset.url ?? asset.storage_key);
            const pdf = isPdfAsset(asset.content_type, asset.storage_key);
            return (
              <li
                key={asset.id}
                className={cn("group relative overflow-hidden rounded-lg border bg-muted/30", BOX)}
              >
                {pdf ? (
                  <div className="flex size-full flex-col items-center justify-center gap-1 bg-[#e8f6ee]/60 text-[#0a5429]">
                    <FileText className="size-8" />
                    <span className="text-[10px] font-medium">PDF</span>
                  </div>
                ) : src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-[10px] text-muted-foreground">
                    No preview
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/45" />
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                  {src ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            size="icon-sm"
                            className={overlayBtnNeutral}
                            disabled={busy}
                            aria-label={pdf ? "Open PDF" : "View image"}
                            onClick={() => openViewer(asset)}
                          >
                            <Eye className="size-4" />
                          </Button>
                        }
                      />
                      <TooltipContent>{pdf ? "Open PDF" : "View"}</TooltipContent>
                    </Tooltip>
                  ) : null}
                  {!multiple ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            size="icon-sm"
                            className={overlayBtnNeutral}
                            disabled={busy}
                            aria-label="Replace asset"
                            onClick={() => {
                              setReplaceId(asset.id);
                              replaceRef.current?.click();
                            }}
                          >
                            <Pencil className="size-4" />
                          </Button>
                        }
                      />
                      <TooltipContent>Replace</TooltipContent>
                    </Tooltip>
                  ) : null}
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          size="icon-sm"
                          className={overlayBtnDanger}
                          disabled={busy}
                          aria-label="Delete asset"
                          onClick={() => setDeleteId(asset.id)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      }
                    />
                    <TooltipContent>Delete</TooltipContent>
                  </Tooltip>
                </div>
              </li>
            );
          })}

          {canAdd ? (
            <li>
              <button
                type="button"
                disabled={busy}
                onClick={() => addRef.current?.click()}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#0a5429]/35 bg-[#e8f6ee]/40 text-[#0a5429] transition-colors hover:border-[#0a5429]/55 hover:bg-[#e8f6ee]",
                  BOX,
                  busy && "pointer-events-none opacity-60",
                )}
                aria-label={`Add ${label.toLowerCase()}`}
              >
                <ImagePlus className="size-5" />
                <span className="text-[10px] font-medium">Add</span>
              </button>
            </li>
          ) : null}
        </ul>
      </TooltipProvider>

      <input
        ref={addRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => void onAdd(e.target.files)}
      />
      <input
        ref={replaceRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => void onReplace(e.target.files)}
      />

      <ImageLightbox
        open={viewerOpen}
        index={viewerIndex}
        slides={imageSlides}
        onClose={() => setViewerOpen(false)}
        onIndexChange={setViewerIndex}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete asset?"
        description="This removes the file from the recipe. You can upload another later."
        confirmLabel="Delete"
        destructive
        loading={busy}
        onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
