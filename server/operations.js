import { createHmac } from "node:crypto";
import { read, save, path } from "./storage.js";
import { check, Invalid, classify } from "./rules.js";
import { defaults } from "../content.js";
export async function update(name, initial, edit) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await read(name, initial);
    const next = edit(structuredClone(row.data));
    if (!next) return null;
    try {
      await save(name, next, row.version);
      return next;
    } catch (e) {
      if (!(e instanceof Invalid) || attempt === 3) throw e;
    }
  }
}
// Only opaque, short-lived counters are stored. Versions protect concurrent writers.
export async function allow(req, scope, max, period = 60000) {
  const source = (
    req.headers["x-vercel-forwarded-for"] ||
    req.headers["x-real-ip"] ||
    "local"
  ).split(",")[0];
  const now = Date.now(),
    slot = Math.floor(now / period);
  const key = createHmac("sha256", process.env.SHOWROOM_ADMIN_KEY || "local")
    .update(scope + slot + source)
    .digest("hex")
    .slice(0, 24);
  return Boolean(
    await update("limits-" + scope + "-" + key[0], {}, (rows) => {
      for (const [k, v] of Object.entries(rows)) if (v.slot !== slot) delete rows[k];
      if ((rows[key]?.n || 0) >= max || Object.keys(rows).length > 2000) return null;
      rows[key] = { slot, n: 1 + (rows[key]?.n || 0) };
      return rows;
    }),
  );
}
export async function cleanUpload(file) {
  const ext = classify(file);
  if (ext === "mp4") return [file, ext];
  if (ext === "pdf") {
    const text = file.toString("latin1");
    check(
      /^%PDF-\d\.\d/.test(text) &&
        /%%EOF\s*$/.test(text) &&
        !/(?:\/JavaScript|\/JS|\/Launch|\/EmbeddedFile|\/OpenAction)\b/i.test(text),
      "Use a plain PDF without active content.",
    );
    return [file, ext];
  }
  try {
    const { default: sharp } = await import("sharp");
    const bytes = await sharp(file, { limitInputPixels: 24000000, failOn: "error" })
      .rotate()
      .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
    check(bytes.length <= 2200000);
    return [bytes, "webp"];
  } catch {
    throw new Invalid("Choose a valid image up to 24 megapixels.");
  }
}
export async function mediaList() {
  const { list } = await import("@vercel/blob");
  const site = await read("portfolio", defaults),
    backups = await read("backup-portfolio", []);
  const referenced = JSON.stringify([site.data, backups.data]);
  const prefix = path("uploads/"),
    results = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 500 });
    for (const blob of page.blobs) {
      const id = blob.pathname.slice(prefix.length);
      if (!/^[a-f0-9-]{36}\.(?:webp|jpg|png|pdf|mp4)$/.test(id)) continue;
      results.push({
        url: "/api/media?id=" + id,
        size: blob.size,
        used: referenced.includes(id),
        created: blob.uploadedAt,
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return results;
}
export async function removeUnused(url) {
  const match = (await mediaList()).find((m) => m.url === url);
  check(
    match && !match.used && new Date(match.created).getTime() < Date.now() - 86400000,
    "Only unused uploads older than one day can be removed.",
  );
  const { del } = await import("@vercel/blob");
  await del(path("uploads/" + url.split("=")[1]));
}
