"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ChefHat, ExternalLink, FileText, Lightbulb } from "lucide-react";
import { useMemo } from "react";

import { BackLink } from "@/components/shared/back-link";
import { ImageCarousel } from "@/components/shared/image-carousel";
import { PageHeader } from "@/components/shared/page-header";
import { TabsContent, UnderlineTabsCard } from "@/components/shared/underline-tabs-card";
import { VimeoEmbed } from "@/components/shared/vimeo-embed";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api/client";
import type { Recipe, RecipeAsset, Skill, Tip } from "@/lib/api/types";
import { useRouteId } from "@/lib/hooks/use-route-id";
import { isPdfAsset, mediaUrl } from "@/lib/media";

function assetsByKind(recipe: Recipe, kind: string): RecipeAsset[] {
  return (recipe.assets ?? [])
    .filter((a) => a.kind === kind)
    .sort((a, b) => a.sort_order - b.sort_order);
}

function assetUrls(assets: RecipeAsset[]): string[] {
  return assets
    .map((a) => mediaUrl(a.url ?? a.storage_key))
    .filter((u): u is string => Boolean(u));
}

export function RecipeDetailView() {
  const id = useRouteId();

  const recipe = useQuery({
    queryKey: ["recipe", id],
    queryFn: () => apiFetch<Recipe>(`/recipes/${id}`),
    enabled: Boolean(id),
  });

  const skillId = recipe.data?.skill_id ?? null;
  const tipId = recipe.data?.tip_id ?? null;

  const skill = useQuery({
    queryKey: ["skill", skillId],
    queryFn: () => apiFetch<Skill>(`/skills/${skillId}`),
    enabled: Boolean(skillId),
  });

  const tip = useQuery({
    queryKey: ["tip", tipId],
    queryFn: () => apiFetch<Tip>(`/tips/${tipId}`),
    enabled: Boolean(tipId),
  });

  const instructionAssets = useMemo(
    () => (recipe.data ? assetsByKind(recipe.data, "INSTRUCTION") : []),
    [recipe.data],
  );
  const instructionImages = useMemo(
    () =>
      assetUrls(
        instructionAssets.filter((a) => !isPdfAsset(a.content_type, a.storage_key)),
      ),
    [instructionAssets],
  );
  const instructionPdfs = useMemo(
    () =>
      instructionAssets
        .filter((a) => isPdfAsset(a.content_type, a.storage_key))
        .map((a) => ({
          id: a.id,
          url: mediaUrl(a.url ?? a.storage_key),
        }))
        .filter((a): a is { id: string; url: string } => Boolean(a.url)),
    [instructionAssets],
  );

  if (!id) {
    return <p className="text-sm text-muted-foreground">Missing recipe id.</p>;
  }

  if (recipe.isLoading) {
    return <Skeleton className="h-96 w-full rounded-md" />;
  }

  if (recipe.isError || !recipe.data) {
    return <p className="text-sm text-destructive">Recipe not found.</p>;
  }

  const r = recipe.data;
  const skillName = skill.data?.name;
  const tipName = tip.data?.name;
  const surveyUrl =
    r.survey_url ||
    (typeof process.env.NEXT_PUBLIC_SURVEY_URL === "string"
      ? process.env.NEXT_PUBLIC_SURVEY_URL
      : null);

  const skillTabLabel = skillId
    ? `Skill: ${skillName ?? (skill.isLoading ? "…" : "NONE")}`
    : "Skill: NONE";
  const tipTabLabel = tipId
    ? `Tip: ${tipName ?? (tip.isLoading ? "…" : "NONE")}`
    : "Tip: NONE";

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/recipes" label="Back to recipes" className="mb-2" />
        <PageHeader title={r.name} description={r.description ?? undefined} />
        {r.week != null && r.week > 0 ? (
          <Badge variant="secondary" className="mt-2">
            Week {r.week}
          </Badge>
        ) : null}
      </div>

      <UnderlineTabsCard
        defaultValue="recipe"
        listClassName="flex-wrap"
        list={
          <>
            <TabsTrigger value="recipe">
              <BookOpen className="size-4" />
              Recipe
            </TabsTrigger>
            <TabsTrigger value="skill">
              <ChefHat className="size-4" />
              {skillTabLabel}
            </TabsTrigger>
            <TabsTrigger value="tip">
              <Lightbulb className="size-4" />
              {tipTabLabel}
            </TabsTrigger>
          </>
        }
      >
          <TabsContent value="recipe" className="m-0 mt-6 space-y-4 rounded-md border bg-white p-6">
          {r.vimeo_id ? <VimeoEmbed vimeoId={r.vimeo_id} title={r.name} /> : null}

          {surveyUrl ? (
            <div className="rounded-md border bg-white p-4">
              <p className="mb-2 text-sm font-medium">Did you make this recipe?</p>
              <Button
                variant="outline"
                className="gap-2"
                render={<a href={surveyUrl} target="_blank" rel="noreferrer" />}
              >
                <ExternalLink className="size-4" />
                Tell us what you think
              </Button>
            </div>
          ) : (
            <Button variant="outline" render={<Link href="/survey" />}>
              Open survey
            </Button>
          )}

          {instructionImages.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Instructions</h3>
              <ImageCarousel images={instructionImages} alt={`${r.name} instruction`} />
            </div>
          ) : null}

          {instructionPdfs.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">
                {instructionImages.length > 0 ? "Instruction PDFs" : "Instructions"}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {instructionPdfs.map((pdf, i) => (
                  <li key={pdf.id}>
                    <Button
                      variant="outline"
                      className="gap-2"
                      render={
                        <a href={pdf.url} target="_blank" rel="noreferrer" />
                      }
                    >
                      <FileText className="size-4" />
                      Open PDF{instructionPdfs.length > 1 ? ` ${i + 1}` : ""}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border bg-white shadow-none">
              <CardHeader>
                <CardTitle className="text-base">Ingredients</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {r.ingredients || "No ingredients listed."}
                </p>
              </CardContent>
            </Card>
            <Card className="border bg-white shadow-none">
              <CardHeader>
                <CardTitle className="text-base">Allergens</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {r.allergens || "None listed."}
                </p>
              </CardContent>
            </Card>
          </div>

          {r.recipe_fact ? (
            <Card className="border bg-white shadow-none">
              <CardHeader>
                <CardTitle className="text-base">Recipe fact</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {r.recipe_fact}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="skill" className="m-0 mt-6 space-y-4 rounded-md border bg-white p-6">
          {!skillId ? (
            <p className="text-sm text-muted-foreground">NONE — no skill linked to this recipe.</p>
          ) : skill.isLoading ? (
            <Skeleton className="aspect-video w-full rounded-md" />
          ) : skill.data ? (
            <>
              <h3 className="text-lg font-semibold">{skill.data.name}</h3>
              {skill.data.vimeo_id ? (
                <VimeoEmbed vimeoId={skill.data.vimeo_id} title={skill.data.name} />
              ) : (
                <p className="text-sm text-muted-foreground">No video for this skill.</p>
              )}
              {skill.data.description ? (
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {skill.data.description}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">NONE — linked skill could not be loaded.</p>
          )}
        </TabsContent>

        <TabsContent value="tip" className="m-0 mt-6 space-y-4 rounded-md border bg-white p-6">
          {!tipId ? (
            <p className="text-sm text-muted-foreground">NONE — no tip linked to this recipe.</p>
          ) : tip.isLoading ? (
            <Skeleton className="aspect-video w-full rounded-md" />
          ) : tip.data ? (
            <>
              <h3 className="text-lg font-semibold">{tip.data.name}</h3>
              {tip.data.vimeo_id ? (
                <VimeoEmbed vimeoId={tip.data.vimeo_id} title={tip.data.name} />
              ) : (
                <p className="text-sm text-muted-foreground">No video for this tip.</p>
              )}
              {tip.data.description ? (
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {tip.data.description}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">NONE — linked tip could not be loaded.</p>
          )}
        </TabsContent>
      </UnderlineTabsCard>
    </div>
  );
}
