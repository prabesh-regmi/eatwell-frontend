"use client";

import { useRouter } from "nextjs-toploader/app";
import { useEffect } from "react";

import { adminUploadHref } from "@/lib/routes";

/** Legacy route → tabbed upload (skill). */
export default function UploadSkillRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(adminUploadHref("skill"));
  }, [router]);

  return null;
}
