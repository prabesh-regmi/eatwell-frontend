/**
 * Prefix a root-relative public path with Next `basePath` (GitHub Pages).
 *
 * Prefer static imports for images under `src/assets` — Turbopack does not
 * reliably inline `NEXT_PUBLIC_*` into client chunks, so `process.env` is empty
 * in the browser even when next.config sets `env`.
 */
export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("http")) {
    return path;
  }

  const base = resolveBasePath();
  return `${base}${path}`;
}

function resolveBasePath(): string {
  const fromEnv = process.env.NEXT_PUBLIC_BASE_PATH;
  if (fromEnv) return fromEnv;

  if (typeof document !== "undefined") {
    // Scripts are emitted as `${basePath}/_next/static/...`
    const script = document.querySelector<HTMLScriptElement>('script[src*="/_next/"]');
    const src = script?.getAttribute("src");
    if (src) {
      try {
        const pathname = src.startsWith("http") ? new URL(src).pathname : src;
        const idx = pathname.indexOf("/_next/");
        if (idx > 0) return pathname.slice(0, idx);
      } catch {
        /* ignore */
      }
    }
  }

  return "";
}
