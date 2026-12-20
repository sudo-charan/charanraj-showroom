import { allow, cleanUpload, mediaList, removeUnused } from "../server/operations.js";
import { initialPosts } from "../articles.js";
import { limit, authenticate, log, backup, validatePosts } from "../server/studio.js";
import { authorized, check, Invalid, validate, classify } from "../server/rules.js";
import { read, save, upload } from "../server/storage.js";
import { defaults } from "../content.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!limit(req)) return res.status(429).json({ error: "Wait one minute and try again." });
  if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")
    return res.status(403).end();
  try {
    const valid = authorized(req.headers.authorization, process.env.SHOWROOM_ADMIN_KEY);
    if (!valid) {
      if (req.headers.authorization) {
        if (!(await allow(req, "failures", 6, 300000)))
          return res.status(429).json({ error: "Too many attempts. Wait five minutes." });
        await log("Alert · Failed admin sign-in");
      }
      return res.status(401).json({ error: "Check your admin key." });
    }
    if (!(await allow(req, "studio", 40)))
      return res.status(429).json({ error: "Slow down and retry." });
    if (req.headers["x-studio-code"] && !(await allow(req, "codes", 8, 300000)))
      return res.status(429).json({ error: "Wait before trying another code." });
    if (req.method === "POST") check(req.headers["content-type"]?.split(";")[0] === "application/json");
    const auth = await authenticate(req, res).catch(async (e) => {
      if (e instanceof Invalid && req.headers["x-studio-code"])
        await log("Alert · Invalid authenticator or recovery code");
      throw e;
    });
    if (!auth) return;
    if (req.method === "GET") {
      await log("Dashboard opened");
      const [site, inbox] = await Promise.all([read("portfolio", defaults), read("inbox", [])]);
      const history = await read("history", []);
      return res.json({ ...site, messages: inbox.data, twoFactor: auth.enabled, history: history.data });
    }
    if (req.method !== "POST") return res.status(405).end();
    check(req.headers["content-type"]?.split(";")[0] === "application/json");
    const { action, version, data } = req.body || {};
    if (action === "analytics") return res.json((await read("counts", {})).data);
    if (action === "library") return res.json(await mediaList());
    if (action === "cleanup") {
      await removeUnused(data);
      await log("Unused upload removed");
      return res.json({ ok: true });
    }
    if (action === "message") {
      const row = await read("inbox", []),
        m = row.data.find((m) => m.id === data?.id);
      check(m && ["archive", "restore", "read", "unread"].includes(data.mode));
      if (["archive", "restore"].includes(data.mode)) m.archived = data.mode === "archive";
      else m.read = data.mode === "read";
      await save("inbox", row.data, row.version);
      return res.json({ messages: row.data });
    }
    if (action === "blog") return res.json(await read("articles", initialPosts));
    if (action === "backups") {
      check(["portfolio", "articles"].includes(data));
      return res.json((await read("backup-" + data, [])).data);
    }
    if (action === "saveBlog") {
      const entries = validatePosts(data);
      const current = await read("articles", initialPosts);
      check(current.version === version, "Blog changed. Reload first.");
      await backup("articles", current);
      const updated = await save("articles", entries, version);
      await log("Blog saved");
      return res.json({ data: entries, version: updated });
    }
    if (action === "publish") {
      check(typeof version === "string");
      const content = validate(data);
      const current = await read("portfolio", defaults);
      check(current.version === version, "Content changed. Reload before saving again.");
      await backup("portfolio", current);
      const updated = await save("portfolio", content, version);
      await log("Portfolio published");
      return res.json({ version: updated, data: content });
    }
    if (action === "upload") {
      check(typeof data === "string" && data.length <= 3000000, "Choose a file under 2.2 MB");
      const file = Buffer.from(data, "base64");
      const path = await upload(...(await cleanUpload(file)));
      await log("File uploaded");
      return res.json({ file: path });
    }
    if (action === "remove") {
      const inbox = await read("inbox", []);
      const messages = inbox.data.filter((m) => m.id !== data);
      check(messages.length < inbox.data.length, "Message already removed");
      await save("inbox", messages, inbox.version);
      await log("Message removed");
      return res.json({ messages });
    }
    throw new Invalid("Unknown action");
  } catch (e) {
    return res
      .status(e instanceof Invalid ? 400 : 503)
      .json({ error: e instanceof Invalid ? e.message : "Storage unavailable. Retry shortly." });
  }
}
