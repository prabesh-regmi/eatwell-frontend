"use client";

import { FileText, ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ApiError } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/upload";
import { isPdfAsset, mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export type PendingImage = {
  key: string;
  preview: string;
  content_type: string | null;
};

const BOX = "size-40";
const overlayBtn =
  "size-8 border-0 shadow-md backdrop-blur-sm transition-colors";
const overlayBtnDanger = `${overlayBtn} bg-[#ff604f]/90 text-white hover:bg-[#e5483a]`;

/** Multi or single pending image/PDF picker (upload-before-create). */
export function PendingImageGallery({
  label,
  description,
  items,
  onChange,
  multiple = true,
  disabled = false,
  error,
  accept = "image/*",
}: {
  label: string;
  description?: string;
  items: PendingImage[];
  onChange: (next: PendingImage[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  error?: string;
  /** File input accept string. COVER stays image-only; INSTRUCTION/NUTRITION may include PDF. */
  accept?: string;
}) {
  const addRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const canAdd = multiple || items.length === 0;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const next: PendingImage[] = [];
      const list = multiple ? Array.from(files) : [files[0]];
      for (const file of list) {
        if (!file) continue;
        const uploaded = await uploadFile(file);
        next.push({
          key: uploaded.key,
          preview: mediaUrl(uploaded.key) ?? "",
          content_type: uploaded.content_type,
        });
      }
      onChange(multiple ? [...items, ...next] : next.slice(0, 1));
      toast.success(
        `${next.length} file${next.length === 1 ? "" : "s"} added`,
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (addRef.current) addRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[#202020]">{label}</p>
      {description ? (
        <p className="text-xs text-muted-foreground">{description}</p>
      ) : null}
      <TooltipProvider>
        <ul className="flex flex-wrap gap-2">
          {items.map((c) => {
            const pdf = isPdfAsset(c.content_type, c.key);
            return (
              <li
                key={c.key}
                className={cn(
                  "group relative overflow-hidden rounded-lg border bg-muted/30",
                  error && "border-destructive",
                  BOX,
                )}
              >
                {pdf ? (
                  <div className="flex size-full flex-col items-center justify-center gap-1 bg-[#e8f6ee]/60 text-[#0a5429]">
                    <FileText className="size-8" />
                    <span className="text-[10px] font-medium">PDF</span>
                  </div>
                ) : c.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.preview} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-[10px] text-muted-foreground">
                    No preview
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/45" />
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          size="icon-sm"
                          className={overlayBtnDanger}
                          disabled={disabled || uploading}
                          aria-label="Remove file"
                          onClick={() => onChange(items.filter((x) => x.key !== c.key))}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      }
                    />
                    <TooltipContent>Remove</TooltipContent>
                  </Tooltip>
                </div>
              </li>
            );
          })}
          {canAdd ? (
            <li>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => addRef.current?.click()}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#0a5429]/35 bg-[#e8f6ee]/40 text-[#0a5429] transition-colors hover:border-[#0a5429]/55 hover:bg-[#e8f6ee]",
                  BOX,
                  (disabled || uploading) && "pointer-events-none opacity-60",
                  error && "border-destructive",
                )}
                aria-label={`Add ${label.toLowerCase()}`}
              >
                <ImagePlus className="size-5" />
                <span className="text-[10px] font-medium">
                  {uploading ? "…" : "Add"}
                </span>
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
        onChange={(e) => void onFiles(e.target.files)}
      />
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}
