import { read } from "../server/storage.js";
import { initialPosts } from "../articles.js";
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const { data } = await read("articles", initialPosts);
    res.setHeader("Cache-Control", "public, s-maxage=30");
    res.json(data.filter((p) => p.published === true));
  } catch {
    res.status(503).json({ error: "Blog unavailable" });
  }
}
