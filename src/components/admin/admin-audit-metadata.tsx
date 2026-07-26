"use client";

import { CalendarClock, CalendarPlus, User } from "lucide-react";

import { formatAdminDateTime } from "@/lib/format-date";

export function AdminAuditMetadata({
  createdAt,
  createdByName,
  updatedAt,
  updatedByName,
  children,
}: {
  createdAt: string;
  createdByName?: string | null;
  updatedAt?: string | null;
  updatedByName?: string | null;
  children?: React.ReactNode;
}) {
  const updated = updatedAt || createdAt;

  return (
    <section className="rounded-md border bg-white p-4 sm:p-5">
      <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
        Metadata
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <MetaItem
          icon={<CalendarPlus className="size-4" />}
          iconTone="green"
          label="Created"
          value={formatAdminDateTime(createdAt)}
        />
        <MetaItem
          icon={<User className="size-4" />}
          iconTone="muted"
          label="Created by"
          value={createdByName?.trim() || "—"}
        />
        <MetaItem
          icon={<CalendarClock className="size-4" />}
          iconTone="muted"
          label="Last updated"
          value={formatAdminDateTime(updated)}
        />
        <MetaItem
          icon={<User className="size-4" />}
          iconTone="green"
          label="Last updated by"
          value={updatedByName?.trim() || "—"}
        />
        {children}
      </div>
    </section>
  );
}

export function AdminMetaItem({
  icon,
  iconTone = "muted",
  label,
  value,
}: {
  icon: React.ReactNode;
  iconTone?: "green" | "muted";
  label: string;
  value: string;
}) {
  return <MetaItem icon={icon} iconTone={iconTone} label={label} value={value} />;
}

function MetaItem({
  icon,
  iconTone,
  label,
  value,
}: {
  icon: React.ReactNode;
  iconTone: "green" | "muted";
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        className={
          iconTone === "green"
            ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f6ee] text-[#0a5429]"
            : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f0f2f1] text-[#3d4a43]"
        }
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-semibold text-[#202020]">{value}</p>
      </div>
    </div>
  );
}
