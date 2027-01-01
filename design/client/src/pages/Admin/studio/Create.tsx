import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, ImagePlus, Megaphone, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useLocation, useSearch } from "wouter";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import Picture from "@/components/store/Picture";
import { SITE_URL } from "@/config/site";
import { useStore } from "@/contexts/SettingsContext";
import { shortName, useShopData } from "@/hooks/useShopData";
import { uploadPicture } from "@/lib/b2Upload";
import { formatCurrency } from "@/lib/imageUtils";
import { getPricing } from "@/lib/pricing";
import { getDisplayImages } from "@/lib/productUtils";
import { Area, button, Choice, Group, primary, ProductPick, Text, Toggle } from "./fields";
import { DesignKey, DESIGNS, drawPoster, loadPicture, PosterInput, SizeKey, SIZES } from "./poster";

const fileName = (name: string, size: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "passmartshop"}-${size}.jpg`;

export default function Create() {
  const { settings, flashOn, ready } = useStore();
  const shop = useShopData();
  const [, go] = useLocation();
  const asked = new URLSearchParams(useSearch()).get("product") ?? "";
  const [productId, setProductId] = useState(asked);
  const [size, setSize] = useState<SizeKey>("square");
  const [design, setDesign] = useState<DesignKey>("bold");
  const [fit, setFit] = useState<"cover" | "contain">("contain");
  const [photo, setPhoto] = useState("");
  const [words, setWords] = useState({ label: "", headline: "", button: "Order now" });
  const [show, setShow] = useState({ price: true, phone: true, address: true, link: true });
  const [caption, setCaption] = useState("");
  const [art, setArt] = useState<{ photo: ImageBitmap | null; logo: ImageBitmap | null }>({ photo: null, logo: null });
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const own = useRef<HTMLInputElement>(null);
  const { posting } = settings;

  useEffect(() => {
    if (!ready) return;
    if (posting.defaultSize in SIZES) setSize(posting.defaultSize as SizeKey);
    if (posting.defaultDesign in DESIGNS) setDesign(posting.defaultDesign as DesignKey);
    setShow({ price: posting.showPrice, phone: posting.showPhone, address: posting.showAddress, link: posting.showLink });
  }, [ready, posting]);
  useEffect(() => {
    if (!productId && shop.ranked.length) setProductId((shop.pick("flash")[0] ?? shop.ranked[0]).id);
  }, [shop.ranked, productId]);

  const product = shop.byProductId.get(productId);
  const cost = product ? getPricing(product, null, flashOn) : null;
  const images = useMemo(() => (product ? Array.from(new Set([...getDisplayImages(product), ...(product.images ?? []), ...(product.subProducts ?? []).flatMap((v) => v.images ?? [])])).filter(Boolean) : []), [product]);
  const price = cost ? `${cost.from ? "From " : ""}KSh ${formatCurrency(cost.price)}` : "";
  const was = cost?.was ? `KSh ${formatCurrency(cost.was)}` : "";

  useEffect(() => {
    if (!product || !cost) return;
    setPhoto(images[0] ?? "");
    setWords((w) => ({ ...w, label: cost.flash ? settings.flash.title : cost.off >= 5 ? `Save ${cost.off}%` : product.isNew ? "New" : "", headline: shortName(product.name, 60) }));
    const address = SITE_URL.replace(/\/$/, "");
    const fill: Record<string, string> = {
      product: product.name,
      price: posting.showPrice ? `${price}${was ? ` (was ${was})` : ""}` : "",
      text: product.shortDescription ?? "",
      delivery: settings.delivery.insideText,
      phone: posting.showPhone ? settings.shop.phone : "",
      address: posting.showAddress ? settings.shop.address : "",
      link: posting.showLink ? `${address}/product/${product.id}` : "",
      hashtags: posting.hashtags,
    };
    // A line whose fields are all empty disappears.
    const text = posting.template.split("\n").filter((l) => { const keys = Array.from(l.matchAll(/\{(\w+)\}/g), (m) => m[1]); return !keys.length || keys.some((k) => fill[k]); }).join("\n").replace(/\{(\w+)\}/g, (all, k) => (k in fill ? fill[k] : all));
    setCaption(text.replace(/\n{3,}/g, "\n\n").trim());
  }, [product?.id, ready, flashOn]);

  useEffect(() => { void loadPicture("/favicon.png").then((logo) => setArt((a) => ({ ...a, logo }))); }, []);
  useEffect(() => {
    let gone = false;
    setArt((a) => ({ ...a, photo: null }));
    if (photo) void loadPicture(photo).then((p) => { if (gone) return; if (!p) toast.error("This photo could not be opened."); setArt((a) => ({ ...a, photo: p })); });
    return () => { gone = true; };
  }, [photo]);

  const input = (which: SizeKey): PosterInput => ({
    size: which, design, fit, ...art, shop: settings.shop.name, ...words,
    price: show.price ? price : "", was: show.price ? was : "",
    lines: [[show.phone && settings.shop.phone, show.link && SITE_URL.replace(/^https?:\/\/|\/$/g, "")].filter(Boolean).join("  |  "), show.address ? settings.shop.address : ""],
  });
  useEffect(() => {
    let gone = false;
    void Promise.all([500, 600, 700, 800].map((n) => document.fonts.load(`${n} 40px Inter`))).catch(() => {}).then(() => !gone && canvas.current && drawPoster(canvas.current, input(size)));
    return () => { gone = true; };
  });

  const file = async (which: SizeKey) => {
    const c = document.createElement("canvas");
    drawPoster(c, input(which));
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/jpeg", 0.93));
    if (!blob) throw new Error("The picture could not be made.");
    return new File([blob], fileName(words.headline, which), { type: "image/jpeg" });
  };
  const save = (f: File) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };
  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try { await job(); } catch (e) { if ((e as Error).name !== "AbortError") toast.error(e instanceof Error ? e.message : "That did not work."); } finally { setBusy(false); }
  };
  const share = () => run(async () => {
    const f = await file(size);
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text: caption });
    else { save(f); await navigator.clipboard.writeText(caption); toast.success("Picture saved and text copied. Paste them in your post."); }
  });
  const everySize = () => run(async () => {
    for (const s of Object.keys(SIZES) as SizeKey[]) { save(await file(s)); await new Promise((r) => setTimeout(r, 400)); }
  });
  const asAd = () => run(async () => {
    const f = await file(size);
    const url = await uploadPicture(f, f.name, "ads");
    go(`/admin/ads?${new URLSearchParams({ image: url, name: words.headline, link: product ? `/product/${product.id}` : "/shop", for: size === "banner" || size === "wide" ? "computer" : "phone" })}`);
  });
  const set = (patch: Partial<typeof words>) => setWords((w) => ({ ...w, ...patch }));

  return (
    <AdminLayout wide>
      <PageTitle title="Pictures and posts" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
        <div className="order-2 space-y-4 lg:order-1">
          <Group>
            <ProductPick label="Product" value={productId ? [productId] : []} set={([id]) => setProductId(id)} />
            <div><span className="mb-1.5 block text-sm font-semibold text-stone-800">Photo</span>
              <div className="flex flex-wrap gap-2">
                {images.map((src) => <button key={src} type="button" onClick={() => setPhoto(src)} aria-pressed={src === photo} aria-label="Use this photo" className={`h-16 w-16 overflow-hidden rounded-xl border-2 ${src === photo ? "border-orange-600" : "border-stone-200"}`}><Picture src={src} alt="" className="h-full w-full object-cover" /></button>)}
                <button type="button" onClick={() => own.current?.click()} className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-dashed border-stone-400 text-stone-600 hover:border-orange-500" aria-label="Use another photo"><ImagePlus className="h-5 w-5" /></button>
                <input ref={own} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && setPhoto(URL.createObjectURL(e.target.files[0]))} />
              </div>
            </div>
          </Group>
          <Group>
            <div><span className="mb-1.5 block text-sm font-semibold text-stone-800">Size</span><div className="grid grid-cols-2 gap-2">{(Object.keys(SIZES) as SizeKey[]).map((k) => <button key={k} type="button" aria-pressed={k === size} onClick={() => setSize(k)} className={`rounded-xl border p-3 text-left ${k === size ? "border-orange-600 bg-orange-50 ring-1 ring-orange-600" : "border-stone-300 hover:border-orange-400"}`}><b className="block text-sm">{SIZES[k].label}</b><span className="block text-xs text-stone-600">{SIZES[k].use}</span></button>)}</div></div>
            <div><span className="mb-1.5 block text-sm font-semibold text-stone-800">Design</span><div className="flex flex-wrap gap-2">{(Object.keys(DESIGNS) as DesignKey[]).map((k) => <button key={k} type="button" aria-pressed={k === design} onClick={() => setDesign(k)} className={`h-11 rounded-xl border px-4 text-sm font-semibold ${k === design ? "border-orange-600 bg-orange-50 text-orange-800 ring-1 ring-orange-600" : "border-stone-300 hover:border-orange-400"}`}>{DESIGNS[k]}</button>)}</div></div>
            {design !== "photo" && <Choice label="Photo shape" value={fit} set={setFit} options={[["contain", "Show the whole photo"], ["cover", "Fill the frame"]] as const} />}
          </Group>
          <Group>
            <Text label="Small text above" value={words.label} set={(label) => set({ label })} max={40} />
            <Text label="Headline" value={words.headline} set={(headline) => set({ headline })} max={90} />
            <Text label="Button" value={words.button} set={(b) => set({ button: b })} max={24} />
            <Toggle label="Price" value={show.price} set={(v) => setShow({ ...show, price: v })} />
            <Toggle label="Phone number" value={show.phone} set={(v) => setShow({ ...show, phone: v })} />
            <Toggle label="Website" value={show.link} set={(v) => setShow({ ...show, link: v })} />
            <Toggle label="Address" value={show.address} set={(v) => setShow({ ...show, address: v })} />
          </Group>
        </div>
        <div className="order-1 min-w-0 lg:order-2"><div className="space-y-4 lg:sticky lg:top-6">
          <div className="flex justify-center rounded-2xl bg-stone-200 p-3 md:p-5"><canvas ref={canvas} role="img" aria-label="Your picture" className="max-h-[56vh] max-w-full rounded-lg shadow-md" /></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={busy} onClick={() => run(async () => save(await file(size)))}><Download className="h-4 w-4" />Save picture</button>
            <button type="button" className={button} disabled={busy} onClick={everySize}>Save all sizes</button>
            <button type="button" className={button} disabled={busy} onClick={asAd}><Megaphone className="h-4 w-4" />Use as an ad in the shop</button>
          </div>
          <Group>
            <Area rows={9} label="Text for your post" value={caption} set={setCaption} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={busy} onClick={share}><Share2 className="h-4 w-4" />Share picture and text</button>
              <button type="button" className={button} onClick={() => void navigator.clipboard.writeText(caption).then(() => toast.success("Text copied"), () => toast.error("Could not copy"))}><Copy className="h-4 w-4" />Copy text</button>
            </div>
          </Group>
        </div></div>
      </div>
    </AdminLayout>
  );
}
