import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, apiFetch, restoreSession } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth-store";

describe("ApiError", () => {
  it("uses detail string from body when present", () => {
    const err = new ApiError(400, { detail: "Bad input" });
    expect(err.message).toBe("Bad input");
    expect(err.status).toBe(400);
    expect(err.body).toEqual({ detail: "Bad input" });
  });

  it("falls back to status message", () => {
    const err = new ApiError(500, { foo: 1 });
    expect(err.message).toBe("Request failed (500)");
  });
});

describe("apiFetch / restoreSession", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, status: "anonymous" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("unexpected fetch");
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("restoreSession returns true when token already present", async () => {
    useAuthStore.getState().setSession("existing");
    await expect(restoreSession()).resolves.toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("restoreSession refreshes from cookie when anonymous", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ access_token: "refreshed" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    await expect(restoreSession()).resolves.toBe(true);
    expect(useAuthStore.getState().accessToken).toBe("refreshed");
  });

  it("restoreSession returns false when refresh fails", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("", { status: 401 }));
    await expect(restoreSession()).resolves.toBe(false);
    expect(useAuthStore.getState().status).toBe("anonymous");
  });

  it("apiFetch attaches bearer token and returns JSON", async () => {
    useAuthStore.getState().setSession("access");
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    await expect(apiFetch<{ ok: boolean }>("/ping")).resolves.toEqual({ ok: true });
    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    const headers = new Headers((init as RequestInit).headers);
    expect(headers.get("Authorization")).toBe("Bearer access");
  });

  it("apiFetch throws ApiError on non-ok", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: "Nope" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }),
    );
    await expect(apiFetch("/denied")).rejects.toMatchObject({
      status: 403,
      message: "Nope",
    });
  });

  it("apiFetch returns undefined for 204", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(apiFetch("/gone")).resolves.toBeUndefined();
  });

  it("apiFetch retries once after 401 refresh", async () => {
    useAuthStore.getState().setSession("stale");
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response("", { status: 401 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "fresh" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: 1 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    await expect(apiFetch<{ data: number }>("/secure")).resolves.toEqual({ data: 1 });
    expect(useAuthStore.getState().accessToken).toBe("fresh");
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(3);
  });

  it("apiFetch clears session when refresh fails after 401", async () => {
    useAuthStore.getState().setSession("stale");
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response("", { status: 401 }))
      .mockResolvedValueOnce(new Response("", { status: 401 }));

    await expect(apiFetch("/secure")).rejects.toMatchObject({ status: 401 });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().status).toBe("anonymous");
  });

  it("apiFetch uses non-JSON error body when JSON parse fails", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response("plain failure", {
        status: 502,
        headers: { "Content-Type": "text/plain" },
      }),
    );
    await expect(apiFetch("/broken")).rejects.toMatchObject({
      status: 502,
      body: "plain failure",
    });
  });

  it("apiFetch does not refresh when auth is false", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("", { status: 401 }));
    await expect(apiFetch("/auth/login", { auth: false })).rejects.toMatchObject({
      status: 401,
    });
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });
});
