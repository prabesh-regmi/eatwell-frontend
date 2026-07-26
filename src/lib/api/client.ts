import { API_BASE_URL } from "@/lib/api/config";
import { useAuthStore } from "@/stores/auth-store";

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(typeof body === "object" && body && "detail" in body ? String((body as { detail: unknown }).detail) : `Request failed (${status})`);
    this.status = status;
    this.body = body;
  }
}

type RequestOptions = RequestInit & {
  auth?: boolean;
  skipRefresh?: boolean;
};

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        useAuthStore.getState().clear();
        return null;
      }
      const data = (await res.json()) as { access_token: string };
      useAuthStore.getState().setSession(data.access_token);
      return data.access_token;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/** Restore access token from HttpOnly refresh cookie (e.g. after page reload). */
export async function restoreSession(): Promise<boolean> {
  const existing = useAuthStore.getState().accessToken;
  if (existing) {
    useAuthStore.getState().setStatus("authenticated");
    return true;
  }
  const token = await refreshAccessToken();
  if (!token) {
    useAuthStore.getState().setStatus("anonymous");
    return false;
  }
  return true;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  // Let the browser set multipart boundary for FormData; only default JSON otherwise.
  if (!headers.has("Content-Type") && options.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  const token = useAuthStore.getState().accessToken;
  if (options.auth !== false && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && options.auth !== false && !options.skipRefresh) {
    const next = await refreshAccessToken();
    if (next) {
      return apiFetch<T>(path, { ...options, skipRefresh: true });
    }
    // Refresh failed — session is cleared; keep throwing the original 401 below.
  }

  if (!res.ok) {
    const text = await res.text();
    let body: unknown = text;
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    } else {
      body = null;
    }
    // Ensure callers that hit 401 without a refresh path still clear local session.
    if (res.status === 401 && options.auth !== false) {
      useAuthStore.getState().clear();
    }
    throw new ApiError(res.status, body);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}
