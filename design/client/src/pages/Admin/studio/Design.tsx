import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import AdminLayout, { PageTitle } from "@/components/AdminLayout";
import { useShopData } from "@/hooks/useShopData";
import { blankSlide, datesRunning, HomeSection, newId, section, SECTION_LABELS, SectionType, Slide, StoreSettings } from "@/lib/storeSettings";
import { SORTS } from "@/pages/Shop";
import { Editor, Preview, SaveBar, Split, useEditor } from "./editor";
import { Area, button, CategoryPick, Choice, DevicePick, Group, input, Lines, LinkPick, moved, Num, PicturePick, Points, ProductPick, Row, Text, Toggle, TonePick } from "./fields";
import { DESIGNS, SIZES } from "./poster";

type Part = { s: StoreSettings; set: (patch: (s: StoreSettings) => void) => void };

const TABS = {
  home: ["Homepage", "/"],
  banner: ["Main banner", "/"],
  header: ["Top of the page", "/"],
  listing: ["Product lists", "/shop"],
  product: ["Product page", ""],
  flash: ["Flash sale", "/flash-sale"],
  shop: ["Shop details", "/contact"],
  delivery: ["Delivery and payment", "/cart"],
  posting: ["Posts", "/"],
  credit: ["Website credit", "/about"],
} as const;
type Tab = keyof typeof TABS;

function Opener({ title, note, children, start = false }: { title: string; note?: string; children: React.ReactNode; start?: boolean }) {
  const [open, setOpen] = useState(start);
  return <div><button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-11 w-full items-center justify-between gap-2 text-left"><span className="min-w-0"><b className="block truncate text-sm">{title}</b>{note && <span className="text-xs text-stone-600">{note}</span>}</span><ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} /></button>{open && <div className="space-y-4 pb-4 pt-2">{children}</div>}</div>;
}

function HomeTab({ s, set }: Part) {
  const list = s.home.sections;
  const edit = (i: number, patch: Partial<HomeSection>) => set((n) => Object.assign(n.home.sections[i], patch));
  const [add, setAdd] = useState<SectionType>("category");
  return (
    <Group title="Parts of the homepage" help="Use the arrows to change the order.">
      <div className="divide-y divide-stone-200">
        {list.map((h, i) => (
          <Row key={h.id} up={i ? () => set((n) => { n.home.sections = moved(n.home.sections, i, -1); }) : undefined} down={i < list.length - 1 ? () => set((n) => { n.home.sections = moved(n.home.sections, i, 1); }) : undefined} remove={() => set((n) => { n.home.sections.splice(i, 1); })}>
            <Opener title={h.title || SECTION_LABELS[h.type]} note={`${SECTION_LABELS[h.type]}${h.on ? "" : ", hidden"}`}>
              <Toggle label="Show this part" value={h.on} set={(on) => edit(i, { on })} />
              {!["categoryRows", "trust"].includes(h.type) && <Text label="Title" value={h.title} set={(title) => edit(i, { title })} />}
              {h.type === "category" && <CategoryPick value={h.categoryId} set={(categoryId) => edit(i, { categoryId })} />}
              {h.type === "picked" && <ProductPick many label="Products" value={h.productIds} set={(productIds) => edit(i, { productIds })} />}
              {!["categories", "trust", "whatsapp"].includes(h.type) && <div className="grid grid-cols-2 gap-3"><Num label="How many products" value={h.limit} min={2} max={40} set={(limit) => edit(i, { limit })} /><Choice label="Shape" value={h.layout} set={(layout) => edit(i, { layout })} options={[["row", "Row that slides"], ["grid", "Grid"]] as const} /></div>}
              <DevicePick value={h.device} set={(device) => edit(i, { device })} />
            </Opener>
          </Row>
        ))}
      </div>
      <div className="flex gap-2"><select aria-label="Part to add" value={add} onChange={(e) => setAdd(e.target.value as SectionType)} className={input}>{Object.entries(SECTION_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button type="button" className={button} onClick={() => set((n) => { n.home.sections.push({ ...section(add, add === "category" ? "" : SECTION_LABELS[add]), id: newId() }); })}><Plus className="h-4 w-4" />Add</button></div>
      <Opener title="Text of “Why shop with us”"><Points label="Points" value={s.trust} set={(v) => set((n) => { n.trust = v; })} /></Opener>
    </Group>
  );
}

function BannerTab({ s, set }: Part) {
  const shop = useShopData();
  const { hero } = s;
  const edit = (i: number, patch: Partial<Slide>) => set((n) => Object.assign(n.hero.slides[i], patch));
  return (
    <>
      <Group>
        <Toggle label="Show the main banner" value={hero.on} set={(v) => set((n) => { n.hero.on = v; })} />
        <Toggle label="Fill it by itself" help="Adds flash deals and featured products after your own slides" value={hero.auto} set={(v) => set((n) => { n.hero.auto = v; })} />
        <Toggle label="Two small products beside it" help="On computers" value={hero.sideOn} set={(v) => set((n) => { n.hero.sideOn = v; })} />
        <Num label="Seconds per slide" value={hero.seconds} min={3} max={30} set={(v) => set((n) => { n.hero.seconds = v; })} />
      </Group>
      <Group title="Your own slides">
        <div className="divide-y divide-stone-200">
          {hero.slides.map((d, i) => (
            <Row key={d.id} up={i ? () => set((n) => { n.hero.slides = moved(n.hero.slides, i, -1); }) : undefined} down={i < hero.slides.length - 1 ? () => set((n) => { n.hero.slides = moved(n.hero.slides, i, 1); }) : undefined} remove={() => set((n) => { n.hero.slides.splice(i, 1); })}>
              <Opener start={!d.title && !d.productId && !d.image} title={d.title || shop.byProductId.get(d.productId)?.name || "New slide"} note={!d.on ? "Hidden" : !datesRunning(d.start, d.end) ? "Not in its dates" : d.kind === "picture" ? "Picture" : "Product or words"}>
                <Toggle label="Show this slide" value={d.on} set={(on) => edit(i, { on })} />
                <Choice label="Kind" value={d.kind} set={(kind) => edit(i, { kind })} options={[["product", "Product or words"], ["picture", "My own picture"]] as const} />
                {d.kind === "picture" ? (
                  <><PicturePick label="Picture for computers" help="Wide, about 1600 × 750" value={d.image} set={(image) => edit(i, { image })} /><PicturePick label="Picture for phones" help="About 1080 × 720" value={d.phoneImage} set={(phoneImage) => edit(i, { phoneImage })} /></>
                ) : (
                  <><ProductPick label="Product" value={d.productId ? [d.productId] : []} set={([productId = ""]) => edit(i, { productId })} /><Text label="Small text above" value={d.label} set={(label) => edit(i, { label })} /><Text label="Headline" help="Empty: the product name" value={d.title} set={(title) => edit(i, { title })} /><Text label="Text" help="On tablets and computers" value={d.text} set={(text) => edit(i, { text })} /><Text label="Button" value={d.cta} set={(cta) => edit(i, { cta })} /><TonePick value={d.tone} set={(tone) => edit(i, { tone })} /></>
                )}
                <LinkPick value={d.link} set={(link) => edit(i, { link })} auto="The product" />
                <div className="grid grid-cols-2 gap-3"><Text type="date" label="First day" value={d.start} set={(start) => edit(i, { start })} /><Text type="date" label="Last day" value={d.end} set={(end) => edit(i, { end })} /></div>
              </Opener>
            </Row>
          ))}
        </div>
        <button type="button" className={button} onClick={() => set((n) => { n.hero.slides.push(blankSlide()); })}><Plus className="h-4 w-4" />Add a slide</button>
      </Group>
    </>
  );
}

function Panel({ tab, s, set }: Part & { tab: Tab }) {
  switch (tab) {
    case "home": return <HomeTab s={s} set={set} />;
    case "banner": return <BannerTab s={s} set={set} />;
    case "header": return (
      <Group>
        <Lines label="Messages in the orange line" help="They change every few seconds." value={s.header.messages} set={(v) => set((n) => { n.header.messages = v; })} add="Add a message" />
        <Lines label="Popular searches" help="Shown when someone taps the search box." value={s.header.searches} set={(v) => set((n) => { n.header.searches = v; })} add="Add a search" />
        <Toggle label="Category line under the search" help="On computers" value={s.header.showCategoryBar} set={(v) => set((n) => { n.header.showCategoryBar = v; })} />
        <Toggle label="Round WhatsApp button" value={s.header.whatsappButton} set={(v) => set((n) => { n.header.whatsappButton = v; })} />
      </Group>
    );
    case "listing": return (
      <>
        <Group title="How products are listed">
          <div className="grid grid-cols-2 gap-3">
            <Choice label="Side by side, phone" value={s.listing.phoneColumns} set={(v) => set((n) => { n.listing.phoneColumns = v; })} options={[[1, "1"], [2, "2"]] as const} />
            <Choice label="Side by side, computer" value={s.listing.computerColumns} set={(v) => set((n) => { n.listing.computerColumns = v; })} options={[[3, "3"], [4, "4"], [5, "5"]] as const} />
            <Num label="Products before “Show more”" value={s.listing.perPage} min={8} max={100} set={(v) => set((n) => { n.listing.perPage = v; })} />
            <Choice label="First order" value={s.listing.sort} set={(v) => set((n) => { n.listing.sort = v; })} options={Object.entries(SORTS)} />
            <Choice label="Photos" value={s.listing.imageFit} set={(v) => set((n) => { n.listing.imageFit = v; })} options={[["cover", "Fill the square"], ["contain", "Show the whole photo"]] as const} />
            <Choice label="Cart button" value={s.listing.cardButton} set={(v) => set((n) => { n.listing.cardButton = v; })} options={[["button", "Full button"], ["icon", "Small plus"], ["none", "None"]] as const} />
          </div>
          <Toggle label="Show if it is in stock" value={s.listing.showStock} set={(v) => set((n) => { n.listing.showStock = v; })} />
          <Toggle label="Show discount and New labels" value={s.listing.showBadges} set={(v) => set((n) => { n.listing.showBadges = v; })} />
          <Toggle label="Show stars" help="From real customer reviews" value={s.listing.showRating} set={(v) => set((n) => { n.listing.showRating = v; })} />
          <Toggle label="Hide products that are out of stock" value={s.listing.hideOutOfStock} set={(v) => set((n) => { n.listing.hideOutOfStock = v; })} />
        </Group>
        <Group><ProductPick many label="Always first" help="These come first wherever they are listed as Recommended." value={s.listing.pinned} set={(v) => set((n) => { n.listing.pinned = v; })} /></Group>
      </>
    );
    case "product": return (
      <>
        <Group title="Buttons">
          <Toggle label="Buy now" value={s.product.buyNow} set={(v) => set((n) => { n.product.buyNow = v; })} />
          <Toggle label="Order on WhatsApp" value={s.product.whatsapp} set={(v) => set((n) => { n.product.whatsapp = v; })} />
          <Toggle label="Buttons stay at the bottom on phones" value={s.product.stickyBar} set={(v) => set((n) => { n.product.stickyBar = v; })} />
          <Toggle label="Share" value={s.product.showShare} set={(v) => set((n) => { n.product.showShare = v; })} />
          <Area rows={6} label="WhatsApp message" help="{product}, {price}, {quantity} and {link} are filled in." value={s.product.whatsappMessage} set={(v) => set((n) => { n.product.whatsappMessage = v; })} />
        </Group>
        <Group title="Details">
          <Choice label="Description, specifications and reviews" value={s.product.details} set={(v) => set((n) => { n.product.details = v; })} options={[["open", "Under each other"], ["tabs", "In tabs"]] as const} />
          <Toggle label="Show how many are left" value={s.product.showStockCount} set={(v) => set((n) => { n.product.showStockCount = v; })} />
          <Toggle label="Show the product code" value={s.product.showSku} set={(v) => set((n) => { n.product.showSku = v; })} />
          <Toggle label="Customer reviews" value={s.product.reviews} set={(v) => set((n) => { n.product.reviews = v; })} />
          <Toggle label="Similar products" value={s.product.related} set={(v) => set((n) => { n.product.related = v; })} />
          {s.product.related && <Text label="Title of similar products" value={s.product.relatedTitle} set={(v) => set((n) => { n.product.relatedTitle = v; })} />}
        </Group>
        <Group><Points label="Points under the buttons" value={s.product.points} set={(v) => set((n) => { n.product.points = v; })} /></Group>
      </>
    );
    case "flash": return (
      <Group help="Choose which products are in the sale, and their price, under Products." title="Flash sale">
        <Toggle label="Flash sale is on" value={s.flash.on} set={(v) => set((n) => { n.flash.on = v; })} />
        <Text label="Title" value={s.flash.title} set={(v) => set((n) => { n.flash.title = v; })} />
        <Text label="Text" value={s.flash.text} set={(v) => set((n) => { n.flash.text = v; })} />
        <Text type="datetime-local" label="Ends on, Kenya time" help="After this time the normal prices come back by themselves." value={s.flash.end.slice(0, 16)} set={(v) => set((n) => { n.flash.end = v; })} />
      </Group>
    );
    case "shop": return (
      <Group>
        {([["name", "Shop name"], ["tagline", "Short line"], ["phone", "Phone"], ["whatsapp", "WhatsApp number, with 254"], ["email", "Email"], ["address", "Address"], ["hours", "Opening hours"], ["tiktok", "TikTok address"], ["facebook", "Facebook address"], ["instagram", "Instagram address"]] as const).map(([k, l]) => <Text key={k} label={l} value={s.shop[k]} set={(v) => set((n) => { n.shop[k] = v; })} />)}
        <Area label="About the shop" value={s.shop.about} set={(v) => set((n) => { n.shop.about = v; })} />
      </Group>
    );
    case "delivery": return (
      <Group>
        <Lines label="Places with free delivery" value={s.delivery.freeAreas} set={(v) => set((n) => { n.delivery.freeAreas = v; })} add="Add a place" />
        <Num label="Delivery elsewhere, KSh" value={s.delivery.outsideFee} set={(v) => set((n) => { n.delivery.outsideFee = v; })} />
        {([["insideText", "Text about free delivery"], ["outsideText", "Text about other places"], ["returnsText", "Text about returns"], ["paymentText", "Text about payment"], ["mpesaNumber", "M-Pesa number for Send Money"], ["mpesaName", "Name on M-Pesa"]] as const).map(([k, l]) => <Text key={k} label={l} value={s.delivery[k]} set={(v) => set((n) => { n.delivery[k] = v; })} />)}
      </Group>
    );
    case "posting": return (
      <Group title="Pictures and posts" help="What the picture maker starts with.">
        <div className="grid grid-cols-2 gap-3">
          <Choice label="Size" value={s.posting.defaultSize} set={(v) => set((n) => { n.posting.defaultSize = v; })} options={Object.entries(SIZES).map(([k, v]) => [k, v.label] as const)} />
          <Choice label="Design" value={s.posting.defaultDesign} set={(v) => set((n) => { n.posting.defaultDesign = v; })} options={Object.entries(DESIGNS)} />
        </div>
        <Toggle label="Price" value={s.posting.showPrice} set={(v) => set((n) => { n.posting.showPrice = v; })} />
        <Toggle label="Phone number" value={s.posting.showPhone} set={(v) => set((n) => { n.posting.showPhone = v; })} />
        <Toggle label="Address" value={s.posting.showAddress} set={(v) => set((n) => { n.posting.showAddress = v; })} />
        <Toggle label="Link to the product" value={s.posting.showLink} set={(v) => set((n) => { n.posting.showLink = v; })} />
        <Area rows={9} label="Text of a post" help="{product}, {price}, {text}, {delivery}, {phone}, {address}, {link} and {hashtags} are filled in." value={s.posting.template} set={(v) => set((n) => { n.posting.template = v; })} />
        <Area label="Hashtags" value={s.posting.hashtags} set={(v) => set((n) => { n.posting.hashtags = v; })} />
      </Group>
    );
    default: return (
      <Group title="Website credit" help="The TechantMedia card at the bottom of the shop.">
        <Toggle label="Show it" value={s.credit.on} set={(v) => set((n) => { n.credit.on = v; })} />
        {([["title", "Title"], ["text", "Text"], ["button", "Button"], ["link", "Address"]] as const).map(([k, l]) => <Text key={k} label={l} value={s.credit[k]} set={(v) => set((n) => { n.credit[k] = v; })} />)}
      </Group>
    );
  }
}

export function Loading({ editor }: { editor: Editor }) {
  return <AdminLayout><div className="py-20 text-center text-stone-600">{editor.error ? <>The settings did not load. <button type="button" className={`${button} ml-2`} onClick={() => void editor.load()}>Try again</button></> : "Loading"}</div></AdminLayout>;
}

export default function Design() {
  const editor = useEditor();
  const shop = useShopData();
  const [tab, setTab] = useState<Tab>("home");
  const [device, setDevice] = useState<"phone" | "computer">("phone");
  if (!editor.draft) return <Loading editor={editor} />;
  const { settings, ads } = editor.draft;
  const path = TABS[tab][1] || `/product/${shop.ranked[0]?.id ?? ""}`;
  return (
    <AdminLayout wide>
      <PageTitle title="Shop design"><SaveBar editor={editor} /></PageTitle>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:flex-wrap md:px-0" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} type="button" role="tab" aria-selected={t === tab} onClick={() => setTab(t)} className={`h-11 shrink-0 rounded-xl px-4 text-sm font-semibold ${t === tab ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700 hover:border-orange-500"}`}>{TABS[t][0]}</button>)}
      </div>
      <Split preview={<Preview settings={settings} ads={ads} path={path} device={device} setDevice={setDevice} />}>
        <Panel tab={tab} s={settings} set={(patch) => editor.change((d) => patch(d.settings))} />
      </Split>
    </AdminLayout>
  );
}
