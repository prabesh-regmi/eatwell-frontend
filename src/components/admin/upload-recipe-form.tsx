"use client";

import { useRouter } from "nextjs-toploader/app";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  PendingImageGallery,
  type PendingImage,
} from "@/components/admin/pending-image-gallery";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Recipe, RecipeAssetInput, Skill, Tip } from "@/lib/api/types";
import {
  recipeUploadSchema,
  type RecipeUploadValues,
} from "@/lib/forms/schemas";

function toAssets(
  covers: PendingImage[],
  instructions: PendingImage[],
  nutrition: PendingImage[],
): RecipeAssetInput[] {
  const assets: RecipeAssetInput[] = [];
  covers.forEach((c, i) => {
    assets.push({
      storage_key: c.key,
      kind: "COVER",
      sort_order: i,
      content_type: c.content_type,
    });
  });
  instructions.forEach((c, i) => {
    assets.push({
      storage_key: c.key,
      kind: "INSTRUCTION",
      sort_order: i,
      content_type: c.content_type,
    });
  });
  nutrition.forEach((c, i) => {
    assets.push({
      storage_key: c.key,
      kind: "NUTRITION",
      sort_order: i,
      content_type: c.content_type,
    });
  });
  return assets;
}

export function UploadRecipeForm() {
  const router = useRouter();
  const [covers, setCovers] = useState<PendingImage[]>([]);
  const [instructions, setInstructions] = useState<PendingImage[]>([]);
  const [nutrition, setNutrition] = useState<PendingImage[]>([]);

  const skills = useQuery({
    queryKey: ["skills"],
    queryFn: () => apiFetch<Skill[]>("/skills"),
  });
  const tips = useQuery({
    queryKey: ["tips"],
    queryFn: () => apiFetch<Tip[]>("/tips"),
  });

  const skillItems = [
    { label: "None", value: null as string | null },
    ...(skills.data ?? []).map((s) => ({ label: s.name, value: s.id })),
  ];
  const tipItems = [
    { label: "None", value: null as string | null },
    ...(tips.data ?? []).map((t) => ({ label: t.name, value: t.id })),
  ];

  const form = useForm<RecipeUploadValues>({
    resolver: zodResolver(recipeUploadSchema),
    defaultValues: {
      name: "",
      description: "",
      ingredients: "",
      allergens: "",
      recipe_fact: "",
      vimeo_id: "",
      survey_url: "",
      skill_id: null,
      tip_id: null,
      is_protected: false,
    },
  });

  const create = useMutation({
    mutationFn: (values: RecipeUploadValues) => {
      const assets = toAssets(covers, instructions, nutrition);
      return apiFetch<Recipe>("/recipes", {
        method: "POST",
        body: JSON.stringify({
          name: values.name.trim(),
          description: values.description?.trim() || null,
          ingredients: values.ingredients?.trim() || null,
          allergens: values.allergens?.trim() || null,
          recipe_fact: values.recipe_fact?.trim() || null,
          vimeo_id: values.vimeo_id?.trim() || null,
          survey_url: values.survey_url?.trim() || null,
          skill_id: values.skill_id || null,
          tip_id: values.tip_id || null,
          is_protected: values.is_protected,
          assets: assets.length ? assets : null,
        }),
      });
    },
    onSuccess: () => {
      toast.success("Recipe created");
      router.push("/admin/recipes");
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Create failed"),
  });

  return (
    <Form {...form}>
      <form
        className="grid gap-5 rounded-md border bg-white p-6 md:grid-cols-2"
        onSubmit={form.handleSubmit((values) => create.mutate(values))}
        noValidate
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem className="md:col-span-2">
              <FormLabel required>Name</FormLabel>
              <FormControl>
                <Input
                  className="h-10"
                  placeholder="e.g. Lemon Herb Chicken"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="md:col-span-2">
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  className="min-h-20 text-sm"
                  placeholder="Brief overview of the recipe"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-5 sm:grid-cols-2 md:col-span-2">
          <PendingImageGallery
            label="Cover images"
            description="Upload one or more covers. They rotate on the recipe card."
            items={covers}
            onChange={setCovers}
            multiple
            disabled={create.isPending}
          />
          <PendingImageGallery
            label="Instruction files"
            description="Step photos or PDFs shown in the recipe detail."
            items={instructions}
            onChange={setInstructions}
            multiple
            accept="image/*,application/pdf"
            disabled={create.isPending}
          />
          <PendingImageGallery
            label="Nutrition files"
            description="Nutrition facts images or PDFs."
            items={nutrition}
            onChange={setNutrition}
            multiple
            accept="image/*,application/pdf"
            disabled={create.isPending}
          />
        </div>

        <FormField
          control={form.control}
          name="ingredients"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ingredients</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  className="min-h-28 text-sm"
                  placeholder="One ingredient per line"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="allergens"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Allergens</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  className="min-h-28 text-sm"
                  placeholder="e.g. Dairy, Nuts, Gluten"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="recipe_fact"
          render={({ field }) => (
            <FormItem className="md:col-span-2">
              <FormLabel>Recipe fact</FormLabel>
              <FormControl>
                <Textarea
                  rows={2}
                  className="min-h-16 text-sm"
                  placeholder="A fun or helpful fact"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="vimeo_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Vimeo ID</FormLabel>
              <FormControl>
                <Input className="h-10" placeholder="123456789" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="survey_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Survey URL</FormLabel>
              <FormControl>
                <Input
                  className="h-10"
                  placeholder="https://forms.google.com/..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="skill_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Linked skill</FormLabel>
              <Select
                items={skillItems}
                value={field.value}
                onValueChange={(v) => field.onChange(v as string | null)}
              >
                <FormControl>
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select skill" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {skillItems.map((item) => (
                    <SelectItem key={String(item.value)} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tip_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Linked tip</FormLabel>
              <Select
                items={tipItems}
                value={field.value}
                onValueChange={(v) => field.onChange(v as string | null)}
              >
                <FormControl>
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select tip" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {tipItems.map((item) => (
                    <SelectItem key={String(item.value)} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="is_protected"
          render={({ field }) => (
            <FormItem className="md:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
                Protected (cannot be permanently deleted)
              </label>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="md:col-span-2">
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? "Creating…" : "Create recipe"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
