import { defaults } from "./content.js";
export async function loadContent() {
  try {
    const res = await fetch("/api/content", { signal: AbortSignal.timeout(3800) });
    if (res.ok) {
      const published = await res.json();
      if (published.projects?.length) return published;
    }
  } catch {
    /* A static build always has a complete local edition. */
  }
  return defaults;
}

export const studyPath = (id, built = defaults.projects) =>
  built.some((p) => p.id === id) ? "/projects/" + id + "/" : "/case.html?id=" + encodeURIComponent(id);
