/** Parse invite URLs or bare tokens for the login invitation flow. */
export function extractInviteToken(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  try {
    const url = new URL(value, "http://localhost");
    const fromQuery = url.searchParams.get("token");
    if (fromQuery) return fromQuery.trim();
  } catch {
    // not a URL — fall through
  }

  const match = value.match(/[?&]token=([^&#]+)/i);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]).trim();
    } catch {
      return match[1].trim();
    }
  }

  if (/^[A-Za-z0-9_-]{10,}$/.test(value)) return value;

  return null;
}
