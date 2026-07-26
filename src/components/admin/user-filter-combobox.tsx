"use client";

import { Check, ChevronDown, Search, UserRound } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type UserFilterOption = {
  id: string;
  name: string;
  email: string;
};

/** Searchable “deleted by” / user filter combobox (theme-colored). */
export function UserFilterCombobox({
  value,
  onChange,
  options,
  allLabel = "All creators",
  searchPlaceholder = "Search users…",
  className,
}: {
  value: string | null;
  onChange: (userId: string | null) => void;
  options: UserFilterOption[];
  allLabel?: string;
  searchPlaceholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = value ? options.find((o) => o.id === value) : null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      (o) =>
        o.name.toLowerCase().includes(term) ||
        o.email.toLowerCase().includes(term),
    );
  }, [options, query]);

  function pick(next: string | null) {
    onChange(next);
    setOpen(false);
    setQuery("");
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-10 w-full justify-between gap-2 font-normal sm:w-[220px]",
              className,
            )}
          />
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          <UserRound className="size-4 shrink-0 text-[#0a5429]" />
          <span className="truncate">
            {selected ? selected.name : allLabel}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(100vw-2rem,280px)] gap-2 p-2"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 pl-9"
            aria-label={searchPlaceholder}
          />
        </div>
        <ul className="max-h-56 overflow-y-auto py-1">
          <li>
            <button
              type="button"
              onClick={() => pick(null)}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                !value
                  ? "bg-[#0a5429] text-white"
                  : "text-foreground hover:bg-[#e8f6ee]",
              )}
            >
              <span className="flex-1 truncate font-medium">{allLabel}</span>
              {!value ? <Check className="size-4 shrink-0" /> : null}
            </button>
          </li>
          {filtered.map((o) => {
            const active = value === o.id;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => pick(o.id)}
                  className={cn(
                    "flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                    active
                      ? "bg-[#0a5429] text-white"
                      : "hover:bg-[#e8f6ee]",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate font-medium",
                        active ? "text-white" : "text-[#202020]",
                      )}
                    >
                      {o.name}
                    </span>
                    <span
                      className={cn(
                        "block truncate text-xs",
                        active ? "text-white/75" : "text-muted-foreground",
                      )}
                    >
                      {o.email}
                    </span>
                  </span>
                  {active ? <Check className="mt-0.5 size-4 shrink-0" /> : null}
                </button>
              </li>
            );
          })}
          {filtered.length === 0 ? (
            <li className="px-2.5 py-3 text-center text-xs text-muted-foreground">
              No users found
            </li>
          ) : null}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
