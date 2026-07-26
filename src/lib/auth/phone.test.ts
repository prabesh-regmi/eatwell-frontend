import { afterEach, describe, expect, it, vi } from "vitest";

import {
  countryFromLocale,
  countryFromTimezone,
  detectDefaultPhoneCountry,
  normalizePhoneForInput,
  syncDefaultPhoneCountry,
} from "@/lib/auth/phone";

describe("normalizePhoneForInput", () => {
  it("returns empty for blank input", () => {
    expect(normalizePhoneForInput(null)).toBe("");
    expect(normalizePhoneForInput("  ")).toBe("");
  });

  it("keeps valid E.164 numbers", () => {
    expect(normalizePhoneForInput("+14155552671", "US")).toBe("+14155552671");
  });

  it("converts legacy national numbers using default country", () => {
    expect(normalizePhoneForInput("415-555-2671", "US")).toBe("+14155552671");
  });
});

describe("country detection helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reads region from navigator.language", () => {
    vi.stubGlobal("navigator", {
      language: "en-NP",
      languages: ["en-NP"],
    });
    expect(countryFromLocale()).toBe("NP");
    expect(syncDefaultPhoneCountry()).toBe("NP");
  });

  it("maps Kathmandu timezone to NP", () => {
    vi.stubGlobal("Intl", {
      DateTimeFormat: () => ({
        resolvedOptions: () => ({ timeZone: "Asia/Kathmandu" }),
      }),
    });
    expect(countryFromTimezone()).toBe("NP");
  });

  it("uses IP country when geo lookup succeeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ country: "CA" }),
      }),
    );
    await expect(detectDefaultPhoneCountry()).resolves.toBe("CA");
  });
});
