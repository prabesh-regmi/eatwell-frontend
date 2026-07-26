import { describe, expect, it } from "vitest";

import { formatAdminDate, formatAdminDateTime } from "@/lib/format-date";

describe("formatAdminDate", () => {
  it("returns em dash for invalid ISO", () => {
    expect(formatAdminDate("not-a-date")).toBe("—");
  });

  it("formats a valid date", () => {
    const out = formatAdminDate("2026-01-05T12:00:00Z");
    expect(out).not.toBe("—");
    expect(out).toMatch(/2026/);
  });
});

describe("formatAdminDateTime", () => {
  it("returns em dash for invalid ISO", () => {
    expect(formatAdminDateTime("nope")).toBe("—");
  });

  it("formats a valid datetime", () => {
    const out = formatAdminDateTime("2026-01-05T15:45:00Z");
    expect(out).not.toBe("—");
    expect(out).toMatch(/2026/);
  });
});
