import { TOTP, Secret } from "otpauth";
import { createHash, randomBytes } from "node:crypto";
import { read, save } from "./storage.js";
import { check } from "./rules.js";
const attempts = new Map();
const digest = (value) => createHash("sha256").update(value).digest("hex");
export function limit(req) {
  const ip = req.headers["x-vercel-forwarded-for"] || req.headers["x-real-ip"] || "local";
  const now = Date.now();
  if (attempts.size >= 4096)
    for (const [key, item] of attempts) if (now >= item.until) attempts.delete(key);
  let item = attempts.get(ip);
  if (!item || now >= item.until) {
    if (attempts.size >= 4096) return false;
    item = { until: now + 60000, count: 0 };
    attempts.set(ip, item);
  }
  return ++item.count <= 40;
}
function totp(secret) {
  return new TOTP({ issuer: "Charanraj Gallery", label: "Studio", secret });
}
function verify(secret, token, last = -1) {
  check(typeof token === "string" && /^\d{6}$/.test(token), "Enter your six-digit authenticator code.");
  const now = Date.now(),
    delta = totp(secret).validate({ token, timestamp: now, window: 1 });
  const step = Math.floor(now / 30000) + delta;
  check(delta !== null && step > last, "Invalid or already used code. Try the next code.");
  return step;
}
export async function authenticate(req, res) {
  const auth = await read("two-factor", {});
  const { secret, last, session, expires, recovery = [] } = auth.data;
  const action = req.body?.action;
  if (!secret && action === "begin") {
    const seed = new Secret({ size: 20 }).base32;
    await save("two-factor", { pending: seed, expires: Date.now() + 600000 }, auth.version);
    res.json({ seed, uri: totp(seed).toString() });
    return;
  }
  const enrolled = !secret && action === "confirm";
  if (enrolled) check(auth.data.pending && expires > Date.now(), "Start setup again.");
  if (
    enrolled ||
    (secret &&
      (!session || expires <= Date.now() || digest(req.headers["x-studio-session"] || "") !== session))
  ) {
    const seed = secret || auth.data.pending;
    const token = req.headers["x-studio-code"] || "";
    const recovering = !!secret && recovery.includes(digest(token));
    const step = recovering ? last : verify(seed, token, last);
    if (recovering) await log("Alert · One-time recovery code used");
    const codes = recovering ? recovery.filter((d) => d !== digest(token)) : recovery;
    const key = randomBytes(32).toString("hex");
    await save(
      "two-factor",
      { secret: seed, last: step, recovery: codes, session: digest(key), expires: Date.now() + 1800000 },
      auth.version,
    );
    res.setHeader("X-Studio-Session", key);
    if (enrolled) {
      res.json({ ok: true });
      return;
    }
  }
  if (action === "recovery") {
    check(secret && session && expires > Date.now(), "Sign in with the authenticator first.");
    const step = verify(secret, req.headers["x-studio-code"], last);
    const codes = Array.from({ length: 8 }, () => randomBytes(12).toString("hex"));
    await save("two-factor", { ...auth.data, last: step, recovery: codes.map(digest) }, auth.version);
    await log("Recovery codes regenerated");
    res.json({ codes });
    return;
  }
  if (action === "logout") {
    if (secret) await save("two-factor", { secret, last, recovery }, auth.version);
    res.json({ ok: true });
    return;
  }
  return { enabled: Boolean(secret) };
}
export async function log(action) {
  for (let n = 0; n < 2; n++)
    try {
      const { data, version } = await read("history", []);
      await save("history", [{ action, time: new Date().toISOString() }, ...data.slice(0, 79)], version);
      return;
    } catch {
      if (n) console.warn("Studio history unavailable");
    }
}
export async function backup(key, record) {
  const id = "backup-" + key;
  const { data, version } = await read(id, []);
  await save(id, [{ time: new Date().toISOString(), data: record.data }, ...data.slice(0, 4)], version);
}
export function validatePosts(items) {
  check(Array.isArray(items) && items.length <= 40, "Up to 40 articles.");
  const slugs = new Set();
  return items.map((item) => {
    check(
      item &&
        typeof item.title === "string" &&
        item.title.trim() &&
        item.title.length <= 140 &&
        typeof item.body === "string" &&
        item.body.trim() &&
        item.body.length <= 16000,
      "Add a title and article body.",
    );
    check(
      typeof item.slug === "string" &&
        /^[a-z0-9][a-z0-9-]{0,69}$/.test(item.slug) &&
        !slugs.has(item.slug),
      "Use unique lowercase URL slugs.",
    );
    slugs.add(item.slug);
    check(
      /^\d{4}-\d\d-\d\d$/.test(item.date) && Number.isFinite(Date.parse(item.date)),
      "Use a valid article date.",
    );
    return {
      title: item.title.trim(),
      body: item.body.trim(),
      slug: item.slug,
      date: item.date,
      published: item.published === true,
    };
  });
}
