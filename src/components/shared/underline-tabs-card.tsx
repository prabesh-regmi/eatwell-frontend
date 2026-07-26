"use client";

import type { ComponentProps, ReactNode } from "react";

import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type TabsProps = ComponentProps<typeof Tabs>;

/**
 * Shared underline tab shell (profile pattern) — no outer card wrapper.
 */
export function UnderlineTabsCard({
  value,
  defaultValue,
  onValueChange,
  list,
  children,
  className,
  listClassName,
}: {
  value?: TabsProps["value"];
  defaultValue?: TabsProps["defaultValue"];
  onValueChange?: TabsProps["onValueChange"];
  list: ReactNode;
  children: ReactNode;
  className?: string;
  listClassName?: string;
}) {
  return (
    <Tabs
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      className={cn("w-full gap-0", className)}
    >
      <TabsList className={cn("w-full", listClassName)}>{list}</TabsList>
      {children}
    </Tabs>
  );
}

export { TabsContent };
