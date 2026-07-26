"use client";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type AdminListSelectItem = { label: string; value: string };

export const ADMIN_PAGE_SIZE_ITEMS: AdminListSelectItem[] = [
  { label: "5 / page", value: "5" },
  { label: "10 / page", value: "10" },
  { label: "20 / page", value: "20" },
];

export function AdminListControls({
  search,
  onSearchChange,
  searchPlaceholder = "Search…",
  searchAriaLabel = "Search",
  sort,
  onSortChange,
  sortItems,
  pageSize,
  onPageSizeChange,
  pageSizeItems = ADMIN_PAGE_SIZE_ITEMS,
  filter,
  onFilterChange,
  filterItems,
  trailing,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  sort?: string;
  onSortChange?: (value: string) => void;
  sortItems?: AdminListSelectItem[];
  pageSize?: number;
  onPageSizeChange?: (value: number) => void;
  pageSizeItems?: AdminListSelectItem[];
  filter?: string;
  onFilterChange?: (value: string) => void;
  filterItems?: AdminListSelectItem[];
  trailing?: React.ReactNode;
}) {
  const showSort = Boolean(sortItems?.length && onSortChange && sort !== undefined);
  const showPageSize =
    pageSize !== undefined && typeof onPageSizeChange === "function";

  return (
    <div className="flex flex-col gap-3 rounded-md border bg-white p-3 sm:flex-row sm:flex-wrap sm:items-center sm:p-4">
      <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-10 pl-9"
          aria-label={searchAriaLabel}
        />
      </div>
      {filterItems && onFilterChange && filter !== undefined ? (
        <Select
          items={filterItems}
          value={filter}
          onValueChange={(v) => onFilterChange(v ?? filterItems[0]?.value ?? "")}
        >
          <SelectTrigger className="h-10 w-full sm:w-[180px]">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            {filterItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      {trailing}
      {showSort ? (
        <Select
          items={sortItems!}
          value={sort}
          onValueChange={(v) => onSortChange!(v ?? sortItems![0]?.value ?? "")}
        >
          <SelectTrigger className="h-10 w-full sm:w-[200px]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            {sortItems!.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      {showPageSize ? (
        <Select
          items={pageSizeItems}
          value={String(pageSize)}
          onValueChange={(v) => onPageSizeChange!(Number(v) || 10)}
        >
          <SelectTrigger className="h-10 w-full sm:w-[130px]">
            <SelectValue placeholder="Page size" />
          </SelectTrigger>
          <SelectContent>
            {pageSizeItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </div>
  );
}
