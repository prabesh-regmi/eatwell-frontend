import { describe, expect, it } from "vitest";

import { API_BASE_URL } from "@/lib/api/config";

describe("API_BASE_URL", () => {
  it("defaults to local backend when env unset", () => {
    expect(API_BASE_URL).toMatch(/\/api\/v1$/);
  });
});
