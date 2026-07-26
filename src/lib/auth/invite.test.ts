import { describe, expect, it } from "vitest";

import { extractInviteToken } from "@/lib/auth/invite";

describe("extractInviteToken", () => {
  it("returns null for empty or whitespace", () => {
    expect(extractInviteToken("")).toBeNull();
    expect(extractInviteToken("   ")).toBeNull();
  });

  it("extracts token from absolute invite URL", () => {
    expect(
      extractInviteToken("https://eatwell.example/invite?token=abc_DEF-123456"),
    ).toBe("abc_DEF-123456");
  });

  it("extracts token from path-style invite URL", () => {
    expect(extractInviteToken("/invite?token=pathToken99")).toBe("pathToken99");
  });

  it("extracts token when other query params exist", () => {
    expect(extractInviteToken("https://x.test/invite?foo=1&token=zz99token&bar=2")).toBe(
      "zz99token",
    );
  });

  it("decodes URI-encoded tokens from regex fallback", () => {
    expect(extractInviteToken("?token=hello%2Bworld")).toBe("hello+world");
  });

  it("accepts bare tokens of sufficient length", () => {
    expect(extractInviteToken("plainToken12")).toBe("plainToken12");
    expect(extractInviteToken("abcdefghij")).toBe("abcdefghij");
  });

  it("rejects short bare strings and junk", () => {
    expect(extractInviteToken("short")).toBeNull();
    expect(extractInviteToken("has spaces here")).toBeNull();
    expect(extractInviteToken("bad!token!!")).toBeNull();
  });

  it("trims surrounding whitespace on bare tokens", () => {
    expect(extractInviteToken("  bareToken99  ")).toBe("bareToken99");
  });
});
