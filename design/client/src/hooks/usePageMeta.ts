import { useEffect } from "react";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/config/site";

export interface PageMetaOptions {
  title: string;
  description: string;
  /** Canonical URL path (e.g. /product/123). Full URL is built from SITE_URL + path. */
  canonicalPath?: string;
  /** Optional OG image URL (absolute). */
  image?: string;
  /** Optional type for og:type (default: website). */
  ogType?: string;
  /** robots meta content (default: index, follow). Use noindex for private pages. */
  robots?: string;
}

function setMeta(name: string, content: string, attribute: "name" | "property" = "name") {
  let el = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attribute, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel: string, href: string) {
  let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Sets document title and meta tags for SEO and social sharing.
 * Call once per page (e.g. in the main page component).
 */
export function usePageMeta({
  title,
  description,
  canonicalPath,
  image,
  ogType = "website",
  robots = "index, follow",
}: PageMetaOptions) {
  const siteTitle = "Passmartshop";
  const fullTitle = title ? `${title} | ${siteTitle}` : siteTitle;
  const canonicalUrl = canonicalPath ? `${SITE_URL.replace(/\/$/, "")}${canonicalPath.startsWith("/") ? canonicalPath : "/" + canonicalPath}` : SITE_URL;
  const ogImage = image || DEFAULT_OG_IMAGE;

  useEffect(() => {
    document.title = fullTitle;

    setMeta("description", description);
    setMeta("robots", robots);
    setMeta("og:title", fullTitle, "property");
    setMeta("og:description", description, "property");
    setMeta("og:url", canonicalUrl, "property");
    setMeta("og:type", ogType, "property");
    setMeta("og:image", ogImage, "property");
    setMeta("og:image:width", "1200", "property");
    setMeta("og:image:height", "630", "property");
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", fullTitle);
    setMeta("twitter:description", description);
    setMeta("twitter:image", ogImage);

    setLink("canonical", canonicalUrl);
  }, [fullTitle, description, canonicalUrl, ogImage, ogType, robots]);
}
