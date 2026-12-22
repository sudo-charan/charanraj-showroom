import { get } from "@vercel/blob";
import { path } from "../server/storage.js";
export default async function handler(req, res) {
  const id = req.query.id;
  if (req.method !== "GET" || typeof id !== "string" || !/^[a-f0-9-]{36}\.(jpg|webp|png|pdf)$/.test(id))
    return res.status(404).end();
  try {
    const item = await get(path("uploads/" + id), { access: "private" });
    if (!item) return res.status(404).end();
    const ext = id.split(".").pop();
    res.setHeader(
      "Content-Type",
      { pdf: "application/pdf", webp: "image/webp", png: "image/png", jpg: "image/jpeg" }[ext],
    );
    res.setHeader("Content-Disposition", 'inline; filename="' + id + '"');
    res.setHeader("Cache-Control", "public, max-age=86400, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.send(Buffer.from(await new Response(item.stream).arrayBuffer()));
  } catch {
    return res.status(503).end();
  }
}
