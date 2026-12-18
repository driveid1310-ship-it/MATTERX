export interface LocalRecentMaterial {
  slug: string;
  name: string;
  category: string;
  category_name: string;
  chemical_formula: string | null;
  viewed_at: string;
}

const RECENT_KEY = "matterx_recent_materials";

export function getLocalRecentMaterials(): LocalRecentMaterial[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushLocalRecentMaterial(item: Omit<LocalRecentMaterial, "viewed_at">): void {
  if (typeof window === "undefined") return;
  const current = getLocalRecentMaterials().filter((m) => m.slug !== item.slug);
  const next: LocalRecentMaterial[] = [
    { ...item, viewed_at: new Date().toISOString() },
    ...current,
  ].slice(0, 8);
  window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}
