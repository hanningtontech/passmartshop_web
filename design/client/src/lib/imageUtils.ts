/**
 * Base URL for a real low-quality image bucket (e.g. separate Backblaze bucket).
 * Only used when set — we do not invent `-low` filenames that 404.
 */
const LOW_QUALITY_BASE = import.meta.env.VITE_LOW_QUALITY_IMAGE_BASE as string | undefined;

/**
 * Image CDN that supports width transforms (Cloudflare Images, ImageKit, etc.).
 * Example: VITE_IMAGE_CDN_RESIZE=1 with URLs that already include {width}, or a
 * host that accepts ?w=. Backblaze B2 does NOT resize — we skip ?w= for B2 hosts.
 */
function isBackblazeUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host.includes("backblazeb2.com") || host.includes("backblaze.com");
  } catch {
    return false;
  }
}

/**
 * Low-quality URL for progressive loading.
 * Returns null when we cannot derive a real smaller file (avoids failed -low requests).
 */
export function getLowQualityImageUrl(fullUrl: string): string | null {
  if (!fullUrl || typeof fullUrl !== "string") return null;

  if (LOW_QUALITY_BASE) {
    try {
      const u = new URL(fullUrl);
      const pathParts = u.pathname.split("/").filter(Boolean);
      if (pathParts.length >= 3) {
        const pathAfterBucket = pathParts.slice(2).join("/");
        const base = LOW_QUALITY_BASE.replace(/\/+$/, "");
        return `${base}/${pathAfterBucket}`;
      }
      if (pathParts.length >= 1) {
        const base = LOW_QUALITY_BASE.replace(/\/+$/, "");
        return `${base}/${pathParts.join("/")}`;
      }
    } catch {
      return null;
    }
  }

  // No fake xyz-low.png — B2 usually has no such files
  return null;
}

/** Formats numbers like 10000 → "10,000" (no decimals). */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(Number(amount))) return "0";
  try {
    return new Intl.NumberFormat("en-KE", {
      maximumFractionDigits: 0,
    }).format(Number(amount));
  } catch {
    return String(Math.round(Number(amount)));
  }
}

/**
 * Builds srcSet only when the URL supports width transforms.
 * Backblaze B2 ignores ?w= and would download the same full file N times — skip it.
 */
export function buildSrcSet(fullUrl: string, widths: number[]): string | undefined {
  if (!fullUrl || !Array.isArray(widths) || widths.length === 0) return undefined;

  const hasPlaceholder = fullUrl.includes("{width}");
  // Only append ?w= when not Backblaze (or when a placeholder CDN pattern is used)
  if (!hasPlaceholder && isBackblazeUrl(fullUrl)) {
    return undefined;
  }

  const uniqueWidths = Array.from(new Set(widths.filter((w) => Number.isFinite(w) && w > 0))).sort(
    (a, b) => a - b
  );
  if (uniqueWidths.length === 0) return undefined;

  const baseUrl = fullUrl.replace(/\s/g, "");
  const parts = uniqueWidths.map((w) => {
    const url = hasPlaceholder ? baseUrl.replace("{width}", String(w)) : `${baseUrl}?w=${w}`;
    return `${url} ${w}w`;
  });

  return parts.join(", ");
}

const MEDIA = /^https:\/\/passmartshop-media\.s3\.[a-z0-9-]+\.backblazeb2\.com\/((?:products|ads|categories)\/[^?#]+)$/;

/** Small WebP version of a shop picture (made on upload). Other addresses come back unchanged. */
export function smallImage(url: string | null | undefined, width: 480 | 1000): string {
  if (!url) return "";
  const m = url.match(MEDIA);
  return m ? `${url.slice(0, url.length - m[1].length)}thumbs/${width}/${m[1]}.webp` : url;
}
