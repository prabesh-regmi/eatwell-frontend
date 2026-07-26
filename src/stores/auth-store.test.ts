import { beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "@/stores/auth-store";

describe("useAuthStore", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, status: "bootstrapping" });
  });

  it("starts bootstrapping with null token", () => {
    const s = useAuthStore.getState();
    expect(s.accessToken).toBeNull();
    expect(s.status).toBe("bootstrapping");
  });

  it("setSession authenticates", () => {
    useAuthStore.getState().setSession("tok");
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: "tok",
      status: "authenticated",
    });
  });

  it("setAccessToken null marks anonymous", () => {
    useAuthStore.getState().setAccessToken("x");
    useAuthStore.getState().setAccessToken(null);
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: null,
      status: "anonymous",
    });
  });

  it("clear clears token and status", () => {
    useAuthStore.getState().setSession("tok");
    useAuthStore.getState().clear();
    expect(useAuthStore.getState()).toMatchObject({
      accessToken: null,
      status: "anonymous",
    });
  });

  it("setStatus can override without changing token", () => {
    useAuthStore.getState().setSession("tok");
    useAuthStore.getState().setStatus("bootstrapping");
    expect(useAuthStore.getState().accessToken).toBe("tok");
    expect(useAuthStore.getState().status).toBe("bootstrapping");
  });
});
