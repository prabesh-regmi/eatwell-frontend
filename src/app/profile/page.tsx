"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Settings, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ProfilePhotoUploader } from "@/components/profile/profile-photo-uploader";
import { RequireAuth } from "@/components/require-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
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
import { PasswordInput } from "@/components/ui/password-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsContent, UnderlineTabsCard } from "@/components/shared/underline-tabs-card";
import { TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { Role, User } from "@/lib/api/types";
import { roleBadgeLabel } from "@/lib/auth/navigation";
import { normalizePhoneForInput, syncDefaultPhoneCountry } from "@/lib/auth/phone";
import {
  changePasswordSchema,
  profileDetailsSchema,
  type ChangePasswordValues,
  type ProfileDetailsValues,
} from "@/lib/forms/schemas";
import { useAuthStore } from "@/stores/auth-store";

type ProfileTab = "details" | "password" | "settings";

function parseProfileTab(raw: string | null): ProfileTab {
  if (raw === "password" || raw === "settings") return raw;
  return "details";
}

function deleteAccountWarning(role: Role): { title: string; description: string } {
  switch (role) {
    case "ADMIN":
      return {
        title: "Delete admin account?",
        description:
          "This permanently deletes your admin account and removes access to manage users, programs, recipes, and content. If you are the only admin, deletion will be blocked. This cannot be undone.",
      };
    case "CLIENT":
      return {
        title: "Delete organization account?",
        description:
          "This permanently deletes your organization account and removes you from assigned programs. Participants you sponsored will no longer be linked to you. This cannot be undone.",
      };
    default:
      return {
        title: "Delete your account?",
        description:
          "This permanently deletes your account, program enrollment, favorites, notes, and ratings. You will lose access to your program content. This cannot be undone.",
      };
  }
}

function profileInitials(user: User) {
  return (
    [user.first_name?.[0], user.last_name?.[0]].filter(Boolean).join("") ||
    user.email[0].toUpperCase()
  );
}

function ProfileView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = parseProfileTab(searchParams.get("tab"));
  const clearAuth = useAuthStore((s) => s.clear);

  const qc = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<User>("/auth/me"),
  });
  const [deleteOpen, setDeleteOpen] = useState(false);

  const detailsForm = useForm<ProfileDetailsValues>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      phone: "",
      delivery_address: "",
    },
  });

  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    if (!me.data) return;
    detailsForm.reset({
      first_name: me.data.first_name ?? "",
      last_name: me.data.last_name ?? "",
      phone: normalizePhoneForInput(me.data.phone, syncDefaultPhoneCountry()),
      delivery_address: me.data.delivery_address ?? "",
    });
  }, [me.data, detailsForm]);

  // Normalize missing/invalid tab params on load.
  useEffect(() => {
    const raw = searchParams.get("tab");
    if (raw === "details" || raw === "password" || raw === "settings") return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "details");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  function setTab(next: ProfileTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const save = useMutation({
    mutationFn: (values: ProfileDetailsValues) =>
      apiFetch<User>("/auth/me/profile", {
        method: "PATCH",
        body: JSON.stringify({
          first_name: values.first_name,
          last_name: values.last_name,
          phone: values.phone,
          delivery_address: values.delivery_address,
        }),
      }),
    onSuccess: async (updated) => {
      toast.success("Profile updated");
      qc.setQueryData<User>(["me"], updated);
      await qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Update failed"),
  });

  const savePhoto = useMutation({
    mutationFn: async (photoKey: string) => {
      const user = me.data;
      if (!user) throw new Error("Not signed in");
      const first_name = user.first_name || detailsForm.getValues("first_name");
      const last_name = user.last_name || detailsForm.getValues("last_name");
      const phone = user.phone || detailsForm.getValues("phone");
      const delivery_address =
        user.delivery_address || detailsForm.getValues("delivery_address");
      if (!first_name || !last_name || !phone || !delivery_address) {
        throw new Error("Save your personal details before uploading a photo");
      }
      return apiFetch<User>("/auth/me/profile", {
        method: "PATCH",
        body: JSON.stringify({
          first_name,
          last_name,
          phone,
          delivery_address,
          photo_url: photoKey,
        }),
      });
    },
    onSuccess: (updated) => {
      qc.setQueryData<User>(["me"], updated);
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Could not save profile picture"),
  });

  const changePassword = useMutation({
    mutationFn: (values: ChangePasswordValues) =>
      apiFetch<{ message: string }>("/auth/me/password", {
        method: "POST",
        body: JSON.stringify({
          current_password: values.current_password,
          new_password: values.new_password,
        }),
      }),
    onSuccess: () => {
      toast.success("Password updated");
      passwordForm.reset({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Could not change password"),
  });

  const deleteAccount = useMutation({
    mutationFn: () => apiFetch<{ message: string }>("/auth/me", { method: "DELETE" }),
    onSuccess: () => {
      setDeleteOpen(false);
      clearAuth();
      qc.clear();
      toast.success("Account deleted");
      router.replace("/login");
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Could not delete account"),
  });

  if (!me.data) return null;

  const warning = deleteAccountWarning(me.data.role);

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Account and personal details." />
      <div className="grid w-full gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="rounded-md border bg-white p-5">
          <ProfilePhotoUploader
            photoUrl={me.data.photo_url}
            initials={profileInitials(me.data)}
            disabled={savePhoto.isPending}
            onUploaded={async (key) => {
              await savePhoto.mutateAsync(key);
            }}
          />
          <h2 className="mt-4 text-lg font-semibold">{me.data.email}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{roleBadgeLabel(me.data.role)}</p>
          <Separator className="my-4" />
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Visits</dt>
              <dd className="font-medium">{me.data.times_visited}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Profile</dt>
              <dd className="font-medium">
                {me.data.profile_completed ? "Complete" : "Incomplete"}
              </dd>
            </div>
          </dl>
        </aside>

        <UnderlineTabsCard
          value={tab}
          onValueChange={(value) => {
            if (value === "details" || value === "password" || value === "settings") {
              setTab(value);
            }
          }}
          list={
            <>
              <TabsTrigger value="details">
                <UserRound className="size-4" />
                Personal details
              </TabsTrigger>
              <TabsTrigger value="password">
                <KeyRound className="size-4" />
                Password
              </TabsTrigger>
              <TabsTrigger value="settings">
                <Settings className="size-4" />
                Settings
              </TabsTrigger>
            </>
          }
        >
            <TabsContent value="details" className="m-0 mt-6">
              <div className="rounded-md border bg-white p-6">
              <Form {...detailsForm}>
                <form
                  className="space-y-5"
                  onSubmit={detailsForm.handleSubmit((values) => save.mutate(values))}
                  noValidate
                >
                  <div>
                    <h3 className="text-base font-semibold">Personal details</h3>
                    <p className="text-sm text-muted-foreground">
                      Keep your contact and delivery info up to date.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={detailsForm.control}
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
                      control={detailsForm.control}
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
                    control={detailsForm.control}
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
                    control={detailsForm.control}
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
                  <Button className="h-11" type="submit" disabled={save.isPending}>
                    {save.isPending ? "Saving…" : "Save changes"}
                  </Button>
                </form>
              </Form>
              </div>
            </TabsContent>

            <TabsContent value="password" className="m-0 mt-6">
              <div className="rounded-md border bg-white p-6">
              <Form {...passwordForm}>
                <form
                  className="space-y-5"
                  onSubmit={passwordForm.handleSubmit((values) => changePassword.mutate(values))}
                  noValidate
                >
                  <div>
                    <h3 className="text-base font-semibold">Change password</h3>
                    <p className="text-sm text-muted-foreground">
                      Enter your current password, then choose a new one.
                    </p>
                  </div>
                  <FormField
                    control={passwordForm.control}
                    name="current_password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Current password</FormLabel>
                        <FormControl>
                          <PasswordInput
                            autoComplete="current-password"
                            className="h-11"
                            placeholder="Current password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={passwordForm.control}
                      name="new_password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>New password</FormLabel>
                          <FormControl>
                            <PasswordInput
                              autoComplete="new-password"
                              className="h-11"
                              placeholder="At least 8 characters"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={passwordForm.control}
                      name="confirm_password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Confirm new password</FormLabel>
                          <FormControl>
                            <PasswordInput
                              autoComplete="new-password"
                              className="h-11"
                              placeholder="Re-enter new password"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button
                    className="h-11"
                    type="submit"
                    variant="outline"
                    disabled={changePassword.isPending}
                  >
                    {changePassword.isPending ? "Updating…" : "Update password"}
                  </Button>
                </form>
              </Form>
              </div>
            </TabsContent>

            <TabsContent value="settings" className="m-0 mt-6">
              <div className="space-y-5 rounded-md border bg-white p-6">
                <div>
                  <h3 className="text-base font-semibold">Account settings</h3>
                  <p className="text-sm text-muted-foreground">
                    Manage account-level options for this login.
                  </p>
                </div>
                <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4">
                  <h4 className="text-sm font-semibold text-destructive">Delete account</h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {me.data.role === "ADMIN"
                      ? "Permanently remove your admin access and account data."
                      : me.data.role === "CLIENT"
                        ? "Permanently remove your organization account and program links."
                        : "Permanently remove your participant account and personal data."}
                  </p>
                  <Button
                    className="mt-4 h-11"
                    type="button"
                    variant="destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    Delete account
                  </Button>
                </div>
              </div>
            </TabsContent>
        </UnderlineTabsCard>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title={warning.title}
        description={warning.description}
        confirmLabel="Delete account"
        destructive
        loading={deleteAccount.isPending}
        onOpenChange={setDeleteOpen}
        onConfirm={() => deleteAccount.mutate()}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-64 w-full rounded-md" />
          </div>
        }
      >
        <ProfileView />
      </Suspense>
    </RequireAuth>
  );
}
