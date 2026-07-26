"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { FavoriteToggleResponse, TargetType } from "@/lib/api/types";
import { mediaUrl } from "@/lib/media";

export function ContentCard({
  id,
  name,
  description,
  href,
  targetType,
  favorited = false,
  showFavorite = true,
  imageKey,
  ctaLabel = "Watch Video",
}: {
  id: string;
  name: string;
  description?: string | null;
  href: string;
  targetType: TargetType;
  favorited?: boolean;
  showFavorite?: boolean;
  imageKey?: string | null;
  ctaLabel?: string;
}) {
  const qc = useQueryClient();
  const thumb = mediaUrl(imageKey);
  const toggleFav = useMutation({
    mutationFn: () =>
      apiFetch<FavoriteToggleResponse>("/favorites/toggle", {
        method: "POST",
        body: JSON.stringify({ target_type: targetType, target_id: id }),
      }),
    onSuccess: async (res) => {
      toast.success(res.favorited ? "Added to favorites" : "Removed from favorites");
      await qc.invalidateQueries({ queryKey: ["favorites"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Favorite failed"),
  });

  return (
    <Card className="relative overflow-hidden border bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt={name}
            className="aspect-video w-full object-cover"
          />
        ) : (
          <div className="flex aspect-video w-full items-center justify-center bg-muted text-sm text-muted-foreground">
            No image
          </div>
        )}
        {showFavorite ? (
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute right-2 top-2 z-10 size-9 rounded-full bg-white/90 shadow-sm backdrop-blur hover:bg-white"
            aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
            disabled={toggleFav.isPending}
            onClick={() => toggleFav.mutate()}
          >
            <Heart
              className={`size-4 ${favorited ? "fill-rose-500 text-rose-500" : "text-foreground/70"}`}
            />
          </Button>
        ) : null}
      </div>
      <CardContent className="space-y-3 p-4">
        <h3 className="text-center text-lg font-semibold leading-snug tracking-tight">{name}</h3>
        {description ? (
          <p className="line-clamp-2 text-center text-sm text-muted-foreground">{description}</p>
        ) : null}
        <Button className="w-full" render={<Link href={href} />}>
          {ctaLabel}
        </Button>
      </CardContent>
    </Card>
  );
}
