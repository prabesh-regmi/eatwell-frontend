import { describe, expect, it } from "vitest";

import type { User } from "@/lib/api/types";
import {
  filterNavTree,
  firstNavHref,
  resolveTitle,
  roleBadgeLabel,
} from "@/lib/auth/navigation";

function user(partial: Partial<User> & Pick<User, "role" | "permissions">): User {
  return {
    id: "u1",
    email: "u@example.com",
    first_name: "A",
    last_name: "B",
    phone: null,
    delivery_address: null,
    photo_url: null,
    profile_completed: true,
    sponsor_client_id: null,
    times_visited: 0,
    ...partial,
  };
}

describe("roleBadgeLabel", () => {
  it("maps known roles", () => {
    expect(roleBadgeLabel("ADMIN")).toBe("Administrator");
    expect(roleBadgeLabel("CLIENT")).toBe("Organization");
    expect(roleBadgeLabel("USER")).toBe("Participant");
  });
});

describe("resolveTitle", () => {
  it("returns mapped titles", () => {
    expect(resolveTitle("/recipes")).toEqual({
      title: "Recipes",
      description: "Browse recipes for your role",
    });
    expect(resolveTitle("/admin/trash")).toEqual({
      title: "Trash",
      description: "Restore or permanently delete recipes",
    });
  });

  it("falls back for unknown paths", () => {
    expect(resolveTitle("/unknown/path")).toEqual({ title: "EatWell" });
  });
});

describe("filterNavTree", () => {
  it("returns empty when user is undefined", () => {
    expect(filterNavTree(undefined)).toEqual([]);
  });

  it("shows learn links for participant with content read + engagement", () => {
    const tree = filterNavTree(
      user({
        role: "USER",
        permissions: [
          "home:participant",
          "content:skills_tips.read",
          "engagement:favorites_ratings_notes",
        ],
      }),
    );
    const hrefs = tree.filter((n) => n.kind === "link").map((n) => n.href);
    expect(hrefs).toContain("/");
    expect(hrefs).toContain("/recipes");
    expect(hrefs).toContain("/favorites");
    expect(hrefs).toContain("/skills");
    expect(hrefs).toContain("/tips");
    expect(tree.some((n) => n.kind === "group" && n.id === "manage")).toBe(false);
  });

  it("hides home for non-USER even with home permission", () => {
    const tree = filterNavTree(
      user({ role: "ADMIN", permissions: ["home:participant", "admin:users.manage"] }),
    );
    expect(tree.filter((n) => n.kind === "link").map((n) => n.href)).not.toContain("/");
  });

  it("includes manage group plus upload/invites links for admin with write perms", () => {
    const tree = filterNavTree(
      user({
        role: "ADMIN",
        permissions: [
          "admin:users.manage",
          "admin:clients.manage",
          "admin:programs.manage",
          "admin:recipes.write",
          "admin:skills_tips.write",
          "invites:create",
          "admin:trash",
          "content:skills_tips.read",
        ],
      }),
    );
    const groups = tree.filter((n) => n.kind === "group");
    expect(groups.map((g) => g.id)).toEqual(["manage"]);
    const manage = groups.find((g) => g.id === "manage");
    expect(manage?.kind === "group" && manage.children.map((c) => c.href)).toEqual(
      expect.arrayContaining(["/admin/users", "/admin/programs", "/admin/recipes"]),
    );
    expect(manage?.kind === "group" && manage.children.map((c) => c.href)).not.toContain(
      "/admin/invites",
    );
    const hrefs = tree.filter((n) => n.kind === "link").map((n) => n.href);
    expect(hrefs).toContain("/admin/upload");
    expect(hrefs).toContain("/admin/invites");
    expect(hrefs).toContain("/admin/trash");
    // Invites sits after Upload among ops links
    expect(hrefs.indexOf("/admin/upload")).toBeLessThan(hrefs.indexOf("/admin/invites"));
  });

  it("drops manage group when admin lacks admin:users.manage", () => {
    const tree = filterNavTree(
      user({
        role: "ADMIN",
        permissions: ["admin:recipes.write", "admin:trash"],
      }),
    );
    expect(tree.some((n) => n.kind === "group" && n.id === "manage")).toBe(false);
    expect(tree.some((n) => n.kind === "link" && n.href === "/admin/upload")).toBe(true);
  });
});

describe("firstNavHref", () => {
  it("sends participants to Home", () => {
    expect(
      firstNavHref(
        user({
          role: "USER",
          permissions: ["home:participant", "content:skills_tips.read"],
        }),
      ),
    ).toBe("/");
  });

  it("sends admins and clients to the first sidebar link (Recipes)", () => {
    expect(
      firstNavHref(
        user({
          role: "ADMIN",
          permissions: [
            "admin:users.manage",
            "admin:recipes.write",
            "content:skills_tips.read",
          ],
        }),
      ),
    ).toBe("/recipes");
    expect(
      firstNavHref(
        user({
          role: "CLIENT",
          permissions: ["content:skills_tips.read", "engagement:favorites_ratings_notes"],
        }),
      ),
    ).toBe("/recipes");
  });
});
