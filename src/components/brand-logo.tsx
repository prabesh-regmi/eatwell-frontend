"use client";

import Image from "next/image";

import { withBasePath } from "@/lib/paths";
import { cn } from "@/lib/utils";

const LOGO_SRC = {
  /** White mark on dark — for green navbar / dark panels */
  onDark: withBasePath("/images/eatwell-logo.png"),
  /** Green circle mark — for white / light panels (sidebar) */
  onLight: withBasePath("/images/eatwell-logo-on-light.png"),
} as const;

/** EatWell circular mark (includes EAT / WELL wordmark). */
export function BrandLogo({
  className,
  size = 40,
  priority,
  variant = "onDark",
}: {
  className?: string;
  size?: number;
  priority?: boolean;
  /** `onLight` uses the green badge for white backgrounds. */
  variant?: keyof typeof LOGO_SRC;
}) {
  return (
    <Image
      src={LOGO_SRC[variant]}
      alt="EatWell"
      width={size}
      height={size}
      priority={priority}
      className={cn("h-auto w-auto max-w-none shrink-0 object-contain", className)}
    />
  );
}
