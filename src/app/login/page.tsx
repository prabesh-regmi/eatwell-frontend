"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link2 } from "lucide-react";
import { Suspense, useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";

import { AuthLayout } from "@/components/auth/auth-layout";
import { BackLink } from "@/components/shared/back-link";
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
import { extractInviteToken } from "@/lib/auth/invite";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { TokenResponse } from "@/lib/api/types";
import { loginSchema, type LoginValues } from "@/lib/forms/schemas";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

function safeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

/** Same visual classes as `Input`, but a real DOM input (no Base UI Field wrapper). */
const inviteFieldClassName = cn(
  "h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base text-foreground transition-colors outline-none",
  "placeholder:text-muted-foreground/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50",
  "md:text-sm",
);

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const setSession = useAuthStore((s) => s.setSession);
  const status = useAuthStore((s) => s.status);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inviteInputId = useId();

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember_me: true },
  });

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(nextPath ?? "/");
    }
  }, [status, router, nextPath]);

  function backToLogin() {
    setShowInvite(false);
    setServerError(null);
    setInviteLink("");
    setInviteError(null);
  }

  async function onLogin(values: LoginValues) {
    setLoading(true);
    setServerError(null);
    try {
      const tokens = await apiFetch<TokenResponse>("/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          email: values.email,
          password: values.password,
          remember_me: values.remember_me,
        }),
      });
      setSession(tokens.access_token);
      router.push(nextPath ?? "/");
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  function onOpenInvite(e: React.FormEvent) {
    e.preventDefault();
    const token = extractInviteToken(inviteLink);
    if (!token) {
      setInviteError("Enter a valid invitation link or token from your organization.");
      return;
    }
    setInviteError(null);
    router.push(`/invite?token=${encodeURIComponent(token)}`);
  }

  if (showInvite) {
    return (
      <AuthLayout
        title="Invitation link"
        subtitle="Paste the invite you received from your organization to continue."
      >
        <form className="space-y-4" onSubmit={onOpenInvite} noValidate>
          <BackLink label="Back to sign in" onClick={backToLogin} />

          <div className="space-y-2">
            <label
              htmlFor={inviteInputId}
              className="flex items-center gap-1 text-sm font-medium leading-none"
            >
              <span>Invitation link</span>
              <span className="font-semibold text-destructive" aria-hidden>
                *
              </span>
            </label>
            {/*
              Plain <input> on purpose: Base UI Input + RHF FormControl blocked paste here
              (email field on the login form uses a different stack and paste works there).
            */}
            <input
              id={inviteInputId}
              type="text"
              inputMode="text"
              autoComplete="on"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className={inviteFieldClassName}
              placeholder="Paste your invitation link here"
              autoFocus
              value={inviteLink}
              onChange={(e) => {
                setInviteLink(e.target.value);
                if (inviteError) setInviteError(null);
              }}
            />
            <p className="text-xs text-muted-foreground">
              Paste the full link from your email, or the invite token only.
            </p>
            {inviteError ? (
              <p className="text-xs font-medium text-destructive">{inviteError}</p>
            ) : null}
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="h-11 flex-1" onClick={backToLogin}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 flex-1 text-sm font-semibold">
              Open invitation
            </Button>
          </div>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in with your EatWell account.">
      <Form {...loginForm}>
        <form
          className="space-y-4"
          onSubmit={loginForm.handleSubmit(onLogin)}
          noValidate
        >
          <FormField
            control={loginForm.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    className="h-11"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={loginForm.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel required>Password</FormLabel>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <FormControl>
                  <PasswordInput
                    autoComplete="current-password"
                    className="h-11"
                    placeholder="Your password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={loginForm.control}
            name="remember_me"
            render={({ field }) => (
              <FormItem>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    className="size-4 rounded border-input accent-primary"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                  Remember me
                </label>
              </FormItem>
            )}
          />
          {serverError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </div>
          ) : null}
          <Button className="h-11 w-full text-sm font-semibold" disabled={loading} type="submit">
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Form>

      <div className="mt-5 space-y-3 border-t border-[#d9e5dd] pt-5">
        <p className="text-center text-sm text-muted-foreground">New here?</p>
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full text-sm font-semibold"
          onClick={() => {
            setShowInvite(true);
            setServerError(null);
            setInviteLink("");
            setInviteError(null);
          }}
        >
          <Link2 className="size-4" />
          Use invitation link
        </Button>
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center text-muted-foreground">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
