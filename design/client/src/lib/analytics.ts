/**
 * Google Analytics 4 (gtag). Loads only when VITE_GA_MEASUREMENT_ID is set.
 */

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

const MEASUREMENT_ID = (
  typeof import.meta !== "undefined" &&
  import.meta.env?.VITE_GA_MEASUREMENT_ID &&
  String(import.meta.env.VITE_GA_MEASUREMENT_ID).trim()
) || "";

let initialized = false;

function loadGtagScript() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", MEASUREMENT_ID, {
    send_page_view: false, // SPA: we send page_view on route changes
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

/** Load GA after first paint / idle so it does not compete with LCP/INP. */
export function initAnalytics() {
  if (initialized || !MEASUREMENT_ID || typeof document === "undefined") return;
  initialized = true;

  const start = () => loadGtagScript();
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === "function") {
    w.requestIdleCallback(start, { timeout: 3500 });
  } else {
    setTimeout(start, 2000);
  }
}

export function trackPageView(path: string, title?: string) {
  if (!MEASUREMENT_ID || typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", "page_view", {
    page_path: path,
    page_title: title || document.title,
    page_location: window.location.href,
  });
}

export function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  if (!MEASUREMENT_ID || typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, params);
}

export function getGaMeasurementId() {
  return MEASUREMENT_ID;
}
