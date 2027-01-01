import { useEffect, useState } from "react";
import { Copy, LayoutGrid, Megaphone, MessageSquare, Package, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import { useShopData } from "@/hooks/useShopData";
import { Ad, AD_KINDS, AD_SPOTS, AdKind, adProblem, AdSpot, adState, AdState, blankAd, newId } from "@/lib/storeSettings";
import { Loading } from "./Design";
import { Preview, SaveBar, Split, useEditor } from "./editor";
import { button, CategoryPick, Choice, DevicePick, Group, LinkPick, PicturePick, primary, ProductPick, Text, Toggle, TonePick } from "./fields";

const ICONS = { message: MessageSquare, picture: ImageIcon, product: Package, row: LayoutGrid };
const STATE: Record<AdState, [string, string]> = {
  on: ["Showing now", "bg-green-100 text-green-900"],
  off: ["Off", "bg-stone-200 text-stone-700"],
  waiting: ["Starts later", "bg-blue-100 text-blue-900"],
  finished: ["Finished", "bg-stone-200 text-stone-700"],
  "other-day": ["On other days", "bg-blue-100 text-blue-900"],
  incomplete: ["Not ready", "bg-amber-100 text-amber-900"],
};
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function spotPath(spot: AdSpot, ad: Ad, productId: string, category: string): string {
  if (spot.startsWith("product")) return `/product/${ad.productId && spot === "product_end" ? ad.productId : productId}`;
  if (spot.startsWith("shop")) return category ? `/shop?category=${encodeURIComponent(category)}` : "/shop";
  if (spot === "cart") return "/cart";
  return "/";
}

export default function Ads() {
  const editor = useEditor();
  const shop = useShopData();
  const query = new URLSearchParams(useSearch());
  const [, go] = useLocation();
  const [openId, setOpenId] = useState<string | null>(null);
  const [device, setDevice] = useState<"phone" | "computer">("phone");
  const [look, setLook] = useState<AdSpot | null>(null);

  // A picture made under "Pictures and posts" arrives here as a new ad.
  const image = query.get("image");
  const ready = Boolean(editor.draft);
  useEffect(() => {
    if (!ready || !image) return;
    const ad: Ad = { ...blankAd("picture"), name: query.get("name") || "New picture", [query.get("for") === "phone" ? "phoneImage" : "image"]: image, link: query.get("link") || "/shop" };
    editor.change((d) => { d.ads.unshift(ad); });
    setOpenId(ad.id);
    go("/admin/ads", { replace: true });
  }, [ready, image]);

  if (!editor.draft) return <Loading editor={editor} />;
  const { ads, settings } = editor.draft;
  const ad = ads.find((a) => a.id === openId);
  const set = (patch: Partial<Ad>) => editor.change((d) => { Object.assign(d.ads.find((a) => a.id === openId)!, patch); });
  const add = (kind: AdKind) => {
    const next = blankAd(kind);
    editor.change((d) => { d.ads.unshift(next); });
    setOpenId(next.id);
  };
  const remove = (a: Ad) => window.confirm(`Delete “${a.name || a.title || "this ad"}”?`) && (editor.change((d) => { d.ads = d.ads.filter((x) => x.id !== a.id); }), setOpenId(null));

  if (ad) {
    const spot = (look && ad.spots.includes(look) ? look : ad.spots[0]) ?? "home_middle";
    const category = shop.withProducts.find((c) => c.id === ad.categoryIds[0]);
    const problem = adProblem(ad);
    const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
    return (
      <AdminLayout wide>
        <PageTitle title={ad.name || ad.title || "New ad"}><button type="button" className={button} onClick={() => setOpenId(null)}>All ads</button><SaveBar editor={editor} /></PageTitle>
        <Split preview={<>
          {ad.spots.length > 1 && <select aria-label="Place to preview" value={spot} onChange={(e) => setLook(e.target.value as AdSpot)} className="mb-3 h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm">{ad.spots.map((p) => <option key={p} value={p}>{AD_SPOTS[p].page}: {AD_SPOTS[p].label}</option>)}</select>}
          <Preview settings={settings} ads={ads} adId={ad.id} path={spotPath(spot, ad, shop.ranked[0]?.id ?? "", category?.slug ?? "")} device={ad.device === "computer" ? "computer" : ad.device === "phone" ? "phone" : device} setDevice={setDevice} />
          <span className="mt-2 block text-xs text-stone-600">{spot === "thanks" ? "This one shows after an order, so it has no preview." : "Scroll inside the preview. Your ad has a blue line around it."}</span>
        </>}>
          {problem && <div className="rounded-xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900">{problem} Until then this ad does not show.</div>}
          <Group>
            <Toggle label="Ad is on" value={ad.on} set={(on) => set({ on })} />
            <Choice label="Kind" value={ad.kind} set={(kind) => set({ kind })} options={(Object.keys(AD_KINDS) as AdKind[]).map((k) => [k, AD_KINDS[k].label] as const)} help={AD_KINDS[ad.kind].help} />
            <Text label="Name, only for you" value={ad.name} set={(name) => set({ name })} />
          </Group>
          <Group title="What it says">
            {ad.kind === "picture" ? (
              <>
                <PicturePick label="Picture for computers" help="Wide works best, about 1600 × 600" value={ad.image} set={(v) => set({ image: v })} />
                <PicturePick label="Picture for phones" help="About 1080 × 1080. Empty: the same picture" value={ad.phoneImage} set={(v) => set({ phoneImage: v })} />
                <Link href="/admin/create" className={button}>Make a picture</Link>
                <Text label="What the picture shows" help="For people who cannot see it, and for Google" value={ad.title} set={(title) => set({ title })} />
              </>
            ) : ad.kind === "row" ? (
              <>
                <Text label="Title" value={ad.title} set={(title) => set({ title })} />
                <Choice label="Products" value={ad.source} set={(source) => set({ source })} options={[["flash", "Flash sale"], ["offers", "Biggest discounts"], ["bestsellers", "Best sellers"], ["newest", "New arrivals"], ["category", "One category"], ["picked", "Products I choose"]] as const} />
                {ad.source === "category" && <CategoryPick value={ad.sourceCategory} set={(sourceCategory) => set({ sourceCategory })} />}
                {ad.source === "picked" && <ProductPick many label="Chosen products" value={ad.productIds} set={(productIds) => set({ productIds })} />}
              </>
            ) : (
              <>
                {ad.kind === "product" && <ProductPick label="Product" value={ad.productId ? [ad.productId] : []} set={([productId = ""]) => set({ productId })} />}
                <Text label="Small text above" value={ad.label} set={(label) => set({ label })} />
                <Text label="Headline" help={ad.kind === "product" ? "Empty: the product name" : undefined} value={ad.title} set={(title) => set({ title })} />
                <Text label="Text" value={ad.text} set={(text) => set({ text })} />
                <Text label="Button" value={ad.cta} set={(cta) => set({ cta })} />
                <TonePick value={ad.tone} set={(tone) => set({ tone })} />
              </>
            )}
            {ad.kind === "product" ? <LinkPick auto="The product" value={ad.link === "/shop" ? "" : ad.link} set={(link) => set({ link })} /> : <LinkPick value={ad.link} set={(link) => set({ link })} />}
            {ad.kind !== "picture" && <Toggle label="Countdown" help="To the last day of this ad, or the end of the flash sale" value={ad.countdown} set={(countdown) => set({ countdown })} />}
          </Group>
          <Group title="Where it shows">
            {Array.from(new Set(Object.values(AD_SPOTS).map((s) => s.page))).map((page) => (
              <fieldset key={page}><legend className="mb-1 text-sm font-semibold text-stone-800">{page}</legend>
                {(Object.keys(AD_SPOTS) as AdSpot[]).filter((k) => AD_SPOTS[k].page === page).map((k) => <label key={k} className="flex min-h-10 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={ad.spots.includes(k)} onChange={() => set({ spots: toggle(ad.spots, k) })} className="h-5 w-5 accent-orange-600" />{AD_SPOTS[k].label}</label>)}
              </fieldset>
            ))}
            <DevicePick value={ad.device} set={(d) => set({ device: d })} />
            {ad.spots.some((s) => /^(shop|product)/.test(s)) && (
              <fieldset><legend className="mb-1 text-sm font-semibold text-stone-800">Only in these categories</legend><span className="block text-xs text-stone-600">None chosen: in all of them. This counts for shop and product pages.</span>
                <div className="mt-1 max-h-52 overflow-y-auto">{shop.withProducts.map((c) => <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={ad.categoryIds.includes(c.id)} onChange={() => set({ categoryIds: toggle(ad.categoryIds, c.id) })} className="h-5 w-5 accent-orange-600" />{c.name}</label>)}</div>
              </fieldset>
            )}
          </Group>
          <Group title="When it shows">
            <div className="grid grid-cols-2 gap-3"><Text type="date" label="First day" value={ad.start} set={(start) => set({ start })} /><Text type="date" label="Last day" value={ad.end} set={(end) => set({ end })} /></div>
            <div><span className="mb-1.5 block text-sm font-semibold text-stone-800">Days of the week</span><div className="flex flex-wrap gap-1.5">{DAYS.map((d, i) => { const on = !ad.days.length || ad.days.includes(i); return <button key={d} type="button" aria-pressed={on} onClick={() => { const next = toggle(ad.days.length ? ad.days : [0, 1, 2, 3, 4, 5, 6], i); set({ days: next.length === 7 || !next.length ? [] : next.sort() }); }} className={`h-10 w-12 rounded-lg text-sm font-semibold ${on ? "bg-orange-600 text-white" : "border border-stone-300 text-stone-600"}`}>{d}</button>; })}</div></div>
          </Group>
          <button type="button" className={`${button} text-red-700`} onClick={() => remove(ad)}><Trash2 className="h-4 w-4" />Delete this ad</button>
        </Split>
      </AdminLayout>
    );
  }

  const small = "flex h-11 w-11 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100";
  return (
    <AdminLayout>
      <PageTitle title="Ads"><SaveBar editor={editor} /></PageTitle>
      <span className="mb-2 block text-sm font-semibold text-stone-800">New ad</span>
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(Object.keys(AD_KINDS) as AdKind[]).map((k) => { const Icon = ICONS[k]; return <button key={k} type="button" onClick={() => add(k)} className="rounded-2xl border border-stone-200 bg-white p-4 text-left hover:border-orange-500"><Icon className="h-6 w-6 text-orange-600" /><b className="mt-2 block text-[15px]">{AD_KINDS[k].label}</b><span className="text-xs text-stone-600">{AD_KINDS[k].help}</span></button>; })}
      </div>
      {ads.length ? (
        <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {ads.map((a) => {
            const state = STATE[adState(a)];
            const Icon = ICONS[a.kind];
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 md:px-5">
                <button type="button" onClick={() => setOpenId(a.id)} className="flex min-w-0 flex-1 basis-60 items-center gap-3 text-left">
                  <Icon className="h-5 w-5 shrink-0 text-orange-600" />
                  <span className="min-w-0"><b className="block truncate text-[15px]">{a.name || a.title || "No name"}</b><span className="block text-xs text-stone-600">{a.spots.map((s) => `${AD_SPOTS[s].page}: ${AD_SPOTS[s].label.toLowerCase()}`).join("; ") || "No place chosen"}{a.device !== "all" && `. ${a.device === "phone" ? "Phones only" : "Computers only"}`}{(a.start || a.end) && `. ${a.start || "now"} to ${a.end || "no end"}`}</span></span>
                </button>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${state[1]}`}>{state[0]}</span>
                <span className="flex items-center">
                  <span className="w-14"><Toggle label="" value={a.on} set={(on) => editor.change((d) => { d.ads.find((x) => x.id === a.id)!.on = on; })} /></span>
                  <button type="button" className={small} onClick={() => setOpenId(a.id)} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                  <button type="button" className={small} onClick={() => editor.change((d) => { d.ads.unshift({ ...a, id: newId(), name: `${a.name || a.title} copy`, on: false }); })} aria-label="Copy"><Copy className="h-4 w-4" /></button>
                  <button type="button" className={small} onClick={() => remove(a)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                </span>
              </li>
            );
          })}
        </ul>
      ) : <div className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-600"><Megaphone className="mx-auto mb-2 h-8 w-8" />No ads. Choose a kind above to make one.</div>}
      <Link href="/admin/create" className={`${primary} mt-6`}><ImageIcon className="h-4 w-4" />Make an ad picture</Link>
    </AdminLayout>
  );
}
