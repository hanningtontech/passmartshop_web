import { FormEvent, useEffect, useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import WhatsAppIcon from "@/components/store/WhatsAppIcon";
import { SITE_URL, STORE_ADDRESS } from "@/config/site";
import { useStore } from "@/contexts/SettingsContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { whatsappLink } from "@/lib/storeSettings";

export default function Contact() {
  const { settings: { shop } } = useStore();
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  usePageMeta({ title: "Contact Us", description: `Call, WhatsApp or visit ${shop.name}: ${shop.address}.`, canonicalPath: "/contact" });

  useEffect(() => {
    const base = SITE_URL.replace(/\/$/, "");
    const { display: _display, ...address } = STORE_ADDRESS;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "LocalBusiness", name: shop.name, url: base, telephone: shop.phone, email: shop.email, image: `${base}/og-default.jpg`, address: { "@type": "PostalAddress", ...address }, areaServed: ["Nairobi", "Thika", "Kenya"] });
    document.head.appendChild(el);
    return () => el.remove();
  }, [shop]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    window.open(whatsappLink(shop, `Hello ${shop.name}${name.trim() ? `, this is ${name.trim()}` : ""}.\n${text.trim()}`), "_blank", "noopener");
  };
  const row = "flex min-h-14 items-center gap-4 px-5 py-4";
  const icon = "h-5 w-5 shrink-0 text-orange-600";
  const field = "mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base font-normal outline-none focus:border-orange-500";
  return (
    <div className="container py-6 md:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-3xl md:text-5xl">Contact us</h1>
      <div className="mt-6 grid gap-6 md:mt-9 md:grid-cols-2 md:gap-10">
        <div>
          <ul className="divide-y divide-stone-200 overflow-hidden rounded-3xl border border-stone-200 bg-white text-stone-900">
            <li><a href={`tel:${shop.phone.replace(/\s/g, "")}`} className={`${row} hover:bg-orange-50`}><Phone className={icon} /><b>{shop.phone}</b></a></li>
            <li><a href={whatsappLink(shop, `Hello ${shop.name}, `)} target="_blank" rel="noopener" className={`${row} hover:bg-orange-50`}><WhatsAppIcon className={icon} /><b>WhatsApp</b></a></li>
            {shop.email && <li><a href={`mailto:${shop.email}`} className={`${row} break-all hover:bg-orange-50`}><Mail className={icon} />{shop.email}</a></li>}
            <li className={row}><MapPin className={icon} />{shop.address}</li>
            {shop.hours && <li className={row}><Clock className={icon} />{shop.hours}</li>}
          </ul>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`} target="_blank" rel="noopener" className="mt-4 inline-flex h-12 items-center rounded-xl border border-stone-300 px-5 text-sm font-semibold text-stone-800 hover:border-orange-500">Open in Google Maps</a>
        </div>
        <form onSubmit={send} className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 md:p-7">
          <h2 className="text-xl font-bold sm:text-xl md:text-2xl">Write to us</h2>
          <label className="block text-sm font-semibold">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${field} h-12`} /></label>
          <label className="block text-sm font-semibold">Message<textarea value={text} onChange={(e) => setText(e.target.value)} required rows={5} className={`${field} py-3`} /></label>
          <button className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-700 font-semibold text-white hover:bg-green-800"><WhatsAppIcon />Send on WhatsApp</button>
        </form>
      </div>
    </div>
  );
}
