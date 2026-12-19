import { authorized, check, Invalid, validate, classify } from "../server/rules.js";
import { read, save, upload } from "../server/storage.js";
import { defaults } from "../content.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!authorized(req.headers.authorization, process.env.SHOWROOM_ADMIN_KEY))
    return res.status(401).json({ error: "Check your admin key." });
  try {
    if (req.method === "GET") {
      const [site, inbox] = await Promise.all([read("portfolio", defaults), read("inbox", [])]);
      return res.json({ ...site, messages: inbox.data });
    }
    if (req.method !== "POST") return res.status(405).end();
    check(req.headers["content-type"]?.split(";")[0] === "application/json");
    const { action, version, data } = req.body || {};
    if (action === "publish") {
      check(typeof version === "string");
      const content = validate(data);
      return res.json({ version: await save("portfolio", content, version), data: content });
    }
    if (action === "upload") {
      check(typeof data === "string" && data.length <= 3000000, "Choose a file under 2.2 MB");
      const file = Buffer.from(data, "base64");
      return res.json({ file: await upload(file, classify(file)) });
    }
    if (action === "remove") {
      const inbox = await read("inbox", []);
      const messages = inbox.data.filter((m) => m.id !== data);
      check(messages.length < inbox.data.length, "Message already removed");
      await save("inbox", messages, inbox.version);
      return res.json({ messages });
    }
    throw new Invalid("Unknown action");
  } catch (e) {
    return res
      .status(e instanceof Invalid ? 400 : 503)
      .json({ error: e instanceof Invalid ? e.message : "Storage unavailable. Retry shortly." });
  }
}
