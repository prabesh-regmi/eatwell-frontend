"use client";

import { useRouter } from "nextjs-toploader/app";
import { useEffect } from "react";

import { adminUploadHref } from "@/lib/routes";

/** Legacy route → tabbed upload (tip). */
export default function UploadTipRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(adminUploadHref("tip"));
  }, [router]);

  return null;
}
