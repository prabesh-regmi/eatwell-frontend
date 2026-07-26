"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { zodResolver } from "@hookform/resolvers/zod";
import { Suspense, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AuthLayout } from "@/components/auth/auth-layout";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { InvitationPublic, TokenResponse, User } from "@/lib/api/types";
import {
  registerInviteSchema,
  type RegisterInviteValues,
} from "@/lib/forms/schemas";
import { useAuthStore } from "@/stores/auth-store";

function InviteForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const router = useRouter();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const authStatus = useAuthStore((s) => s.status);
  const setSession = useAuthStore((s) => s.setSession);
  const acceptStarted = useRef(false);

  const invite = useQuery({
    queryKey: ["invite", token],
    queryFn: () => apiFetch<InvitationPublic>(`/invitations/${token}`, { auth: false }),
    enabled: Boolean(token),
  });

  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const inviteEmail = invite.data?.email ?? null;

  const form = useForm<RegisterInviteValues>({
    resolver: zodResolver(registerInviteSchema),
    defaultValues: {
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    if (inviteEmail) {
      form.setValue("email", inviteEmail);
    }
  }, [inviteEmail, form]);

  async function acceptForExistingUser(roleHint: InvitationPublic["role_hint"]) {
    setLoading(true);
    setServerError(null);
    try {
      await apiFetch<User>(`/invitations/${token}/accept`, { method: "POST" });
      await queryClient.invalidateQueries({ queryKey: ["me"] });

      if (roleHint === "USER") {
        toast.success("You have been added to this program");
      } else {
        toast.success("Invitation accepted");
      }
      router.replace("/");
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Could not accept invite";
      if (
        err instanceof ApiError &&
        (err.status === 403 ||
          /administrators cannot participate/i.test(message))
      ) {
        toast.message("You're signed in as an administrator", {
          description: message,
        });
        router.replace("/");
        return;
      }
      setServerError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  // Logged-in users: attach invite to their account (never create a new user).
  useEffect(() => {
    if (!token || !invite.data) return;
    if (authStatus === "bootstrapping") return;
    if (authStatus !== "authenticated" || !accessToken) return;
    if (acceptStarted.current) return;
    acceptStarted.current = true;
    void acceptForExistingUser(invite.data.role_hint);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when invite + auth ready
  }, [token, invite.data, authStatus, accessToken]);

  async function register(values: RegisterInviteValues) {
    if (!invite.data) return;
    setLoading(true);
    setServerError(null);
    try {
      const tokens = await apiFetch<TokenResponse>("/auth/register", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          email: values.email.trim(),
          password: values.password,
          invite_token: token,
        }),
      });
      setSession(tokens.access_token);
      if (invite.data.role_hint === "USER") {
        toast.success("You have been added to this program");
      }
      router.push("/complete-profile");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setServerError(
          "An account with this email already exists. Sign in, then reopen this invite link to join.",
        );
      } else {
        setServerError(err instanceof ApiError ? err.message : "Registration failed");
      }
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout title="Invalid invite" subtitle="This link is missing a token.">
        <p className="text-sm text-muted-foreground">
          Ask your administrator to send a new invitation.
        </p>
      </AuthLayout>
    );
  }

  if (authStatus === "bootstrapping" || invite.isLoading) {
    return (
      <AuthLayout title="Validating invite" subtitle="Checking your invitation…">
        <div className="space-y-3">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </AuthLayout>
    );
  }

  if (invite.isError || !invite.data) {
    return (
      <AuthLayout title="Invite unavailable" subtitle="This invitation is invalid, used, or expired.">
        <Button className="w-full" render={<Link href="/login" />}>
          Go to sign in
        </Button>
      </AuthLayout>
    );
  }

  // Authenticated path: accepting in the background.
  if (accessToken) {
    const subtitle = inviteEmail
      ? `${inviteEmail} · ${invite.data.role_hint} enrollment`
      : `Open invite · ${invite.data.role_hint} enrollment`;
    return (
      <AuthLayout title="You're invited" subtitle={subtitle}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            You are already signed in. Applying this invitation to your account…
          </p>
          {serverError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </div>
          ) : (
            <div className="space-y-3">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-2/3" />
            </div>
          )}
          {serverError ? (
            <Button className="h-11 w-full" render={<Link href="/" />}>
              Go to home
            </Button>
          ) : null}
        </div>
      </AuthLayout>
    );
  }

  const subtitle = inviteEmail
    ? `${inviteEmail} · ${invite.data.role_hint} enrollment`
    : `Open invite · ${invite.data.role_hint} enrollment`;

  return (
    <AuthLayout title="You're invited" subtitle={subtitle}>
      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(register)} noValidate>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Email</FormLabel>
                <FormControl>
                  {inviteEmail ? (
                    <Input value={inviteEmail} readOnly className="h-11 bg-muted/40" />
                  ) : (
                    <Input
                      type="email"
                      className="h-11"
                      placeholder="you@company.com"
                      {...field}
                    />
                  )}
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Create password</FormLabel>
                <FormControl>
                  <PasswordInput
                    className="h-11"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirm_password"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Confirm password</FormLabel>
                <FormControl>
                  <PasswordInput
                    className="h-11"
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button className="h-11 w-full" disabled={loading} type="submit">
            Create account & continue
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              className="font-medium text-primary hover:underline"
              href={`/login?next=${encodeURIComponent(`/invite?token=${token}`)}`}
            >
              Sign in
            </Link>{" "}
            first, then reopen this invite link.
          </p>
        </form>
      </Form>
      {serverError ? (
        <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {serverError}
        </div>
      ) : null}
    </AuthLayout>
  );
}

export default function InvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center text-muted-foreground">
          Loading…
        </div>
      }
    >
      <InviteForm />
    </Suspense>
  );
}
