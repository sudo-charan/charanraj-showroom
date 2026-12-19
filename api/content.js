import { defaults } from "../content.js";
import { read } from "../server/storage.js";
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const { data } = await read("portfolio", defaults);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=60");
    return res.json(data);
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ error: "Storage unavailable" });
  }
}
