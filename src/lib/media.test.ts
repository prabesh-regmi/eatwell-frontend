import { describe, expect, it } from "vitest";

import { isPdfAsset, mediaUrl } from "@/lib/media";

describe("mediaUrl", () => {
  it("returns null for empty input", () => {
    expect(mediaUrl(null)).toBeNull();
    expect(mediaUrl(undefined)).toBeNull();
    expect(mediaUrl("")).toBeNull();
  });

  it("passes through absolute URLs", () => {
    expect(mediaUrl("https://cdn.example/x.png")).toBe("https://cdn.example/x.png");
    expect(mediaUrl("http://localhost/x.png")).toBe("http://localhost/x.png");
  });

  it("prefixes API origin for absolute paths", () => {
    expect(mediaUrl("/api/v1/files/a.png")).toBe(
      "http://localhost:8000/api/v1/files/a.png",
    );
  });

  it("builds files URL for storage keys", () => {
    expect(mediaUrl("users/1/a.png")).toBe(
      "http://localhost:8000/api/v1/files/users/1/a.png",
    );
  });
});

describe("isPdfAsset", () => {
  it("detects PDF from content type", () => {
    expect(isPdfAsset("application/pdf", "x.png")).toBe(true);
  });

  it("detects PDF from extension", () => {
    expect(isPdfAsset(null, "migrated/foo.pdf")).toBe(true);
    expect(isPdfAsset(null, "migrated/foo.PDF?x=1")).toBe(true);
  });

  it("returns false for images", () => {
    expect(isPdfAsset("image/png", "x.png")).toBe(false);
    expect(isPdfAsset(null, "x.jpg")).toBe(false);
  });
});
