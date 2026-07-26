import { apiFetch } from "@/lib/api/client";

export async function uploadFile(file: File): Promise<{
  key: string;
  url: string | null;
  content_type: string | null;
}> {
  const body = new FormData();
  body.append("file", file);
  const data = await apiFetch<{
    key: string;
    url?: string | null;
    content_type?: string | null;
  }>("/files/upload", {
    method: "POST",
    body,
  });
  return {
    key: data.key,
    url: data.url ?? null,
    content_type: data.content_type ?? (file.type || null),
  };
}
