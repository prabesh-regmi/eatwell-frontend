"use client";

import { useRouter } from "nextjs-toploader/app";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ContentImageField } from "@/components/admin/content-image-field";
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
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Skill } from "@/lib/api/types";
import { skillUploadSchema, type SkillUploadValues } from "@/lib/forms/schemas";

export function UploadSkillForm() {
  const router = useRouter();
  const form = useForm<SkillUploadValues>({
    resolver: zodResolver(skillUploadSchema),
    defaultValues: {
      name: "",
      vimeo_id: "",
      description: "",
      image_key: null,
    },
  });

  const create = useMutation({
    mutationFn: (values: SkillUploadValues) =>
      apiFetch<Skill>("/skills", {
        method: "POST",
        body: JSON.stringify({
          name: values.name.trim(),
          vimeo_id: values.vimeo_id?.trim() || null,
          description: values.description?.trim() || null,
          image_key: values.image_key,
        }),
      }),
    onSuccess: () => {
      toast.success("Skill created");
      router.push("/admin/skills");
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Create failed"),
  });

  return (
    <Form {...form}>
      <form
        className="space-y-5 rounded-md border bg-white p-6"
        onSubmit={form.handleSubmit((values) => create.mutate(values))}
        noValidate
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Name</FormLabel>
              <FormControl>
                <Input className="h-10" placeholder="e.g. Knife skills" {...field} />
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
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  className="min-h-20 text-sm"
                  placeholder="Optional description"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="image_key"
          render={({ field }) => (
            <FormItem>
              <ContentImageField
                imageKey={field.value ?? null}
                onChange={field.onChange}
                label="Thumbnail"
                busy={create.isPending}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? "Creating…" : "Create skill"}
        </Button>
      </form>
    </Form>
  );
}
