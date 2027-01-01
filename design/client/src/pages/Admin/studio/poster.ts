/** Draws advertising pictures on a canvas: sizes, designs and everything on them. */

export const SIZES = {
  square: { label: "Square post", use: "Instagram, Facebook, WhatsApp", w: 1080, h: 1080 },
  portrait: { label: "Tall post", use: "Instagram and Facebook feed", w: 1080, h: 1350 },
  story: { label: "Story", use: "WhatsApp status, Instagram, TikTok", w: 1080, h: 1920 },
  wide: { label: "Wide post", use: "Facebook link and Google ads", w: 1200, h: 628 },
  banner: { label: "Shop banner, computer", use: "Ads on this website", w: 1600, h: 600 },
  phone: { label: "Shop banner, phone", use: "Ads on this website", w: 1080, h: 720 },
} as const;
export type SizeKey = keyof typeof SIZES;

export const DESIGNS = { bold: "Orange", clean: "White", night: "Night", photo: "Big photo" } as const;
export type DesignKey = keyof typeof DESIGNS;

export type PosterInput = {
  size: SizeKey;
  design: DesignKey;
  photo: ImageBitmap | null;
  logo: ImageBitmap | null;
  shop: string;
  label: string;
  headline: string;
  price: string;
  was: string;
  button: string;
  lines: string[];
  /** How much of the photo to show: fill the frame, or the whole photo. */
  fit: "cover" | "contain";
};

type Ctx = CanvasRenderingContext2D;
const FONT = "Inter, system-ui, sans-serif";
const font = (ctx: Ctx, size: number, weight = 700) => { ctx.font = `${weight} ${Math.round(size)}px ${FONT}`; };

function wrap(ctx: Ctx, text: string, width: number): string[] {
  const out: string[] = [];
  for (const part of text.split("\n")) {
    let line = "";
    for (const word of part.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

/** The largest letters that fit in the given width, lines and height. */
function fitText(ctx: Ctx, text: string, width: number, height: number, max: number, min: number, lines: number, weight = 800) {
  for (let size = max; ; size -= 2) {
    font(ctx, size, weight);
    const rows = wrap(ctx, text, width);
    const ok = rows.length <= lines && rows.length * size * 1.08 <= height && rows.every((r) => ctx.measureText(r).width <= width);
    if (ok || size <= min) return { size, rows: rows.slice(0, lines), height: Math.min(rows.length, lines) * size * 1.08 };
  }
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function picture(ctx: Ctx, img: ImageBitmap, x: number, y: number, w: number, h: number, r: number, fit: "cover" | "contain", back = "#ffffff") {
  ctx.save();
  box(ctx, x, y, w, h, r);
  ctx.fillStyle = back;
  ctx.fill();
  ctx.clip();
  const scale = (fit === "cover" ? Math.max : Math.min)(w / img.width, h / img.height);
  ctx.drawImage(img, x + (w - img.width * scale) / 2, y + (h - img.height * scale) / 2, img.width * scale, img.height * scale);
  ctx.restore();
}

export function drawPoster(canvas: HTMLCanvasElement, p: PosterInput) {
  const { w, h } = SIZES[p.size];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "alphabetic";

  const wide = w / h > 1.3;
  const unit = wide ? Math.min(h / 600, w / 1080) : p.size === "story" ? 1.12 : 1;
  const pad = Math.round((wide ? 56 : 64) * unit);
  const onPhoto = p.design === "photo" && Boolean(p.photo);
  const light = p.design === "clean";
  const ink = light ? "#1c1917" : "#ffffff";
  const soft = light ? "#57534e" : "rgba(255,255,255,.9)";

  if (onPhoto) {
    picture(ctx, p.photo!, 0, 0, w, h, 0, "cover");
    const shade = wide ? ctx.createLinearGradient(0, 0, w * 0.8, 0) : ctx.createLinearGradient(0, h, 0, h * 0.22);
    shade.addColorStop(0, "rgba(28,16,8,.94)");
    shade.addColorStop(0.55, "rgba(28,16,8,.74)");
    shade.addColorStop(1, "rgba(28,16,8,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  } else {
    const back = ctx.createLinearGradient(0, 0, w, h);
    const [a, b] = light ? ["#ffffff", "#ffffff"] : p.design === "night" ? ["#1c1917", "#292524"] : ["#fb7f1d", "#d9480f"];
    back.addColorStop(0, a);
    back.addColorStop(1, b);
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
    if (light) {
      ctx.fillStyle = "#ea580c";
      if (wide) ctx.fillRect(0, 0, 16 * unit, h);
      else ctx.fillRect(0, 0, w, 18 * unit);
    }
  }

  // Logo and shop name
  const logo = 62 * unit;
  const topY = pad + (light && !wide ? 8 * unit : 0);
  const brand = (x: number, y: number, colour: string) => {
    if (p.logo) {
      if (colour === "#ffffff") { ctx.fillStyle = "#ffffff"; box(ctx, x, y, logo, logo, logo * 0.24); ctx.fill(); }
      const inset = colour === "#ffffff" ? logo * 0.1 : 0;
      ctx.drawImage(p.logo, x + inset, y + inset, logo - inset * 2, logo - inset * 2);
    }
    ctx.fillStyle = colour;
    font(ctx, 36 * unit, 800);
    ctx.fillText(p.shop, x + (p.logo ? logo + 16 * unit : 0), y + logo * 0.5 + 13 * unit);
  };

  // Where the photo and the words go
  let area: { x: number; y: number; w: number; h: number };
  if (wide) {
    const side = onPhoto || !p.photo ? 0 : h - pad * 2;
    const photoW = side ? Math.min(w * 0.42, side * 1.08) : 0;
    if (side) picture(ctx, p.photo!, w - pad - photoW, pad, photoW, side, 34 * unit, p.fit);
    area = { x: pad + (light ? 12 * unit : 0), y: pad + logo + 18 * unit, w: (side ? w - pad * 3 - photoW : w * (onPhoto ? 0.56 : 1) - pad * 2), h: h - pad * 2 - logo - 18 * unit };
  } else {
    const photoY = topY + logo + 34 * unit;
    const words = (p.size === "square" || p.size === "phone" ? 0.4 : p.size === "portrait" ? 0.39 : 0.37) * h;
    const photoH = onPhoto || !p.photo ? 0 : h - photoY - words - pad * 0.6;
    if (photoH) picture(ctx, p.photo!, pad, photoY, w - pad * 2, photoH, 44 * unit, p.fit);
    const y = onPhoto || !p.photo ? h * 0.46 : photoY + photoH + 40 * unit;
    area = { x: pad, y, w: w - pad * 2, h: h - y - pad };
  }
  brand(area.x, topY, ink);

  // Words: measured from the bottom up, so nothing runs over the edge
  // Smaller letters before anything is cut off.
  const most = wide ? 3 : 4;
  let lineSize = (wide ? 24 : 29) * unit;
  let lines: string[];
  do {
    font(ctx, lineSize, 600);
    lines = p.lines.filter(Boolean).flatMap((l) => wrap(ctx, l, area.w));
  } while (lines.length > most && (lineSize -= 1) > 16);
  lines = lines.slice(0, most);
  let bottom = area.y + area.h;
  ctx.fillStyle = soft;
  lines.slice().reverse().forEach((l, i) => ctx.fillText(l, area.x, bottom - i * lineSize * 1.38));
  if (lines.length) bottom -= lines.length * lineSize * 1.38 + 18 * unit;

  if (p.price || p.button) {
    const tall = (wide ? 74 : 94) * unit;
    let x = area.x;
    if (p.price) {
      const size = (wide ? 52 : 66) * unit;
      font(ctx, size, 800);
      const width = ctx.measureText(p.price).width + 52 * unit;
      ctx.fillStyle = light || onPhoto || p.design === "night" ? "#ea580c" : "#ffffff";
      box(ctx, x, bottom - tall, width, tall, tall * 0.24);
      ctx.fill();
      ctx.fillStyle = light || onPhoto || p.design === "night" ? "#ffffff" : "#c2410c";
      ctx.fillText(p.price, x + 26 * unit, bottom - tall / 2 + size * 0.36);
      x += width + 24 * unit;
      if (p.was) {
        const old = (wide ? 30 : 38) * unit;
        font(ctx, old, 600);
        const oldW = ctx.measureText(p.was).width;
        if (x + oldW <= area.x + area.w) {
          ctx.fillStyle = soft;
          ctx.fillText(p.was, x, bottom - tall / 2 + old * 0.36);
          ctx.fillRect(x - 4 * unit, bottom - tall / 2 - 1 * unit, oldW + 8 * unit, 3.5 * unit);
          x += oldW + 28 * unit;
        }
      }
    }
    if (p.button) {
      const size = (wide ? 26 : 32) * unit;
      font(ctx, size, 700);
      const width = ctx.measureText(p.button).width + 52 * unit;
      if (x + width <= area.x + area.w) {
        ctx.lineWidth = 3 * unit;
        ctx.strokeStyle = ink;
        box(ctx, x, bottom - tall + 4 * unit, width, tall - 8 * unit, tall * 0.24);
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.fillText(p.button, x + 26 * unit, bottom - tall / 2 + size * 0.36);
      }
    }
    bottom -= tall + 24 * unit;
  }

  const labelSize = (wide ? 26 : 34) * unit;
  const room = bottom - area.y - (p.label ? labelSize * 1.5 : 0);
  const head = fitText(ctx, p.headline, area.w, Math.max(room, 40 * unit), (wide ? 74 : onPhoto ? 92 : 72) * unit, 26 * unit, wide ? 3 : onPhoto ? 4 : 3);
  const start = wide || onPhoto ? bottom - head.height : Math.max(area.y + (p.label ? labelSize * 1.5 : 0), bottom - head.height);
  ctx.fillStyle = ink;
  font(ctx, head.size, 800);
  head.rows.forEach((r, i) => ctx.fillText(r, area.x, start + head.size * 0.9 + i * head.size * 1.08));
  if (p.label) {
    font(ctx, labelSize, 700);
    ctx.fillStyle = light ? "#c2410c" : onPhoto || p.design === "night" ? "#fdba74" : "#ffedd5";
    ctx.fillText(p.label, area.x, start - labelSize * 0.45);
  }
}

/** Loads a picture so the canvas may also save it. */
export async function loadPicture(url: string): Promise<ImageBitmap | null> {
  for (const cache of ["default", "reload"] as const) {
    try {
      const res = await fetch(url, { mode: "cors", cache });
      if (res.ok) return await createImageBitmap(await res.blob());
    } catch { /* an older copy without permission is skipped by "reload" */ }
  }
  return null;
}
