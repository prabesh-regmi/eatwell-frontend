"use client";

import Link from "next/link";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { Heart, NotebookPen, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { NotesDrawer } from "@/components/recipes/notes-drawer";
import { ImageCarousel } from "@/components/shared/image-carousel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Favorite, FavoriteToggleResponse, Rating, Recipe } from "@/lib/api/types";
import { mediaUrl } from "@/lib/media";
import { recipeHref } from "@/lib/routes";

function coverUrls(recipe: Recipe): string[] {
  return (recipe.assets ?? [])
    .filter((a) => a.kind === "COVER")
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((a) => mediaUrl(a.url ?? a.storage_key))
    .filter((u): u is string => Boolean(u));
}

function dateLabel(recipe: Recipe): string {
  if (recipe.week != null && recipe.week > 0) {
    return `Week ${recipe.week}`;
  }
  try {
    return new Date(recipe.created_at).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

/** Patch a recipe inside any cached recipe list without refetching. */
function patchRecipeLists(
  qc: QueryClient,
  recipeId: string,
  patch: (recipe: Recipe) => Recipe,
) {
  qc.setQueriesData<Recipe[]>({ queryKey: ["recipes"] }, (old) => {
    if (!old) return old;
    return old.map((r) => (r.id === recipeId ? patch(r) : r));
  });
  qc.setQueriesData<Recipe>({ queryKey: ["recipe", recipeId] }, (old) =>
    old && old.id === recipeId ? patch(old) : old,
  );
}

export function RecipeCard({
  recipe,
  favorited = false,
  showEngagement = true,
}: {
  recipe: Recipe;
  favorited?: boolean;
  showEngagement?: boolean;
}) {
  const qc = useQueryClient();
  const [notesOpen, setNotesOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [isFavorited, setIsFavorited] = useState(favorited);
  const images = useMemo(() => coverUrls(recipe), [recipe]);

  useEffect(() => {
    setIsFavorited(favorited);
  }, [favorited]);

  const toggleFav = useMutation({
    mutationFn: () =>
      apiFetch<FavoriteToggleResponse>("/favorites/toggle", {
        method: "POST",
        body: JSON.stringify({ target_type: "recipe", target_id: recipe.id }),
      }),
    onSuccess: (res) => {
      toast.success(res.favorited ? "Added to favorites" : "Removed from favorites");
      setIsFavorited(res.favorited);
      qc.setQueryData<Favorite[]>(["favorites"], (old) => {
        const list = old ?? [];
        if (res.favorited) {
          if (!res.favorite) return list;
          if (list.some((f) => f.target_type === "recipe" && f.target_id === recipe.id)) {
            return list;
          }
          return [...list, res.favorite];
        }
        return list.filter(
          (f) => !(f.target_type === "recipe" && f.target_id === recipe.id),
        );
      });
      patchRecipeLists(qc, recipe.id, (r) => ({
        ...r,
        num_favorites: Math.max(0, r.num_favorites + (res.favorited ? 1 : -1)),
      }));
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Favorite failed"),
  });

  const rate = useMutation({
    mutationFn: (value: number) =>
      apiFetch<Rating>("/ratings", {
        method: "PUT",
        body: JSON.stringify({ recipe_id: recipe.id, stars: value }),
      }),
    onSuccess: (_res, value) => {
      toast.success("Rating saved");
      setStars(value);
      // Keep list mounted — nudge displayed average toward the user's latest vote.
      patchRecipeLists(qc, recipe.id, (r) => {
        const wasFirst = stars === 0 && r.num_ratings === 0;
        if (wasFirst) {
          return { ...r, avg_rating: value, num_ratings: 1 };
        }
        if (stars === 0) {
          const nextCount = r.num_ratings + 1;
          const nextAvg = (r.avg_rating * r.num_ratings + value) / nextCount;
          return { ...r, avg_rating: nextAvg, num_ratings: nextCount };
        }
        const nextAvg =
          (r.avg_rating * r.num_ratings - stars + value) / Math.max(1, r.num_ratings);
        return { ...r, avg_rating: nextAvg };
      });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Rating failed"),
  });

  const when = dateLabel(recipe);

  return (
    <>
      <Card className="relative overflow-hidden border bg-white shadow-sm transition-shadow hover:shadow-md">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          className="absolute right-2 top-2 z-20 size-9 rounded-full bg-white/90 shadow-sm backdrop-blur hover:bg-white"
          aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
          disabled={toggleFav.isPending}
          onClick={() => toggleFav.mutate()}
        >
          <Heart
            className={`size-4 ${isFavorited ? "fill-rose-500 text-rose-500" : "text-foreground/70"}`}
          />
        </Button>

        <CardContent className="space-y-3 p-4 pt-5">
          <h3 className="pr-10 text-center text-lg font-semibold leading-snug tracking-tight">
            {recipe.name}
          </h3>

          <ImageCarousel images={images} alt={recipe.name} />

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            {when ? <span>{when}</span> : <span />}
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {recipe.avg_rating.toFixed(1)}
              <span className="text-xs">({recipe.num_ratings})</span>
            </span>
          </div>

          {showEngagement ? (
            <div className="flex items-center justify-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="rounded p-0.5 text-muted-foreground hover:text-amber-500"
                  aria-label={`Rate ${n} stars`}
                  disabled={rate.isPending}
                  onClick={() => rate.mutate(n)}
                >
                  <Star
                    className={`size-5 ${
                      stars >= n || recipe.avg_rating >= n
                        ? "fill-amber-400 text-amber-400"
                        : ""
                    }`}
                  />
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Button className="w-full" render={<Link href={recipeHref(recipe.id)} />}>
              Make this Recipe
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="w-full gap-1.5"
              onClick={() => setNotesOpen(true)}
            >
              <NotebookPen className="size-3.5" />
              Notes
            </Button>
          </div>
        </CardContent>
      </Card>
      <NotesDrawer recipeId={recipe.id} open={notesOpen} onOpenChange={setNotesOpen} />
    </>
  );
}
