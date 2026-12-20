import { get } from "@vercel/blob";
import { path } from "../server/storage.js";
export default async function handler(req, res) {
  const id = req.query.id;
  if (
    req.method !== "GET" ||
    typeof id !== "string" ||
    !/^[a-f0-9-]{36}\.(jpg|webp|png|pdf|mp4)$/.test(id)
  )
    return res.status(404).end();
  try {
    const item = await get(path("uploads/" + id), { access: "private" });
    if (!item) return res.status(404).end();
    const ext = id.split(".").pop();
    res.setHeader(
      "Content-Type",
      {
        mp4: "video/mp4",
        pdf: "application/pdf",
        webp: "image/webp",
        png: "image/png",
        jpg: "image/jpeg",
      }[ext],
    );
    res.setHeader("Content-Disposition", 'inline; filename="' + id + '"');
    res.setHeader("Cache-Control", "public, max-age=86400, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const bytes = Buffer.from(await new Response(item.stream).arrayBuffer());
    if (ext === "mp4") {
      res.setHeader("Accept-Ranges", "bytes");
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if (range) {
        const start = Number(range[1]),
          end = Math.min(bytes.length - 1, Number(range[2] || bytes.length - 1));
        if (start > end) {
          res.setHeader("Content-Range", "bytes */" + bytes.length);
          return res.status(416).end();
        }
        res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + bytes.length);
        return res.status(206).send(bytes.subarray(start, end + 1));
      }
    }
    return res.send(bytes);
  } catch {
    return res.status(503).end();
  }
}
