"use client";

import Image from "next/image";
import Link from "next/link";

import { BrandLogo } from "@/components/brand-logo";
import { withBasePath } from "@/lib/paths";
import { cn } from "@/lib/utils";

/** Auth shell — #f8f8f8 form panel left, photo panel right. */
export function AuthLayout({
  children,
  title,
  subtitle,
  className,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1fr]">
      <section className="flex items-center justify-center bg-[#f8f8f8] px-4 py-10">
        <div className={cn("w-full max-w-md", className)}>
          <div className="mb-8 flex justify-center lg:hidden">
            <Link href="/login" className="inline-flex items-center gap-2.5 text-[#202020]">
              <BrandLogo variant="onLight" size={40} className="size-10" priority />
              <span className="text-lg font-semibold">EatWell</span>
            </Link>
          </div>
          <div className="mb-6 space-y-2 text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-[#202020]">{title}</h1>
            {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          <div className="rounded-md border border-[#d9e5dd] bg-white p-6 shadow-sm">{children}</div>
        </div>
      </section>

      <section className="relative hidden overflow-hidden text-[#eef8f9] lg:flex">
        <Image
          src={withBasePath("/images/auth-side.jpg")}
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover object-center"
        />
        {/* Brand scrim so logo and copy stay readable on the photo */}
        <div className="absolute inset-0 bg-[var(--brand-chrome)]/72" aria-hidden />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-12">
          <Link href="/login" className="inline-flex items-center gap-4">
            <BrandLogo variant="onLight" size={96} className="size-24" priority />
            <span className="text-3xl font-semibold tracking-tight">EatWell</span>
          </Link>
          <div className="max-w-md space-y-3">
            <h2 className="text-3xl font-semibold leading-tight tracking-tight">
              Nutrition education, paced for real life.
            </h2>
            <p className="text-sm text-[#c6e6d4]">
              Programs unlock week by week. Organizations enroll participants. Admins keep content
              and enrollments running.
            </p>
          </div>
          <p className="text-xs text-[#9ecfb6]">Cook. Learn. Thrive.</p>
        </div>
      </section>
    </div>
  );
}
