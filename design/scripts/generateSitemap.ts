/**
 * Regenerates client/public/sitemap.xml from Firestore products.
 * Run before `vite build` so the sitemap is deployed with hosting.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { initializeApp } from "firebase/app";
import { collection, getDocs, getFirestore } from "firebase/firestore";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

config({ path: path.join(root, ".env.production") });
config({ path: path.join(root, ".env") });

const SITE_URL = (process.env.VITE_SITE_URL || "https://passmartshop.com").replace(/\/$/, "");

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
  console.error("Missing Firebase env (VITE_FIREBASE_*). Skipping sitemap generation.");
  process.exit(1);
}

const staticPaths: { path: string; changefreq: string; priority: string }[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/shop", changefreq: "daily", priority: "0.9" },
  { path: "/home", changefreq: "weekly", priority: "0.9" },
  { path: "/flash-sale", changefreq: "daily", priority: "0.8" },
  { path: "/about", changefreq: "monthly", priority: "0.7" },
  { path: "/contact", changefreq: "monthly", priority: "0.7" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.5" },
  { path: "/terms", changefreq: "yearly", priority: "0.5" },
  { path: "/refund-policy", changefreq: "yearly", priority: "0.5" },
  { path: "/shipping-policy", changefreq: "yearly", priority: "0.5" },
  { path: "/track-order", changefreq: "monthly", priority: "0.6" },
];

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function main() {
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const snap = await getDocs(collection(db, "products"));
  const productIds = snap.docs.filter((d) => d.data().hidden !== true).map((d) => d.id).sort();

  const urls: string[] = [];
  for (const p of staticPaths) {
    urls.push(`  <url>
    <loc>${escapeXml(SITE_URL + p.path)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`);
  }
  for (const id of productIds) {
    urls.push(`  <url>
    <loc>${escapeXml(`${SITE_URL}/product/${id}`)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;

  const out = path.join(root, "client", "public", "sitemap.xml");
  writeFileSync(out, xml, "utf8");
  console.log(`Wrote ${out} (${staticPaths.length + productIds.length} URLs, ${productIds.length} products)`);
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
