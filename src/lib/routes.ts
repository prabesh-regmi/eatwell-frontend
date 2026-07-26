/** Detail href helpers for static export (query `?id=` instead of `[id]` segments). */

export function recipeHref(id: string) {
  return `/recipes/detail?id=${encodeURIComponent(id)}`;
}

export function skillHref(id: string) {
  return `/skills/detail?id=${encodeURIComponent(id)}`;
}

export function tipHref(id: string) {
  return `/tips/detail?id=${encodeURIComponent(id)}`;
}

export function programHref(id: string) {
  return `/admin/programs/detail?id=${encodeURIComponent(id)}`;
}

export function adminRecipeHref(id: string) {
  return `/admin/recipes/detail?id=${encodeURIComponent(id)}`;
}

export function adminSkillHref(id: string) {
  return `/admin/skills/detail?id=${encodeURIComponent(id)}`;
}

export function adminTipHref(id: string) {
  return `/admin/tips/detail?id=${encodeURIComponent(id)}`;
}

export function adminTrashHref(type?: string, id?: string) {
  if (type && id) {
    return `/admin/trash/detail?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`;
  }
  return "/admin/trash";
}

export function adminUploadHref(tab?: "recipe" | "skill" | "tip") {
  if (!tab || tab === "recipe") return "/admin/upload";
  return `/admin/upload?tab=${tab}`;
}
