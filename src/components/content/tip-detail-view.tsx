"use client";

import { useQuery } from "@tanstack/react-query";

import { ContentCard } from "@/components/content/content-card";
import { BackLink } from "@/components/shared/back-link";
import { PageHeader } from "@/components/shared/page-header";
import { VimeoEmbed } from "@/components/shared/vimeo-embed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { Favorite, Tip } from "@/lib/api/types";
import { useRouteId } from "@/lib/hooks/use-route-id";
import { tipHref } from "@/lib/routes";

export function TipDetailView() {
  const id = useRouteId();
  const tip = useQuery({
    queryKey: ["tip", id],
    queryFn: () => apiFetch<Tip>(`/tips/${id}`),
    enabled: Boolean(id),
  });
  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
  });

  if (!id) return <p className="text-sm text-muted-foreground">Missing tip id.</p>;
  if (tip.isLoading) return <Skeleton className="h-80 w-full rounded-md" />;
  if (!tip.data) return <p className="text-sm text-destructive">Tip not found.</p>;

  const t = tip.data;
  const favorited = (favorites.data ?? []).some(
    (f) => f.target_type === "tip" && f.target_id === t.id,
  );

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/tips" label="Back to tips" className="mb-2" />
        <PageHeader title={t.name} description={t.description ?? undefined} />
      </div>
      {t.vimeo_id ? (
        <VimeoEmbed vimeoId={t.vimeo_id} title={t.name} />
      ) : (
        <p className="rounded-md border bg-white p-6 text-sm text-muted-foreground">
          No video available for this tip.
        </p>
      )}
      <Card className="border bg-white shadow-none">
        <CardHeader>
          <CardTitle className="text-base">About</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {t.description || "No description."}
          </p>
        </CardContent>
      </Card>
      <ContentCard
        id={t.id}
        name={t.name}
        description={t.description}
        href={tipHref(t.id)}
        targetType="tip"
        favorited={favorited}
        imageKey={t.image_key}
      />
    </div>
  );
}
