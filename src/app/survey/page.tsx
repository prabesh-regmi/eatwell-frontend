"use client";

import { RequireAuth } from "@/components/require-auth";
import { PageHeader } from "@/components/shared/page-header";

const SURVEY_URL =
  process.env.NEXT_PUBLIC_SURVEY_URL || "https://example.com/survey-placeholder";

function SurveyContent() {
  const isPlaceholder = !process.env.NEXT_PUBLIC_SURVEY_URL;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Survey"
        description={
          isPlaceholder
            ? "Set NEXT_PUBLIC_SURVEY_URL to embed your live survey."
            : "Share feedback about the program."
        }
      />
      {isPlaceholder ? (
        <div className="rounded-md border bg-white p-6 text-sm text-muted-foreground">
          Survey URL is not configured. Add <code className="text-foreground">NEXT_PUBLIC_SURVEY_URL</code>{" "}
          to your environment. Showing a placeholder below.
        </div>
      ) : null}
      <div className="overflow-hidden rounded-md border bg-white">
        <iframe title="EatWell survey" src={SURVEY_URL} className="h-[70vh] w-full" />
      </div>
    </div>
  );
}

export default function SurveyPage() {
  return (
    <RequireAuth>
      <SurveyContent />
    </RequireAuth>
  );
}
