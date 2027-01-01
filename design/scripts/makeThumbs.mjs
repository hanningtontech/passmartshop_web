/**
 * Makes the small WebP versions (480 and 1000 px) of product and category pictures that do not have them yet.
 * Pictures added in the admin get theirs automatically.
 * Run: node scripts/makeThumbs.mjs <folder with server/.env of the upload service> <folder with node_modules/sharp> <urls.txt>
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const [envDir, sharpDir, list] = process.argv.slice(2);
const sharp = createRequire(sharpDir + "/package.json")("sharp");
const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
const env = Object.fromEntries(readFileSync(envDir + "/.env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const s3 = new S3Client({ region: env.B2_REGION, endpoint: `https://s3.${env.B2_REGION}.backblazeb2.com`, forcePathStyle: true, credentials: { accessKeyId: env.B2_KEY_ID, secretAccessKey: env.B2_APPLICATION_KEY }, requestChecksumCalculation: "WHEN_REQUIRED" });
const urls = readFileSync(list, "utf8").split(/\r?\n/).filter((u) => u.includes(`${env.B2_BUCKET_NAME}.s3.`));
let made = 0, skipped = 0, failed = 0, before = 0, after = 0;
async function one(url) {
  const key = decodeURIComponent(new URL(url).pathname.slice(1));
  const small = (w) => `thumbs/${w}/${key}.webp`;
  try {
    if ((await fetch(new URL("/" + small(480), url), { method: "HEAD" })).ok) { skipped++; return; }
    const source = Buffer.from(await (await fetch(url)).arrayBuffer());
    before += source.length;
    for (const w of [1000, 480]) {
      const body = await sharp(source).rotate().resize({ width: w, height: w, fit: "inside", withoutEnlargement: true }).webp({ quality: w === 480 ? 76 : 80 }).toBuffer();
      if (w === 480) after += body.length;
      await s3.send(new PutObjectCommand({ Bucket: env.B2_BUCKET_NAME, Key: small(w), Body: body, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }));
    }
    made++;
  } catch (e) { failed++; console.log("failed", key, e.message); }
}
const queue = [...urls];
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await one(queue.shift()); }));
console.log({ pictures: urls.length, made, skipped, failed, beforeKB: Math.round(before / 1024), afterKB: Math.round(after / 1024) });
