import { useEffect } from "react";
import { useLocation } from "wouter";
import { initAnalytics, trackPageView } from "@/lib/analytics";
import { isPreviewFrame } from "@/contexts/SettingsContext";

/** Initializes GA4 once and sends a page_view on every client-side route change. */
export default function AnalyticsListener() {
  const [location] = useLocation();

  // The owner's own work in the admin and its preview is not counted as visits.
  const skip = location.startsWith("/admin") || isPreviewFrame();

  useEffect(() => {
    if (!skip) initAnalytics();
  }, [skip]);

  useEffect(() => {
    if (!skip) trackPageView(location || "/");
  }, [location]);

  return null;
}
