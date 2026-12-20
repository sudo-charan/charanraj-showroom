// Read the same public contribution levels shown on the GitHub profile.
// Only dates and intensity levels cross the API boundary.
export function calendar(html) {
  const byDate = new Map();
  for (const tag of html.matchAll(/<td\b[^>]*>/gi)) {
    const date = tag[0].match(/data-date="(\d{4}-\d\d-\d\d)"/)?.[1];
    const level = tag[0].match(/data-level="([0-4])"/)?.[1];
    if (date && level) byDate.set(date, Number(level));
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).slice(-84);
}
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const result = await fetch("https://github.com/users/sudo-charan/contributions", {
      headers: { "User-Agent": "charanraj-showroom" },
      signal: AbortSignal.timeout(4500),
    });
    if (!result.ok) throw Error();
    const days = calendar(await result.text());
    if (!days.length) throw Error();
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return res.json(days);
  } catch {
    res.setHeader("Cache-Control", "public, s-maxage=120");
    return res.json([]);
  }
}
