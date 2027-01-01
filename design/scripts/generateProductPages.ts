/**
 * After vite build, writes static HTML shells for each product so crawlers
 * and social bots see product-specific title/description/canonical/JSON-LD
 * without waiting for JS. Each page also boots the SPA for real users.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { initializeApp } from "firebase/app";
import { collection, doc as ref, getDoc, getDocs, getFirestore } from "firebase/firestore";
import { getPricing } from "../client/src/lib/pricing";
import { cleanSettings, flashRunning, kenyaTime, type StoreSettings } from "../client/src/lib/storeSettings";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

config({ path: path.join(root, ".env.production") });
config({ path: path.join(root, ".env") });

const SITE_URL = (process.env.VITE_SITE_URL || "https://passmartshop.com").replace(/\/$/, "");
const DIST_PUBLIC = path.join(root, "dist", "public");
const OUT_DIR = path.join(DIST_PUBLIC, "product");

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function firstImage(data: Record<string, unknown>): string {
  const asUrl = (v: unknown): string | null => {
    if (typeof v === "string" && /^https?:\/\//i.test(v)) return v;
    if (v && typeof v === "object" && "url" in v && typeof (v as { url: unknown }).url === "string") {
      const u = (v as { url: string }).url;
      if (/^https?:\/\//i.test(u)) return u;
    }
    return null;
  };

  for (const key of ["imageUrls", "images", "photos", "gallery"] as const) {
    const arr = data[key];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        const u = asUrl(item);
        if (u) return u;
      }
    }
  }
  for (const key of ["primaryImageUrl", "imageUrl", "image", "thumbnail", "mainImage"] as const) {
    const u = asUrl(data[key]);
    if (u) return u;
  }

  // Variants often hold the real gallery
  const subs = data.subProducts;
  if (Array.isArray(subs)) {
    for (const sp of subs) {
      if (!sp || typeof sp !== "object") continue;
      const rec = sp as Record<string, unknown>;
      if (Array.isArray(rec.images)) {
        for (const item of rec.images) {
          const u = asUrl(item);
          if (u) return u;
        }
      }
      const u = asUrl(rec.primaryImageUrl) || asUrl(rec.imageUrl);
      if (u) return u;
    }
  }

  return `${SITE_URL}/og-default.jpg`;
}

/** Pull hashed asset tags from the built index.html so product pages boot the same SPA. */
function getSpaAssetTags(): string {
  const indexPath = path.join(DIST_PUBLIC, "index.html");
  const indexHtml = readFileSync(indexPath, "utf8");
  const tags: string[] = [];
  const linkRe = /<link[^>]+href="(\/assets\/[^"]+)"[^>]*>/g;
  const scriptRe = /<script[^>]+src="(\/assets\/[^"]+)"[^>]*><\/script>/g;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(indexHtml))) {
    if (m[0].includes("stylesheet") || m[1].endsWith(".css")) {
      tags.push(`  <link rel="stylesheet" crossorigin href="${m[1]}">`);
    }
  }
  while ((m = scriptRe.exec(indexHtml))) {
    tags.push(`  <script type="module" crossorigin src="${m[1]}"><\/script>`);
  }
  if (tags.length === 0) {
    throw new Error("Could not find built /assets references in dist/public/index.html");
  }
  return tags.join("\n");
}

function buildHtml(id: string, data: Record<string, unknown>, spaAssets: string, settings: StoreSettings) {
  const name = String(data.name || data.title || "Product");
  const rawDesc = String(data.description || data.shortDescription || `${name} – shop at Passmartshop Kenya.`);
  const description = rawDesc.replace(/\s+/g, " ").trim().slice(0, 300);
  const image = firstImage(data);
  // The same price as in the shop; a flash price says until when it counts.
  const { price, flash } = getPricing(data as never, null, flashRunning(settings.flash));
  const inStock = data.inStock !== false;
  const url = `${SITE_URL}/product/${id}`;

  const productLd: Record<string, unknown> = {
    "@type": "Product",
    name,
    description,
    image,
    url,
    brand: { "@type": "Brand", name: "Passmartshop" },
  };
  if (price > 0) {
    productLd.offers = {
      "@type": "Offer",
      url,
      priceCurrency: "KES",
      price: String(price),
      availability: `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`,
      ...(flash && settings.flash.end ? { priceValidUntil: new Date(kenyaTime(settings.flash.end)).toISOString() } : {}),
    };
  }

  const breadcrumbLd = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
      { "@type": "ListItem", position: 3, name, item: url },
    ],
  };

  const graphLd = {
    "@context": "https://schema.org",
    "@graph": [productLd, breadcrumbLd],
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(name)} | Passmartshop</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(url)}" />
  <meta name="robots" content="index, follow" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Passmartshop" />
  <meta property="og:url" content="${escapeHtml(url)}" />
  <meta property="og:title" content="${escapeHtml(name)} | Passmartshop" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(name)} | Passmartshop" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
  <script type="application/ld+json">${JSON.stringify(graphLd).replace(/</g, "\\u003c")}</script>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
${spaAssets}
</head>
<body>
  <div id="root">
    <main style="font-family:system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;color:#111;line-height:1.5">
      <nav aria-label="Breadcrumb" style="font-size:0.875rem;margin-bottom:1rem">
        <a href="/">Home</a> › <a href="/shop">Shop</a> › <span>${escapeHtml(name)}</span>
      </nav>
      <h1>${escapeHtml(name)}</h1>
      <p>${escapeHtml(description)}</p>
      <p><a href="/product/${escapeHtml(id)}">View product</a> · <a href="/shop">Shop all</a> · <a href="/">Home</a></p>
    </main>
  </div>
</body>
</html>
`;
}

async function main() {
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    console.error("Missing Firebase env. Skipping product page generation.");
    process.exit(1);
  }

  const spaAssets = getSpaAssetTags();
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const snap = await getDocs(collection(db, "products"));

  mkdirSync(OUT_DIR, { recursive: true });
  let count = 0;
  // Until the admin saves a design for the first time there are only the built-in settings.
  const saved = await getDoc(ref(db, "settings", "shop")).catch(() => null);
  const settings = cleanSettings(saved?.data()?.value);
  for (const doc of snap.docs) {
    if (doc.data().hidden === true) continue;
    const dir = path.join(OUT_DIR, doc.id);
    mkdirSync(dir, { recursive: true });
    const html = buildHtml(doc.id, doc.data() as Record<string, unknown>, spaAssets, settings);
    writeFileSync(path.join(dir, "index.html"), html, "utf8");
    count++;
  }
  console.log(`Wrote ${count} product HTML shells to ${OUT_DIR}`);
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
