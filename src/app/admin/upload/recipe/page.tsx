"use client";

import { useRouter } from "nextjs-toploader/app";
import { useEffect } from "react";

import { adminUploadHref } from "@/lib/routes";

/** Legacy route → tabbed upload (recipe). */
export default function UploadRecipeRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(adminUploadHref("recipe"));
  }, [router]);

  return null;
}
