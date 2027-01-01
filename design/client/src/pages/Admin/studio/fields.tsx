import { ReactNode, useId, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import Picture from "@/components/store/Picture";
import { useShopData } from "@/hooks/useShopData";
import { uploadPicture } from "@/lib/b2Upload";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getThumbnail } from "@/lib/productUtils";
import { searchProducts } from "@/lib/search";
import { Device, Tone, TONES } from "@/lib/storeSettings";

export const input = "h-11 w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 md:text-sm";
export const button = "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-orange-500 hover:text-orange-700 disabled:opacity-50";
export const primary = "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50";
const small = "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-30";

export function Group({ title, help, children }: { title?: string; help?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 md:p-5">
      {title && <div><h2 className="text-base font-bold sm:text-base md:text-lg">{title}</h2>{help && <span className="text-sm text-stone-600">{help}</span>}</div>}
      {children}
    </section>
  );
}

export function Field({ label, help, children }: { label: string; help?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className="min-w-0"><label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-stone-800">{label}</label>{children(id)}{help && <span className="mt-1 block text-xs text-stone-600">{help}</span>}</div>;
}

export function Text({ label, value, set, help, placeholder, type = "text", max }: { label: string; value: string; set: (v: string) => void; help?: string; placeholder?: string; type?: string; max?: number }) {
  return <Field label={label} help={help}>{(id) => <input id={id} type={type} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => set(e.target.value)} className={input} />}</Field>;
}
export function Area({ label, value, set, help, rows = 3 }: { label: string; value: string; set: (v: string) => void; help?: string; rows?: number }) {
  return <Field label={label} help={help}>{(id) => <textarea id={id} rows={rows} value={value} onChange={(e) => set(e.target.value)} className={`${input} h-auto py-2.5`} />}</Field>;
}
export function Num({ label, value, set, min = 0, max = 999999, help }: { label: string; value: number; set: (v: number) => void; min?: number; max?: number; help?: string }) {
  const [text, setText] = useState<string | null>(null);
  return <Field label={label} help={help}>{(id) => <input id={id} inputMode="numeric" value={text ?? String(value)} onChange={(e) => { const t = e.target.value.replace(/\D/g, ""); setText(t); if (t) set(Math.min(max, Math.max(min, Number(t)))); }} onBlur={() => setText(null)} className={input} />}</Field>;
}
export function Choice<T extends string | number>({ label, value, set, options, help }: { label: string; value: T; set: (v: T) => void; options: readonly (readonly [T, string])[]; help?: string }) {
  return <Field label={label} help={help}>{(id) => <select id={id} value={String(value)} onChange={(e) => set(options.find(([v]) => String(v) === e.target.value)![0])} className={input}>{options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}</select>}</Field>;
}
export function Toggle({ label, value, set, help }: { label: string; value: boolean; set: (v: boolean) => void; help?: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} onClick={() => set(!value)} className="flex min-h-11 w-full items-center justify-between gap-4 text-left">
      <span><span className="block text-sm font-semibold text-stone-800">{label}</span>{help && <span className="block text-xs text-stone-600">{help}</span>}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? "bg-orange-600" : "bg-stone-300"}`}><span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${value ? "left-[22px]" : "left-0.5"}`} /></span>
    </button>
  );
}
export const DevicePick = ({ value, set }: { value: Device; set: (v: Device) => void }) => <Choice label="Show on" value={value} set={set} options={[["all", "Phones and computers"], ["phone", "Phones only"], ["computer", "Computers only"]] as const} />;

export function TonePick({ value, set }: { value: Tone; set: (v: Tone) => void }) {
  return (
    <div><span className="mb-1.5 block text-sm font-semibold text-stone-800">Colour</span>
      <div className="flex flex-wrap gap-2">{(Object.keys(TONES) as Tone[]).map((t) => <button key={t} type="button" onClick={() => set(t)} aria-pressed={value === t} title={TONES[t].label} aria-label={TONES[t].label} className={`h-11 w-11 rounded-xl border ${value === t ? "border-transparent outline-2 outline-offset-2 outline-orange-600" : "border-stone-300"}`} style={{ background: TONES[t].background }} />)}</div>
    </div>
  );
}

const PAGES = [["/shop", "All products"], ["/flash-sale", "Flash sale"], ["/shop?sort=newest", "New arrivals"], ["/shop?sale=1&sort=discount", "Offers"], ["whatsapp", "WhatsApp chat"], ["call", "Phone call"], ["/contact", "Contact page"]] as const;
export function LinkPick({ value, set, label = "Where it goes", auto }: { value: string; set: (v: string) => void; label?: string; auto?: string }) {
  const shop = useShopData();
  const cats = shop.withProducts.map((c) => [`/shop?category=${encodeURIComponent(c.slug)}`, c.name] as const);
  const known = (value === "" && Boolean(auto)) || [...PAGES, ...cats].some(([v]) => v === value);
  const [own, setOwn] = useState(false);
  const custom = own || !known;
  return (
    <div className="space-y-2">
      <Field label={label}>{(id) => (
        <select id={id} value={custom ? "own" : value} onChange={(e) => { setOwn(e.target.value === "own"); if (e.target.value !== "own") set(e.target.value); }} className={input}>
          {auto && <option value="">{auto}</option>}
          {PAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          <optgroup label="Categories">{cats.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</optgroup>
          <option value="own">Another address</option>
        </select>
      )}</Field>
      {custom && <input aria-label="Address" value={value} onChange={(e) => set(e.target.value)} placeholder="https:// or /product/…" className={input} />}
    </div>
  );
}

export function CategoryPick({ value, set, label = "Category" }: { value: string; set: (v: string) => void; label?: string }) {
  const shop = useShopData();
  return <Choice label={label} value={value} set={set} options={[["", "Choose a category"], ...shop.withProducts.map((c) => [c.id, `${shop.pathOf(c.id).map((p) => p.name).join(" › ")} (${c.count})`] as const)]} />;
}

export function Row({ children, up, down, remove }: { children: ReactNode; up?: () => void; down?: () => void; remove?: () => void }) {
  return (
    <div className="flex items-center gap-1 py-2">
      <div className="min-w-0 flex-1">{children}</div>
      <button type="button" className={small} onClick={up} disabled={!up} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
      <button type="button" className={small} onClick={down} disabled={!down} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
      {remove && <button type="button" className={`${small} hover:text-red-700`} onClick={remove} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>}
    </div>
  );
}
export function moved<T>(list: T[], from: number, by: number): T[] {
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(from + by, 0, it);
  return next;
}
const order = <T,>(list: T[], i: number, set: (v: T[]) => void) => ({ up: i > 0 ? () => set(moved(list, i, -1)) : undefined, down: i < list.length - 1 ? () => set(moved(list, i, 1)) : undefined, remove: () => set(list.filter((_, n) => n !== i)) });

export function Lines({ label, value, set, add = "Add", help }: { label: string; value: string[]; set: (v: string[]) => void; add?: string; help?: string }) {
  return (
    <div className="space-y-2"><span className="block text-sm font-semibold text-stone-800">{label}</span>{help && <span className="block text-xs text-stone-600">{help}</span>}
      {value.map((line, i) => <Row key={i} {...order(value, i, set)}><input aria-label={`${label} ${i + 1}`} value={line} onChange={(e) => set(value.map((v, n) => (n === i ? e.target.value : v)))} className={input} /></Row>)}
      <button type="button" className={button} onClick={() => set([...value, ""])}><Plus className="h-4 w-4" />{add}</button>
    </div>
  );
}
export function Points({ label, value, set }: { label: string; value: { title: string; text: string }[]; set: (v: { title: string; text: string }[]) => void }) {
  return (
    <div className="space-y-3"><span className="block text-sm font-semibold text-stone-800">{label}</span>
      {value.map((p, i) => <Row key={i} {...order(value, i, set)}><div className="grid gap-1.5"><input aria-label="Title" value={p.title} placeholder="Title" onChange={(e) => set(value.map((v, n) => (n === i ? { ...v, title: e.target.value } : v)))} className={input} /><input aria-label="Text" value={p.text} placeholder="Text" onChange={(e) => set(value.map((v, n) => (n === i ? { ...v, text: e.target.value } : v)))} className={input} /></div></Row>)}
      <button type="button" className={button} onClick={() => set([...value, { title: "", text: "" }])}><Plus className="h-4 w-4" />Add a point</button>
    </div>
  );
}

/** Choose one product, or several in the order they should appear. */
export function ProductPick({ label, value, set, many = false, help }: { label: string; value: string[]; set: (ids: string[]) => void; many?: boolean; help?: string }) {
  const shop = useShopData();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const found = useMemo(() => searchProducts(shop.ranked, q, (p) => shop.pathOf(p.categoryId).map((c) => c.name).join(" ")).filter((p) => !many || !value.includes(p.id)).slice(0, 40), [shop.ranked, q, value, many]);
  const line = (id: string) => {
    const p = shop.byProductId.get(id);
    return <span className="flex min-w-0 items-center gap-3 py-1"><Picture src={p && getThumbnail(p)} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-stone-100 object-cover" /><span className="line-clamp-2 text-sm leading-tight">{p?.name ?? "This product was removed or hidden"}</span></span>;
  };
  return (
    <div className="space-y-2"><span className="block text-sm font-semibold text-stone-800">{label}</span>{help && <span className="block text-xs text-stone-600">{help}</span>}
      {many ? value.map((id, i) => <Row key={id} {...order(value, i, set)}>{line(id)}</Row>) : value[0] && line(value[0])}
      <button type="button" className={button} onClick={() => setOpen(true)}>{many ? <><Plus className="h-4 w-4" />Add products</> : value[0] ? "Choose another product" : "Choose a product"}</button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={label} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="flex h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-white sm:rounded-3xl">
            <div className="flex items-center gap-2 border-b border-stone-200 p-3"><Search className="ml-2 h-5 w-5 text-stone-500" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className="h-11 min-w-0 flex-1 text-base outline-none" /><button type="button" onClick={() => setOpen(false)} className={small} aria-label="Close"><X className="h-5 w-5" /></button></div>
            <ul className="flex-1 overflow-y-auto p-2">
              {found.map((p) => { const c = getPricing(p, null, true); return <li key={p.id}><button type="button" onClick={() => { set(many ? [...value, p.id] : [p.id]); if (!many) setOpen(false); }} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-orange-50"><Picture src={getThumbnail(p)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg bg-stone-100 object-cover" /><span className="line-clamp-2 flex-1 text-sm leading-tight">{p.name}</span><b className="whitespace-nowrap text-sm">{formatCurrency(c.price)}</b></button></li>; })}
              {!found.length && <li className="p-6 text-center text-sm text-stone-600">No products found.</li>}
            </ul>
            {many && <div className="border-t border-stone-200 p-3"><button type="button" className={`${primary} w-full`} onClick={() => setOpen(false)}>Done, {value.length} chosen</button></div>}
          </div>
        </div>
      )}
    </div>
  );
}

export function PicturePick({ label, value, set, help }: { label: string; value: string; set: (v: string) => void; help?: string }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      set(await uploadPicture(f, f.name, "ads"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The picture was not stored.");
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };
  return (
    <div className="space-y-2"><span className="block text-sm font-semibold text-stone-800">{label}</span>{help && <span className="block text-xs text-stone-600">{help}</span>}
      {value && <Picture src={value} alt="" size={1000} className="max-h-48 w-full rounded-xl border border-stone-200 bg-stone-100 object-contain" />}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className={button} onClick={() => file.current?.click()}><ImagePlus className="h-4 w-4" />{busy ? "Uploading" : value ? "Change" : "Upload"}</button>{value && <button type="button" className={button} onClick={() => set("")}>Remove</button>}</div>
    </div>
  );
}
