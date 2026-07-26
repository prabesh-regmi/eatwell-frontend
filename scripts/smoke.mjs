import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "src/app");

const expected = [
  "page.tsx",
  "login/page.tsx",
  "invite/page.tsx",
  "forgot-password/page.tsx",
  "reset-password/page.tsx",
  "complete-profile/page.tsx",
  "profile/page.tsx",
  "survey/page.tsx",
  "recipes/page.tsx",
  "recipes/detail/page.tsx",
  "favorites/page.tsx",
  "skills/page.tsx",
  "skills/detail/page.tsx",
  "tips/page.tsx",
  "tips/detail/page.tsx",
  "admin/page.tsx",
  "admin/users/page.tsx",
  "admin/clients/page.tsx",
  "admin/programs/page.tsx",
  "admin/programs/detail/page.tsx",
  "admin/recipes/page.tsx",
  "admin/skills/page.tsx",
  "admin/tips/page.tsx",
  "admin/invites/page.tsx",
  "admin/upload/page.tsx",
  "admin/upload/recipe/page.tsx",
  "admin/upload/skill/page.tsx",
  "admin/upload/tip/page.tsx",
  "admin/trash/page.tsx",
];

for (const rel of expected) {
  const full = path.join(root, rel);
  assert.ok(existsSync(full), `missing route file: ${rel}`);
}

assert.ok(existsSync(path.join(process.cwd(), "src/components/layout/app-shell.tsx")));
assert.ok(existsSync(path.join(process.cwd(), "src/components/layout/app-sidebar.tsx")));
assert.ok(existsSync(path.join(process.cwd(), "src/components/layout/app-header.tsx")));
assert.ok(existsSync(path.join(process.cwd(), "src/components/recipes/recipe-card.tsx")));
assert.ok(existsSync(path.join(process.cwd(), "src/lib/api/client.ts")));
assert.ok(existsSync(path.join(process.cwd(), "src/lib/api/types.ts")));
assert.ok(existsSync(path.join(process.cwd(), "src/stores/auth-store.ts")));

console.log("Frontend smoke OK — routes present:", expected.length);
console.log("App tree roots:", readdirSync(root).join(", "));
