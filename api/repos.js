// Only public repository metadata. Keep the project descriptions available offline.
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const result = await fetch("https://api.github.com/users/sudo-charan/repos?per_page=100", {
      headers: { "User-Agent": "charanraj-showroom" },
      signal: AbortSignal.timeout(3500),
    });
    if (!result.ok) throw Error();
    const repos = (await result.json()).map(
      ({ name, language, pushed_at, stargazers_count, forks_count }) => ({
        name,
        language,
        pushed_at,
        stars: stargazers_count,
        forks: forks_count,
      }),
    );
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return res.json(repos);
  } catch {
    res.setHeader("Cache-Control", "public, s-maxage=120");
    return res.json([]);
  }
}
