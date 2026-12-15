import { useEffect } from "react";
import { useLocation } from "wouter";
import { initAnalytics, trackPageView } from "@/lib/analytics";

/** Initializes GA4 once and sends a page_view on every client-side route change. */
export default function AnalyticsListener() {
  const [location] = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageView(location || "/");
  }, [location]);

  return null;
}
