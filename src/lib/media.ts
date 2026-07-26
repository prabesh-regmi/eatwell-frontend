import { API_BASE_URL } from "@/lib/api/config";

/** Resolve a storage key or absolute/relative URL to a browser-loadable image URL. */
export function mediaUrl(keyOrUrl: string | null | undefined): string | null {
  if (!keyOrUrl) return null;
  if (keyOrUrl.startsWith("http://") || keyOrUrl.startsWith("https://")) {
    return keyOrUrl;
  }
  if (keyOrUrl.startsWith("/")) {
    const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
    return `${origin}${keyOrUrl}`;
  }
  return `${API_BASE_URL}/files/${keyOrUrl}`;
}

/** True when the asset is a PDF (by content-type or file extension). */
export function isPdfAsset(
  contentType: string | null | undefined,
  keyOrUrl: string | null | undefined,
): boolean {
  if (contentType?.toLowerCase().includes("pdf")) return true;
  if (!keyOrUrl) return false;
  const path = keyOrUrl.split("?")[0]?.toLowerCase() ?? "";
  return path.endsWith(".pdf");
}
