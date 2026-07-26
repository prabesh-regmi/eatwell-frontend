import { describe, expect, it } from "vitest";

import { hasAnyPermission, hasPermission } from "@/lib/auth/permissions";

describe("hasPermission", () => {
  it("returns true when permission is present", () => {
    expect(hasPermission(["a", "b"], "b")).toBe(true);
  });

  it("returns false when missing or empty", () => {
    expect(hasPermission(["a"], "b")).toBe(false);
    expect(hasPermission([], "a")).toBe(false);
  });
});

describe("hasAnyPermission", () => {
  it("returns true if any required permission matches", () => {
    expect(hasAnyPermission(["x", "y"], ["a", "y"])).toBe(true);
  });

  it("returns false when none match", () => {
    expect(hasAnyPermission(["x"], ["a", "b"])).toBe(false);
    expect(hasAnyPermission([], ["a"])).toBe(false);
    expect(hasAnyPermission(["x"], [])).toBe(false);
  });
});
