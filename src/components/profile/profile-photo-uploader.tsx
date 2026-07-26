"use client";

import { Camera, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/upload";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

type ProfilePhotoUploaderProps = {
  photoUrl: string | null | undefined;
  initials: string;
  onUploaded: (storageKey: string) => Promise<void> | void;
  disabled?: boolean;
  className?: string;
};

export function ProfilePhotoUploader({
  photoUrl,
  initials,
  onUploaded,
  disabled = false,
  className,
}: ProfilePhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const src = mediaUrl(photoUrl);

  async function onPick(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadFile(file);
      await onUploaded(uploaded.key);
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const busy = disabled || uploading;

  return (
    <div className={cn("relative inline-flex", className)}>
      <Avatar className="size-16 rounded-md after:rounded-md">
        {src ? (
          <AvatarImage src={src} alt="Profile photo" className="rounded-md" />
        ) : null}
        <AvatarFallback className="rounded-md bg-primary/10 text-xl font-semibold text-primary">
          {initials}
        </AvatarFallback>
      </Avatar>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        disabled={busy}
        onChange={(e) => void onPick(e.target.files)}
      />
      <Button
        type="button"
        size="icon-sm"
        variant="secondary"
        disabled={busy}
        aria-label={photoUrl ? "Change profile picture" : "Upload profile picture"}
        className="absolute -right-1 -bottom-1 size-8 rounded-full border border-border shadow-sm"
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Camera className="size-3.5" />
        )}
      </Button>
    </div>
  );
}
