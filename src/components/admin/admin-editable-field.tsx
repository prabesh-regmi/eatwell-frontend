"use client";

import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Label + hover pencil edit affordance used on admin detail pages. */
export function AdminEditableField({
  label,
  onEdit,
  children,
  className,
}: {
  label: string;
  onEdit: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("group min-w-0", className)}>
      <div className="mb-1 flex items-center gap-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0a5429]/80">
          {label}
        </p>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-6 text-[#0a5429] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
          aria-label={`Edit ${label}`}
          onClick={onEdit}
        >
          <Pencil className="size-3.5" />
        </Button>
      </div>
      {children}
    </div>
  );
}
