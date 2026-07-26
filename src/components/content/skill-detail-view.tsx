"use client";

import { useQuery } from "@tanstack/react-query";

import { ContentCard } from "@/components/content/content-card";
import { BackLink } from "@/components/shared/back-link";
import { PageHeader } from "@/components/shared/page-header";
import { VimeoEmbed } from "@/components/shared/vimeo-embed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import type { Favorite, Skill } from "@/lib/api/types";
import { useRouteId } from "@/lib/hooks/use-route-id";
import { skillHref } from "@/lib/routes";

export function SkillDetailView() {
  const id = useRouteId();
  const skill = useQuery({
    queryKey: ["skill", id],
    queryFn: () => apiFetch<Skill>(`/skills/${id}`),
    enabled: Boolean(id),
  });
  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiFetch<Favorite[]>("/favorites"),
  });

  if (!id) return <p className="text-sm text-muted-foreground">Missing skill id.</p>;
  if (skill.isLoading) return <Skeleton className="h-80 w-full rounded-md" />;
  if (!skill.data) return <p className="text-sm text-destructive">Skill not found.</p>;

  const s = skill.data;
  const favorited = (favorites.data ?? []).some(
    (f) => f.target_type === "skill" && f.target_id === s.id,
  );

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/skills" label="Back to skills" className="mb-2" />
        <PageHeader title={s.name} description={s.description ?? undefined} />
      </div>
      {s.vimeo_id ? (
        <VimeoEmbed vimeoId={s.vimeo_id} title={s.name} />
      ) : (
        <p className="rounded-md border bg-white p-6 text-sm text-muted-foreground">
          No video available for this skill.
        </p>
      )}
      <Card className="border bg-white shadow-none">
        <CardHeader>
          <CardTitle className="text-base">About</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {s.description || "No description."}
          </p>
        </CardContent>
      </Card>
      <ContentCard
        id={s.id}
        name={s.name}
        description={s.description}
        href={skillHref(s.id)}
        targetType="skill"
        favorited={favorited}
        imageKey={s.image_key}
      />
    </div>
  );
}
