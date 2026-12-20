import { allow, update } from "../server/operations.js";
export default async function measure(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    req.headers["sec-fetch-site"] !== "same-origin" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(403).end();
  const { name, value } = req.body || {};
  if (
    !["visit", "view", "download", "LCP", "CLS", "INP"].includes(name) &&
    !(typeof name === "string" && /^project-[a-z0-9-]{1,36}$/.test(name))
  )
    return res.status(400).end();
  try {
    if (!(await allow(req, "measure", 48))) return res.status(429).end();
    await update("counts", {}, (all) => {
      const date = new Date().toISOString().slice(0, 10);
      for (const day of Object.keys(all))
        if (Date.parse(day) < Date.now() - 30 * 86400000) delete all[day];
      const counts = (all[date] ??= {});
      if (Object.keys(counts).length > 35 && !counts[name]) return null;
      if (["LCP", "CLS", "INP"].includes(name)) {
        if (!Number.isFinite(value) || value < 0 || value > 120000) return null;
        const metric = (counts[name] ??= { total: 0, n: 0 });
        metric.total += value;
        metric.n++;
      } else counts[name] = (counts[name] || 0) + 1;
      return all;
    });
    res.status(204).end();
  } catch {
    res.status(503).end();
  }
}
