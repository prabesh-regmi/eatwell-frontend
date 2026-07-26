import { describe, expect, it } from "vitest";

import { programHref, recipeHref, skillHref, tipHref } from "@/lib/routes";

describe("detail href helpers", () => {
  it("builds recipe href with encoded id", () => {
    expect(recipeHref("abc")).toBe("/recipes/detail?id=abc");
    expect(recipeHref("a b/c")).toBe("/recipes/detail?id=a%20b%2Fc");
  });

  it("builds skill and tip hrefs", () => {
    expect(skillHref("s1")).toBe("/skills/detail?id=s1");
    expect(tipHref("t1")).toBe("/tips/detail?id=t1");
  });

  it("builds program admin href", () => {
    expect(programHref("p-9")).toBe("/admin/programs/detail?id=p-9");
  });
});
