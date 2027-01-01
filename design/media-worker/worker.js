/**
 * Picture uploads for the admin: checks the Firebase admin login, then stores the file in Backblaze B2.
 *
 * POST /upload?folder=products|ads|categories&name=photo.jpg      body: picture  -> { publicUrl, key }
 * POST /upload?thumb=480|1000&for=<key of the picture>            body: webp     -> { publicUrl, key }
 */
const ORIGINS = ["https://passmartshop.com", "https://www.passmartshop.com", "https://passmartshop.web.app"];
const FOLDERS = ["products", "ads", "categories"];
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const MAX_BYTES = 12 * 1024 * 1024;
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (data) => hex(await crypto.subtle.digest("SHA-256", typeof data === "string" ? enc.encode(data) : data));

async function hmac(key, text) {
  const k = await crypto.subtle.importKey("raw", typeof key === "string" ? enc.encode(key) : key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(text));
}

const fromB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function isAdmin(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const head = JSON.parse(new TextDecoder().decode(fromB64(parts[0])));
    const body = JSON.parse(new TextDecoder().decode(fromB64(parts[1])));
    if (head.alg !== "RS256") return false;
    const { keys } = await (await fetch(JWKS, { cf: { cacheTtl: 3600 } })).json();
    const jwk = keys.find((k) => k.kid === head.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const good = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, fromB64(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
    const now = Date.now() / 1000;
    return good && body.aud === env.FIREBASE_PROJECT && body.iss === `https://securetoken.google.com/${env.FIREBASE_PROJECT}` &&
      body.exp > now && body.iat < now + 300 && Boolean(body.sub) && body.role === "admin";
  } catch {
    return false;
  }
}

async function putToB2(env, key, bytes, type) {
  const host = `s3.${env.B2_REGION}.backblazeb2.com`;
  const path = `/${env.B2_BUCKET_NAME}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = stamp.slice(0, 8);
  const hash = await sha256(bytes);
  const headers = { "cache-control": "public, max-age=31536000, immutable", "content-type": type, host, "x-amz-content-sha256": hash, "x-amz-date": stamp };
  const names = Object.keys(headers).sort();
  const signed = names.join(";");
  const canonical = ["PUT", path, "", ...names.map((n) => `${n}:${headers[n]}`), "", signed, hash].join("\n");
  const scope = `${day}/${env.B2_REGION}/s3/aws4_request`;
  let k = await hmac(`AWS4${env.B2_APPLICATION_KEY}`, day);
  for (const part of [env.B2_REGION, "s3", "aws4_request"]) k = await hmac(k, part);
  const signature = hex(await hmac(k, ["AWS4-HMAC-SHA256", stamp, scope, await sha256(canonical)].join("\n")));
  const { host: _host, ...send } = headers;
  return fetch(`https://${host}${path}`, {
    method: "PUT",
    body: bytes,
    headers: { ...send, Authorization: `AWS4-HMAC-SHA256 Credential=${env.B2_KEY_ID}/${scope}, SignedHeaders=${signed}, Signature=${signature}` },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    };
    const reply = (status, data) => Response.json(data, { status, headers: cors });
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/health") return reply(200, { ok: true, ready: Boolean(env.B2_KEY_ID && env.B2_APPLICATION_KEY) });
    if (request.method !== "POST" || url.pathname !== "/upload") return reply(404, { error: "Not found" });
    if (!(await isAdmin(request, env))) return reply(401, { error: "Please sign in to the admin again." });

    const type = (request.headers.get("Content-Type") || "").split(";")[0].toLowerCase();
    if (!TYPES.includes(type)) return reply(415, { error: "Use a JPG, PNG, WebP, GIF or AVIF picture." });
    const bytes = await request.arrayBuffer();
    if (!bytes.byteLength) return reply(400, { error: "The picture is empty." });
    if (bytes.byteLength > MAX_BYTES) return reply(413, { error: "The picture is larger than 12 MB." });

    let key;
    const thumb = url.searchParams.get("thumb");
    if (thumb) {
      const source = url.searchParams.get("for") || "";
      if (!["480", "1000"].includes(thumb) || !/^(products|ads|categories)\/[A-Za-z0-9._-]+$/.test(source) || type !== "image/webp") {
        return reply(400, { error: "Wrong small picture." });
      }
      key = `thumbs/${thumb}/${source}.webp`;
    } else {
      const folder = url.searchParams.get("folder") || "products";
      if (!FOLDERS.includes(folder)) return reply(400, { error: "Unknown folder." });
      const name = (url.searchParams.get("name") || "picture").replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
      key = `${folder}/${Date.now()}-${name}`;
    }

    const stored = await putToB2(env, key, bytes, type);
    if (!stored.ok) {
      console.error("B2", stored.status, await stored.text());
      return reply(502, { error: "The picture could not be stored. Please try again." });
    }
    return reply(200, { key, publicUrl: `https://${env.B2_BUCKET_NAME}.s3.${env.B2_REGION}.backblazeb2.com/${key}` });
  },
};
