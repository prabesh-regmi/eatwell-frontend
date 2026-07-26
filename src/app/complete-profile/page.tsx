"use client";

import { useRouter } from "nextjs-toploader/app";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { RequireAuth } from "@/components/require-auth";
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
import { PhoneInput } from "@/components/ui/phone-input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { firstNavHref } from "@/lib/auth/navigation";
import {
  profileDetailsSchema,
  type ProfileDetailsValues,
} from "@/lib/forms/schemas";

/**
 * Profile completion mirrors legacy MakeProfile:
 * first name, last name, phone (international), delivery address — all required.
 */
function ProfileForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<ProfileDetailsValues>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      phone: "",
      delivery_address: "",
    },
  });

  async function onSubmit(values: ProfileDetailsValues) {
    setLoading(true);
    setServerError(null);
    try {
      const updated = await apiFetch<User>("/auth/me/profile", {
        method: "PATCH",
        body: JSON.stringify({
          first_name: values.first_name,
          last_name: values.last_name,
          phone: values.phone,
          delivery_address: values.delivery_address,
        }),
      });
      queryClient.setQueryData<User>(["me"], updated);
      router.replace(firstNavHref(updated));
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Could not save profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 rounded-md border border-[#d9e5dd] bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-primary">Onboarding</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Complete your profile</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Same required fields as the original EatWell enrollment flow. You cannot enter the app
          until this is finished.
        </p>
      </div>

      <Form {...form}>
        <form
          className="space-y-5 rounded-md border border-[#d9e5dd] bg-white p-6 shadow-sm"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="first_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>First name</FormLabel>
                  <FormControl>
                    <Input className="h-11" placeholder="Jane" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="last_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Last name</FormLabel>
                  <FormControl>
                    <Input className="h-11" placeholder="Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Phone</FormLabel>
                <FormControl>
                  <PhoneInput
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="delivery_address"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Delivery address</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="Street, city, ZIP" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {serverError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </div>
          ) : null}
          <Button className="h-11 min-w-40" type="submit" disabled={loading}>
            {loading ? "Saving…" : "Save and continue"}
          </Button>
        </form>
      </Form>
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <RequireAuth requireProfile={false}>
      <ProfileForm />
    </RequireAuth>
  );
}
