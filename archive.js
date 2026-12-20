import { ZipWriter, BlobWriter, TextReader, BlobReader } from "@zip.js/zip.js";
export async function archive(password, site, posts) {
  if (password.length < 16) throw Error("Use at least 16 characters for the backup password.");
  const writer = new ZipWriter(new BlobWriter("application/zip"), {
    password,
    encryptionStrength: 3,
    useWebWorkers: false,
    level: 0,
  });
  const json = JSON.stringify({ portfolio: site, articles: posts }, null, 2);
  await writer.add("portfolio.json", new TextReader(json));
  const assets = [...new Set(json.match(/\/api\/media\?id=[a-f0-9-]{36}\.(?:webp|png|jpg|pdf)/g) || [])];
  for (const url of assets) {
    const res = await fetch(url);
    if (!res.ok) throw Error("Could not include all media. Retry later.");
    await writer.add("media/" + url.split("=")[1], new BlobReader(await res.blob()));
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await writer.close());
  link.download = "portfolio-" + new Date().toISOString().slice(0, 10) + ".zip";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
