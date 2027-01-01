import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { Eye, Monitor, Smartphone, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { PREVIEW_MESSAGE, useStore } from "@/contexts/SettingsContext";
import { db } from "@/lib/firebase";
import { Ad, cleanAds, cleanSettings, StoreSettings } from "@/lib/storeSettings";
import { button, primary } from "./fields";

type Draft = { settings: StoreSettings; ads: Ad[] };
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Loads what is live, keeps your changes as a draft, and publishes them together. */
export function useEditor() {
  const { reload } = useStore();
  const [live, setLive] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [canUndo, setCanUndo] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const [shop, ads, before] = await Promise.all(["shop", "ads", "previous"].map((id) => getDoc(doc(db, "settings", id))));
      const next = { settings: cleanSettings(shop.data()?.value), ads: cleanAds(ads.exists() ? ads.data() : null) };
      setLive(next);
      setDraft(plain(next));
      setCanUndo(before.exists());
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => void load(), [load]);

  const dirty = Boolean(live && draft && JSON.stringify(live) !== JSON.stringify(draft));
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const write = async (next: Draft, before: Draft) => {
    const batch = writeBatch(db);
    batch.set(doc(db, "settings", "shop"), { value: plain(next.settings), updatedAt: serverTimestamp() });
    batch.set(doc(db, "settings", "ads"), { items: plain(next.ads), updatedAt: serverTimestamp() });
    batch.set(doc(db, "settings", "previous"), { settings: plain(before.settings), ads: plain(before.ads), updatedAt: serverTimestamp() });
    await batch.commit();
    setLive(next);
    setDraft(plain(next));
    setCanUndo(true);
    reload();
  };
  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await job();
      toast.success(done);
      return true;
    } catch {
      toast.error("Not saved. Check your internet and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const save = (next = draft) => run(async () => { if (next && live) await write(plain(next), live); }, "Saved. The shop shows it now.");
  const undo = () => run(async () => {
    const before = (await getDoc(doc(db, "settings", "previous"))).data();
    if (before && live) await write({ settings: cleanSettings(before.settings), ads: cleanAds({ items: before.ads }) }, live);
  }, "The version before is back.");
  const change = (patch: (d: Draft) => void) => setDraft((d) => { if (!d) return d; const n = plain(d); patch(n); return n; });
  return { draft, dirty, busy, error, canUndo, load, save, undo, change, discard: () => live && setDraft(plain(live)) };
}
export type Editor = ReturnType<typeof useEditor>;

export function SaveBar({ editor }: { editor: Editor }) {
  const { dirty, busy, canUndo } = editor;
  return (
    <div className="flex flex-wrap gap-2">
      {dirty ? <button type="button" className={button} disabled={busy} onClick={editor.discard}>Drop changes</button>
        : canUndo && <button type="button" className={button} disabled={busy} onClick={() => window.confirm("Go back to how the shop was before your last save?") && void editor.undo()}><Undo2 className="h-4 w-4" />Undo last save</button>}
      <button type="button" className={primary} disabled={!dirty || busy} onClick={() => void editor.save()}>{busy ? "Saving" : dirty ? "Save and publish" : "Saved"}</button>
    </div>
  );
}

const SCREENS = { phone: { w: 390, h: 760 }, computer: { w: 1280, h: 860 } };

/** The real shop in a small frame, showing your unsaved changes. */
export function Preview({ settings, ads, adId = null, path, device, setDevice }: Draft & { adId?: string | null; path: string; device: "phone" | "computer"; setDevice: (d: "phone" | "computer") => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const send = useCallback(() => frame.current?.contentWindow?.postMessage({ type: PREVIEW_MESSAGE, settings, ads, adId }, window.location.origin), [settings, ads, adId]);
  useEffect(() => {
    const ready = (e: MessageEvent) => e.source === frame.current?.contentWindow && e.data?.type === `${PREVIEW_MESSAGE}-ready` && send();
    window.addEventListener("message", ready);
    send();
    return () => window.removeEventListener("message", ready);
  }, [send]);
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const screen = SCREENS[device];
  const scale = width ? Math.min(1, width / screen.w, device === "phone" ? 0.9 : 1) : 0;
  const src = `${path}${path.includes("?") ? "&" : "?"}preview=1`;
  const pick = (on: boolean) => `inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold ${on ? "bg-white text-orange-700 shadow-sm" : "text-stone-600"}`;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700"><Eye className="h-4 w-4" />Preview</span>
        <span className="inline-flex rounded-xl bg-stone-200 p-1"><button type="button" aria-pressed={device === "phone"} className={pick(device === "phone")} onClick={() => setDevice("phone")}><Smartphone className="h-4 w-4" />Phone</button><button type="button" aria-pressed={device === "computer"} className={pick(device === "computer")} onClick={() => setDevice("computer")}><Monitor className="h-4 w-4" />Computer</button></span>
      </div>
      <div ref={box} className="flex w-full justify-center">
        <div style={{ width: screen.w * scale, height: screen.h * scale }} className="overflow-hidden rounded-2xl border border-stone-300 bg-white">
          {scale > 0 && <iframe key={src} ref={frame} src={src} title="Preview of the shop" style={{ width: screen.w, height: screen.h, transform: `scale(${scale})`, transformOrigin: "0 0" }} className="border-0" />}
        </div>
      </div>
    </div>
  );
}

/** Editor on the left, preview on the right; on phones a button switches between them. */
export function Split({ children, preview }: { children: ReactNode; preview: ReactNode }) {
  const [look, setLook] = useState(false);
  return (
    <>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <div className={`min-w-0 space-y-4 pb-20 xl:pb-0 ${look ? "hidden xl:block" : ""}`}>{children}</div>
        <div className={`min-w-0 pb-20 xl:pb-0 ${look ? "" : "hidden xl:block"}`}><div className="xl:sticky xl:top-6">{preview}</div></div>
      </div>
      <button type="button" onClick={() => setLook(!look)} className={`${primary} fixed bottom-5 left-1/2 z-20 h-12 -translate-x-1/2 shadow-lg xl:hidden`}><Eye className="h-4 w-4" />{look ? "Back to the settings" : "See the preview"}</button>
    </>
  );
}
