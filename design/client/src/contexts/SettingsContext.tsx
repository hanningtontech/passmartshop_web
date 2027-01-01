import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Ad, cleanAds, cleanSettings, flashRunning, StoreSettings } from "@/lib/storeSettings";

const CACHE = "passmart-settings-v1";
export const PREVIEW_MESSAGE = "passmart-preview";

type Value = { settings: StoreSettings; ads: Ad[]; ready: boolean; flashOn: boolean; previewAd: string | null; reload: () => void };

const Context = createContext<Value | null>(null);

/** True inside the admin's preview frame, where unsaved changes are shown. */
export const isPreviewFrame = () =>
  typeof window !== "undefined" && window.parent !== window && new URLSearchParams(window.location.search).has("preview") ||
  (typeof window !== "undefined" && (window as { __passmartPreview?: boolean }).__passmartPreview === true);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<{ shop: unknown; ads: unknown }>(() => {
    try {
      return JSON.parse(localStorage.getItem(CACHE) || "") || { shop: null, ads: null };
    } catch {
      return { shop: null, ads: null };
    }
  });
  const [ready, setReady] = useState(Boolean(raw.shop || raw.ads));
  const [draft, setDraft] = useState<{ settings: StoreSettings; ads: Ad[]; adId: string | null } | null>(null);
  const [, tick] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let gone = false;
    const give = setTimeout(() => !gone && setReady(true), 2500);
    Promise.all([getDoc(doc(db, "settings", "shop")), getDoc(doc(db, "settings", "ads"))])
      .then(([shop, ads]) => {
        if (gone) return;
        const next = { shop: shop.exists() ? shop.data().value : null, ads: ads.exists() ? { items: ads.data().items } : null };
        setRaw(next);
        try {
          localStorage.setItem(CACHE, JSON.stringify(next));
        } catch { /* private window */ }
      })
      .catch((e) => console.warn("[settings] using the saved copy", e?.code || e))
      .finally(() => !gone && setReady(true));
    return () => {
      gone = true;
      clearTimeout(give);
    };
  }, [round]);

  useEffect(() => {
    if (!isPreviewFrame()) return;
    (window as { __passmartPreview?: boolean }).__passmartPreview = true;
    const listen = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== PREVIEW_MESSAGE) return;
      setDraft({ settings: cleanSettings(e.data.settings), ads: cleanAds({ items: e.data.ads }), adId: e.data.adId || null });
    };
    window.addEventListener("message", listen);
    window.parent.postMessage({ type: `${PREVIEW_MESSAGE}-ready` }, window.location.origin);
    return () => window.removeEventListener("message", listen);
  }, []);

  // Ads and the flash sale start and stop by themselves on a page that stays open.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const saved = useMemo(() => ({ settings: cleanSettings(raw.shop), ads: cleanAds(raw.ads) }), [raw]);
  const settings = draft?.settings ?? saved.settings;
  const ads = draft?.ads ?? saved.ads;
  const flashOn = flashRunning(settings.flash);
  const previewAd = draft?.adId ?? null;
  const value = useMemo(() => ({ settings, ads, ready: ready || Boolean(draft), flashOn, previewAd, reload: () => setRound((n) => n + 1) }), [settings, ads, ready, draft, flashOn, previewAd]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useStore must be used inside SettingsProvider");
  return value;
}
