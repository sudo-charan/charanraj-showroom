import { readFile, writeFile, mkdir } from "node:fs/promises";
import { defaults } from "./content.js";
import { article, escapeHTML } from "./studies.js";
import { studyPath } from "./published.js";
const template = await readFile("dist/case.html", "utf8");
const base = "https://charanraj-showroom.vercel.app";
const sitemap = [base + "/"];
for (const [index, p] of defaults.projects.entries()) {
  const path = studyPath(p.id),
    url = base + path;
  const title = escapeHTML(p.name) + " · Case study by Charanraj M";
  const meta = `<title>${title}</title>
 <link rel="canonical" href="${url}">
 <meta name="description" content="${escapeHTML(p.description)}">
 <meta property="og:title" content="${title}">
 <meta property="og:image" content="${base + p.cover}">
 <meta property="og:url" content="${url}">
 <meta property="og:type" content="article">`;
  const html = template
    .replace(/<title>.*?<\/title>/, () => meta)
    .replace(
      /<main id="article">.*?<\/main>/s,
      () => '<main id="article">' + article(defaults.projects, index) + "</main>",
    );
  if (!html.includes('id="copyStudy"')) throw Error("Invalid study template");
  await mkdir("dist" + path, { recursive: true });
  await writeFile("dist" + path + "index.html", html);
  sitemap.push(url);
}
await writeFile(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    sitemap.map((url) => "<url><loc>" + url + "</loc></url>").join("") +
    "</urlset>",
);

import QRCode from "qrcode";
await QRCode.toFile("dist/assets/contact-qr.png", base + "/", { width: 360, errorCorrectionLevel: "M" });
