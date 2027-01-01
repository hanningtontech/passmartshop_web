import { Link } from "wouter";
import WhatsAppIcon from "@/components/store/WhatsAppIcon";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { whatsappLink } from "@/lib/storeSettings";

export default function About() {
  const { settings } = useStore();
  const { shop, delivery, trust } = settings;
  usePageMeta({ title: "About Us", description: `${shop.about} ${delivery.insideText}.`, canonicalPath: "/about" });
  const facts = [
    ["Shop", shop.address],
    ["Open", shop.hours],
    ["Delivery", `${delivery.insideText}. ${delivery.outsideText}.`],
    ["Payment", delivery.paymentText],
    ["Returns", delivery.returnsText],
    ["Phone", shop.phone],
  ].filter(([, v]) => v);
  return (
    <div className="container py-6 md:py-12">
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-3xl md:text-5xl">About {shop.name}</h1>
          <p className="mt-4 text-stone-700 md:text-lg">{shop.about}</p>
          <p className="mt-4 text-stone-700">You can look at the goods in our shop in Kariokor, or order here and we bring them to you. Most of our deliveries are in Nairobi and Thika, and we send parcels to the rest of Kenya. You can pay when your order arrives.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/shop" className="inline-flex h-12 items-center rounded-xl bg-orange-600 px-6 font-semibold text-white hover:bg-orange-700">See all products</Link>
            <a href={whatsappLink(shop, `Hello ${shop.name}, `)} target="_blank" rel="noopener" className="inline-flex h-12 items-center gap-2 rounded-xl bg-green-700 px-6 font-semibold text-white hover:bg-green-800"><WhatsAppIcon />WhatsApp</a>
          </div>
        </div>
        <img src="/about-who-we-are.png" alt="Passmartshop customer support" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover" />
      </div>
      <dl className="mt-10 overflow-hidden rounded-3xl border border-stone-200 bg-white md:mt-16">
        {facts.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-stone-200 px-5 py-4 last:border-0 sm:grid-cols-[10rem_1fr] md:px-8"><dt className="text-sm text-stone-600">{k}</dt><dd className="font-medium text-stone-900">{v}</dd></div>)}
      </dl>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{trust.filter((t) => t.title).map((t) => <li key={t.title}><b className="block text-stone-900">{t.title}</b><span className="text-sm text-stone-600">{t.text}</span></li>)}</ul>
    </div>
  );
}
