"use client";

import { Eye, ImagePlus, Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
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
import { ApiError } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/upload";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

const BOX = "size-40";

const overlayBtn =
  "size-8 border-0 shadow-md backdrop-blur-sm transition-colors";
const overlayBtnNeutral = `${overlayBtn} bg-[#0a5429]/90 text-white hover:bg-[#0a5429]`;
const overlayBtnDanger = `${overlayBtn} bg-[#ff604f]/90 text-white hover:bg-[#e5483a]`;

/** Single-image upload field matching recipe asset gallery styling. */
export function ContentImageField({
  imageKey,
  onChange,
  label,
  busy: busyProp = false,
}: {
  imageKey: string | null;
  onChange: (key: string | null) => void;
  label: string;
  busy?: boolean;
}) {
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  const busy = busyProp || uploading;
  const src = imageKey ? mediaUrl(imageKey) : null;

  async function onPick(files: FileList | null) {
    if (!files?.[0]) return;
    setUploading(true);
    try {
      const uploaded = await uploadFile(files[0]);
      onChange(uploaded.key);
      toast.success(imageKey ? "Image replaced" : "Image added");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (addRef.current) addRef.current.value = "";
      if (replaceRef.current) replaceRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[#202020]">{label}</p>
      <TooltipProvider>
        <ul className="flex flex-wrap gap-2">
          {imageKey ? (
            <li className={cn("group relative overflow-hidden rounded-lg border bg-muted/30", BOX)}>
              {src ? (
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
                          aria-label="View image"
                          onClick={() => setViewerOpen(true)}
                        >
                          <Eye className="size-4" />
                        </Button>
                      }
                    />
                    <TooltipContent>View</TooltipContent>
                  </Tooltip>
                ) : null}
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        size="icon-sm"
                        className={overlayBtnNeutral}
                        disabled={busy}
                        aria-label="Replace image"
                        onClick={() => replaceRef.current?.click()}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    }
                  />
                  <TooltipContent>Replace</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        size="icon-sm"
                        className={overlayBtnDanger}
                        disabled={busy}
                        aria-label="Delete image"
                        onClick={() => setDeleteOpen(true)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    }
                  />
                  <TooltipContent>Delete</TooltipContent>
                </Tooltip>
              </div>
            </li>
          ) : (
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
          )}
        </ul>
      </TooltipProvider>

      <input
        ref={addRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void onPick(e.target.files)}
      />
      <input
        ref={replaceRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void onPick(e.target.files)}
      />

      {src ? (
        <ImageLightbox
          open={viewerOpen}
          index={0}
          slides={[{ src, alt: label }]}
          onClose={() => setViewerOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete image?"
        description="This removes the image. You can upload another later."
        confirmLabel="Delete"
        destructive
        loading={busy}
        onOpenChange={setDeleteOpen}
        onConfirm={() => {
          onChange(null);
          setDeleteOpen(false);
          toast.success("Image removed");
        }}
      />
    </div>
  );
}
