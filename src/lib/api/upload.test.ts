import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { uploadFile } from "@/lib/api/upload";
import { useAuthStore } from "@/stores/auth-store";

describe("uploadFile", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, status: "anonymous" });
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("posts FormData with bearer token and returns key/url", async () => {
    useAuthStore.getState().setSession("tok");
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          key: "users/1/a.png",
          url: "/api/v1/files/users/1/a.png",
          content_type: "image/png",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const file = new File([new Uint8Array([1, 2, 3])], "a.png", {
      type: "image/png",
    });
    await expect(uploadFile(file)).resolves.toEqual({
      key: "users/1/a.png",
      url: "/api/v1/files/users/1/a.png",
      content_type: "image/png",
    });
    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    expect((init as RequestInit).method).toBe("POST");
    expect((init as RequestInit).body).toBeInstanceOf(FormData);
    expect(
      new Headers((init as RequestInit).headers).get("Authorization"),
    ).toBe("Bearer tok");
    // Browser must set multipart boundary — do not force application/json.
    expect(new Headers((init as RequestInit).headers).get("Content-Type")).toBeNull();
  });

  it("throws ApiError when upload fails", async () => {
    useAuthStore.getState().setSession("tok");
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: "too big" }), {
        status: 413,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const file = new File([new Uint8Array([1])], "a.bin");
    await expect(uploadFile(file)).rejects.toMatchObject({
      status: 413,
      message: "too big",
    });
  });

  it("refreshes and retries upload after 401", async () => {
    useAuthStore.getState().setSession("stale");
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Invalid token", code: "http_error" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "fresh" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            key: "users/1/b.png",
            url: "/api/v1/files/users/1/b.png",
            content_type: "image/png",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const file = new File([new Uint8Array([1])], "b.png", { type: "image/png" });
    await expect(uploadFile(file)).resolves.toMatchObject({ key: "users/1/b.png" });
    expect(useAuthStore.getState().accessToken).toBe("fresh");
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(3);
  });

  it("clears session when refresh fails after upload 401", async () => {
    useAuthStore.getState().setSession("stale");
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Invalid token", code: "http_error" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response("", { status: 401 }));

    const file = new File([new Uint8Array([1])], "c.png", { type: "image/png" });
    await expect(uploadFile(file)).rejects.toMatchObject({
      status: 401,
      message: "Invalid token",
    });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().status).toBe("anonymous");
  });
});
