"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Link2, Mail, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { RequireAuth } from "@/components/require-auth";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TabsContent, UnderlineTabsCard } from "@/components/shared/underline-tabs-card";
import { TabsTrigger } from "@/components/ui/tabs";
import { ApiError, apiFetch } from "@/lib/api/client";
import type {
  AdminUserSearchResult,
  InvitationCreateRequest,
  InvitationCreateResponse,
  InvitationListResponse,
  Program,
  Role,
} from "@/lib/api/types";
import {
  emailInviteSchema,
  openInviteSchema,
  type EmailInviteValues,
  type OpenInviteValues,
} from "@/lib/forms/schemas";

const EMAIL_INVITE_DEFAULTS: EmailInviteValues = {
  email: "",
  role_hint: "USER",
  program_id: null,
  sponsor_client_id: null,
};

const OPEN_INVITE_DEFAULTS: OpenInviteValues = {
  role_hint: "USER",
  program_id: null,
  max_uses: "10",
  expires_in_days: "14",
  expires_at: "",
};

function InviteAdmin() {
  const qc = useQueryClient();

  const [emailResult, setEmailResult] = useState<InvitationCreateResponse | null>(null);
  const [openResult, setOpenResult] = useState<InvitationCreateResponse | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const emailForm = useForm<EmailInviteValues>({
    resolver: zodResolver(emailInviteSchema),
    defaultValues: EMAIL_INVITE_DEFAULTS,
  });

  const openForm = useForm<OpenInviteValues>({
    resolver: zodResolver(openInviteSchema),
    defaultValues: OPEN_INVITE_DEFAULTS,
  });

  const roleHint = emailForm.watch("role_hint");
  const openRole = openForm.watch("role_hint");
  const expiresAt = openForm.watch("expires_at");

  const programs = useQuery({
    queryKey: ["programs"],
    queryFn: () => apiFetch<Program[]>("/programs"),
  });

  const users = useQuery({
    queryKey: ["admin-users", ""],
    queryFn: () => apiFetch<AdminUserSearchResult>("/admin/users?limit=200"),
  });

  const invitations = useQuery({
    queryKey: ["invitations"],
    queryFn: () => apiFetch<InvitationListResponse>("/invitations"),
  });

  const clients = (users.data?.items ?? []).filter((u) => u.role === "CLIENT");
  const openInvites = (invitations.data?.items ?? []).filter((i) => i.kind === "open");

  const roleItems = [
    { label: "USER (participant)", value: "USER" },
    { label: "CLIENT (organization)", value: "CLIENT" },
    { label: "ADMIN", value: "ADMIN" },
  ];

  const programItems = [
    { label: "Select program…", value: null as string | null },
    ...(programs.data ?? []).map((p) => ({
      label: `${p.name} (${p.number_of_weeks} weeks)`,
      value: p.id,
    })),
  ];

  const sponsorItems = [
    { label: "None", value: null as string | null },
    ...clients.map((c) => ({ label: c.email, value: c.id })),
  ];

  const createEmail = useMutation({
    mutationFn: (values: EmailInviteValues) => {
      const body: InvitationCreateRequest = {
        email: values.email.trim(),
        kind: "email",
        role_hint: values.role_hint,
        program_id: values.role_hint === "USER" ? values.program_id : null,
        sponsor_client_id: values.sponsor_client_id ?? null,
      };
      return apiFetch<InvitationCreateResponse>("/invitations", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    onSuccess: async (res) => {
      setEmailResult(res);
      toast.success("Invite created — email sent if configured");
      await qc.invalidateQueries({ queryKey: ["invitations"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Failed to create invite"),
  });

  const createOpen = useMutation({
    mutationFn: (values: OpenInviteValues) => {
      const body: InvitationCreateRequest = {
        email: null,
        kind: "open",
        role_hint: values.role_hint,
        program_id: values.role_hint === "USER" ? values.program_id : null,
        max_uses: Number(values.max_uses) || 1,
        expires_in_days: values.expires_at
          ? null
          : Number(values.expires_in_days) || 14,
        expires_at: values.expires_at ? new Date(values.expires_at).toISOString() : null,
      };
      return apiFetch<InvitationCreateResponse>("/invitations", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    onSuccess: async (res) => {
      setOpenResult(res);
      toast.success("Open invite created");
      await qc.invalidateQueries({ queryKey: ["invitations"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Failed to create invite"),
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/invitations/manage/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success("Invite deleted");
      setDeleteId(null);
      await qc.invalidateQueries({ queryKey: ["invitations"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Delete failed"),
  });

  async function copyLink(url: string) {
    await navigator.clipboard.writeText(url);
    toast.success("Copied");
  }

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Invites"
        description="Email invites or open links with usage limits."
      />

      <UnderlineTabsCard
        defaultValue="email"
        list={
          <>
            <TabsTrigger value="email">
              <Mail className="size-4" />
              Email invite
            </TabsTrigger>
            <TabsTrigger value="open">
              <Link2 className="size-4" />
              Open / anonymous link
            </TabsTrigger>
          </>
        }
      >
          <TabsContent value="email" className="m-0 mt-6">
            <Form {...emailForm}>
              <form
                className="space-y-5 rounded-md border bg-white p-6"
                onSubmit={emailForm.handleSubmit((values) => {
                  setEmailResult(null);
                  createEmail.mutate(values);
                })}
                noValidate
              >
              <FormField
                control={emailForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Invitee email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        className="h-11"
                        placeholder="invitee@company.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={emailForm.control}
                name="role_hint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Role hint</FormLabel>
                    <Select
                      items={roleItems}
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as Role)}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {roleItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {roleHint === "USER" ? (
                <FormField
                  control={emailForm.control}
                  name="program_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Program</FormLabel>
                      <Select
                        items={programItems}
                        value={field.value ?? null}
                        onValueChange={(v) => field.onChange(v as string | null)}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {programItems.map((item) => (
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
              ) : null}
              <FormField
                control={emailForm.control}
                name="sponsor_client_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sponsor client (optional)</FormLabel>
                    <Select
                      items={sponsorItems}
                      value={field.value ?? null}
                      onValueChange={(v) => field.onChange(v as string | null)}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {sponsorItems.map((item) => (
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
              {emailResult ? (
                <div className="space-y-3 rounded-md border border-primary/20 bg-accent p-4 text-sm">
                  <p>
                    Invite created for <strong>{emailResult.email}</strong> ({emailResult.role_hint})
                  </p>
                  <p className="break-all font-medium text-primary">{emailResult.invite_url}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    onClick={() => void copyLink(emailResult.invite_url)}
                  >
                    <Copy className="size-4" />
                    Copy link
                  </Button>
                </div>
              ) : null}
              <Button className="h-11" type="submit" disabled={createEmail.isPending}>
                {createEmail.isPending ? "Creating…" : "Create invite"}
              </Button>
            </form>
          </Form>
        </TabsContent>

          <TabsContent value="open" className="m-0 mt-6 space-y-6 rounded-md border bg-white p-6">
            <Form {...openForm}>
              <form
                className="space-y-5"
                onSubmit={openForm.handleSubmit((values) => {
                  setOpenResult(null);
                  createOpen.mutate(values);
                })}
                noValidate
              >
              <FormField
                control={openForm.control}
                name="role_hint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Role hint</FormLabel>
                    <Select
                      items={roleItems}
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as Role)}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {roleItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {openRole === "USER" ? (
                <FormField
                  control={openForm.control}
                  name="program_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Program</FormLabel>
                      <Select
                        items={programItems}
                        value={field.value ?? null}
                        onValueChange={(v) => field.onChange(v as string | null)}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {programItems.map((item) => (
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
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={openForm.control}
                  name="max_uses"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Max uses</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={500}
                          className="h-11"
                          placeholder="e.g. 10"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={openForm.control}
                  name="expires_in_days"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expires in (days)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={365}
                          className="h-11"
                          placeholder="e.g. 14"
                          disabled={Boolean(expiresAt)}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={openForm.control}
                name="expires_at"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Or expiration datetime (optional)</FormLabel>
                    <FormControl>
                      <DateTimePicker
                        className="h-11"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        placeholder="Pick expiration date & time"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {openResult ? (
                <div className="space-y-3 rounded-md border border-primary/20 bg-accent p-4 text-sm">
                  <p>
                    Open invite created ({openResult.role_hint}) — {openResult.max_uses} max uses
                  </p>
                  <p className="break-all font-medium text-primary">{openResult.invite_url}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    onClick={() => void copyLink(openResult.invite_url)}
                  >
                    <Copy className="size-4" />
                    Copy link
                  </Button>
                </div>
              ) : null}
              <Button className="h-11" type="submit" disabled={createOpen.isPending}>
                {createOpen.isPending ? "Creating…" : "Create open link"}
              </Button>
            </form>
          </Form>

            <div className="space-y-3">
              <h3 className="text-base font-semibold">Open invites</h3>
              <div className="overflow-hidden rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Uses</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Link</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {openInvites.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell>{inv.role_hint}</TableCell>
                        <TableCell>
                          {inv.use_count} / {inv.max_uses}
                        </TableCell>
                        <TableCell>{new Date(inv.expires_at).toLocaleString()}</TableCell>
                        <TableCell className="max-w-[200px]">
                          {inv.invite_url ? (
                            <button
                              type="button"
                              className="truncate text-left text-primary underline-offset-2 hover:underline"
                              onClick={() => void copyLink(inv.invite_url!)}
                              title={inv.invite_url}
                            >
                              Copy link
                            </button>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="icon-sm"
                            variant="destructive"
                            aria-label="Delete invite"
                            onClick={() => setDeleteId(inv.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {!invitations.isLoading && openInvites.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-muted-foreground">
                          No open invites yet.
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>
      </UnderlineTabsCard>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete open invite?"
        description="This removes the link. Anyone with it will no longer be able to redeem it."
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={() => deleteId && remove.mutate(deleteId)}
      />
    </div>
  );
}

export default function AdminInvitesPage() {
  return (
    <RequireAuth>
      <InviteAdmin />
    </RequireAuth>
  );
}
