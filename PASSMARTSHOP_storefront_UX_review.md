# PASSMARTSHOP storefront UX review

**Dec 15, 2026** · @Hani

Passmartshop has a solid base: a clean product card, WhatsApp ordering, pay on delivery, and free delivery in Nairobi and Thika. Three things hold customers back. The shop downloads the whole catalogue several times per visit. Checkout asks for email but not a delivery address. And some things on the page look broken (an expired timer, a dead newsletter form).

## Top 10 fixes, in priority order

1. Checkout contact and address: phone required, email optional, add estate or street and landmark.
2. M-Pesa: label the number correctly now. Move to Till or Paybill with STK Push next.
3. Stop downloading the full catalogue in the header, the flash strip, the home page and the shop page. Query only what's shown.
4. Real image thumbnails (WebP, about 400 px). The current `?w=` sizes probably return full-size files.
5. Hide the flash sale once its timer runs out. It's set to 1 April 2026.
6. A "Recommended" default sort, ranked by sales, newness and deals, with in-stock items first and a daily rotation.
7. Sticky Add to Cart and WhatsApp bar on product pages on phones.
8. Home page rebuilt products-first: search, categories, flash deals, best sellers, new arrivals, category rows.
9. Keep shop filters, sort and page in the URL, and scroll to the top when the page changes.
10. Make every claim true: support hours, the returns window, working Track Order, no dead forms.

## How this review was done

This first version comes from reading the storefront code in `design/client/src`: the home, shop, product, cart and checkout pages, the header, the product card and the image helpers. Every finding points to the file it comes from.

The hands-on browser pass at mobile (375 px), tablet (768 px) and desktop widths hasn't been done yet. No browser on your computer was reachable during this session, and the cloud workspace isn't allowed to load passmartshop.com. That pass will add screenshots, measured load times and page weight, and confirm the points marked (confirm live).

## Speed and data usage

The biggest speed problem is that the browser downloads the whole product catalogue several times on every visit. On a mid-range phone with a bundle, this is probably the main cost. As the catalogue grows, each visit gets slower, and Firestore read charges go up too.

### What runs on the page

| File | What it downloads from Firestore |
|------|----------------------------------|
| Header categories menu (every page) — `components/Layout.tsx:184` | Up to 250 full products, only to pick one image per category |
| Header tag chips (every page) — `hooks/useProductTags.ts` | Up to 150 full products, only to read their tags |
| Flash deals strip (every page) — `components/FlashSaleStrip.tsx:50` | Every product, then keeps only flash-sale ones |
| Home page — `pages/Home.tsx:57` | Every product, to show 4 featured, 4 new and 8 flash items |
| Shop page — `pages/Shop.tsx:76` | Every product, then filters and sorts on the phone |

One home-page visit pulls the full catalogue at least twice, plus 400 more product records, with full descriptions and specs, just to show about 16 cards.

### Fixes, in order of payoff

1. Query only what each section shows. For example, `where("featured","==",true)` with `limit(8)`, `where("flashSale","==",true)`, or `orderBy("createdAt","desc")` with `limit(8)`.
2. Load the catalogue once, then share it. A single cached query (React Query is already installed) can feed the header, the strip and the page.
3. Keep a small "listing" version of each product (name, price, compare-at price, thumbnail, stock, flags). The admin can write it to a separate collection or one summary document. Cards then never download descriptions and specs.
4. Store category images on the category record itself, so the menu doesn't need to scan products.
5. Paginate the shop with Firestore cursors (`startAfter`) and "Load more", instead of downloading everything and slicing 50 at a time.

**Images (confirm live):** `lib/imageUtils.ts` builds srcset by adding `?w=240`, `?w=480` and so on to Backblaze URLs. Backblaze B2 doesn't resize images, so every size is probably the same full-resolution file. Each size also gets its own cache entry. The progressive loader also requests a `-low` copy of every image first, which fails if those files don't exist. Use real resized WebP thumbnails, about 400 px for cards and 1000 px for the product page. They can be made at upload time or through an image CDN such as Cloudflare Images or ImageKit. On listing pages, this is usually the single largest data saving.

### Other speed and smoothness points

- The header tag row auto-scrolls forever with `requestAnimationFrame` (`Layout.tsx`, around line 140). That keeps the CPU busy on low-end Android phones and makes the row hard to tap. Make it a static, swipeable row.
- The Inter font loads from Google Fonts, which is one more connection on a slow network. Self-host it, or use the system font stack.
- `maximum-scale=1` in `index.html` stops customers from pinch-zooming product photos and small text. Remove it.
- The service worker caches only assets and same-origin images. Product images on Backblaze are cross-origin, so they aren't cached for repeat visits.

## Home page

The home page should show products and a deal within the first phone screen. Today it opens with two stacked headings ("Browse products / Shop by category", then "Categories / Home essentials for every lifestyle") and a button. On a 375 px phone, the sticky header, the announcement bar, the tag chips and the flash strip sit above those headings, so the first product card is probably two or more swipes down (confirm live).

### What's getting in the way now (`pages/Home.tsx`)

- Only 4 featured and 4 new products are shown. They are just the first ones Firestore returns, not a chosen or ranked set.
- The flash sale countdown runs to `2026-04-01` (`config/flashSale.ts`). That date has passed, so any product still flagged flashSale shows a timer stuck at 0 days 0 hrs 0 min 0 sec, on the home page and in the header strip. That looks broken and hurts trust.
- The newsletter box ("Special Offers Available") has no submit handler, so emails typed there go nowhere. Replace it with a WhatsApp channel or community link, which suits Kenyan shoppers better than email anyway.
- The trust row promises "24/7 Support" and "Hassle-free returns within 30 days". The refund policy says 7 to 30 days depending on the product. Make the claims match the policy (see Trust, below).
- First-time visitors see New Arrivals above Featured, and returning visitors see the reverse. Returning visitors are the ones who would benefit from seeing something new first.
- Section headings use `text-4xl` with `py-16` padding, which takes up most of a phone screen per section.

### Recommended home page, top to bottom on mobile

1. Slim header: menu, logo, cart, and a full-width search bar that is always visible (not hidden behind an icon). Search is how most shoppers on phones start.
2. One promo banner (optional), swipeable and at most 3 slides: a current deal, free Nairobi and Thika delivery, pay on delivery. Use real, compressed images under about 60 KB.
3. Category icons: a single horizontal scroll row of round icons, or a 4-column grid. Short names only.
4. Flash deals: a horizontal carousel of 6 to 10 discounted items with a real end time. Hide the whole section once the timer reaches zero.
5. Trust strip, one line: "Free delivery Nairobi and Thika · Pay on delivery or M-Pesa · WhatsApp 0740 730 781".
6. Best sellers: 2-column grid, 6 to 8 items, ranked by units sold.
7. New arrivals: horizontal carousel of the 10 newest products.
8. One block per top category (for example Kitchen, TVs and audio, Furniture), each a horizontal carousel of 8 with "See all".
9. Recently viewed: BehaviorContext already records views but nothing displays them. Show them for returning visitors, ideally near the top.
10. Footer: contacts, WhatsApp, policies, store location (KG Shopping Mall, Kariokor).

## Product listings, sorting and reshuffling

The shop should default to a "Recommended" order that mixes best sellers, new stock and deals, with in-stock items always first. Right now the default sort is "Newest", "Popularity" means star rating, and out-of-stock items mix in with everything else.

### Problems in `pages/Shop.tsx`

- "Newest" may not sort at all (confirm live). It runs `new Date(a.createdAt)`. If the admin saves `createdAt` as a Firestore Timestamp (the usual way), that gives an invalid date and the order is effectively random.
- "Popularity" sorts by rating. Most products have no reviews yet, so this does almost nothing. Use `soldCount`, which is already in the product type.
- Filters and sort aren't kept in the URL. If a customer opens a product and taps Back, their category, sort and page reset. They also can't share a filtered link. The home page's "View all" link to `/shop?sort=newest` is ignored, because only category and search are read.
- "Next" page doesn't scroll to the top. The customer stays at the bottom of the new page of 50 and has to scroll up. On mobile, "Load more" (or infinite scroll) is the better pattern.
- Only top-level categories can be filtered. There's no way to narrow to a subcategory such as Kitchen → Cookware.
- If loading fails, customers see a developer message about `.env` `VITE_FIREBASE_*` and Firestore rules. Show "We couldn't load products. Check your connection and try again", with a Retry button.

### How to list products (cards)

- Keep the 2-column grid on phones. It's the right density, and ProductCard already has a good structure: image, 2-line title, price with strikethrough, stock, button.
- Change the stock line "In stock (3)" to "Only 3 left" when 5 or fewer remain, and to plain "In stock" otherwise. A bare number in brackets is confusing.
- Add "Free delivery Nairobi" or "Pay on delivery" as a small tag, and the star rating once reviews exist.
- Use a 1:1 square image on phones. The current 4:5 ratio makes cards tall, so fewer fit on one screen.
- Push out-of-stock products to the end of every list, or hide them by default.

### Reshuffling: a simple ranking that works at this size

Give each product a `rankScore` and sort "Recommended" by it. Recalculate it nightly, or whenever an order is placed (a Cloud Function or the Express backend can write it to Firestore):

`rankScore = 3·sales_30d + 2·views_7d/100 + 15·[new ≤ 14 days] + 10·[on sale] + 20·[pinned] - 1000·[out of stock]`

Then add a little rotation so the page doesn't look the same every day:

- **Pinned slots:** the admin pins up to 4 products to the top (for a supplier deal or overstock).
- **Daily rotation:** below the top 8, shuffle within score bands using a seed that changes each day. Returning shoppers see fresh items, but the order stays stable within a day, so Back and pagination still work.
- **Fair exposure for new stock:** new products get the 14-day boost, so they get seen before they have any sales.
- **Personal touch:** use the categories saved in BehaviorContext to move matching categories up for that visitor. This is already partly built for "You may also like".

**Sort options to offer:** Recommended (default), Best selling, Newest, Price low to high, Price high to low, Biggest discount.

## Product page

The product page has good foundations: a WhatsApp order button with a pre-filled message, Buy Now, variant pickers, stock-capped quantity, related products and Product structured data for Google. The main gaps are on phones.

- No sticky buy bar on mobile. Once a customer scrolls into the description, Add to Cart is off screen. Add a fixed bottom bar on phones with the price, Add to Cart and a WhatsApp icon. This is the single most valuable product-page change.
- Buttons are small. Add to Cart, Buy Now, Wishlist and Share use `size="sm"` (about 32 px tall). Make the main actions at least 44 to 48 px tall and full width on phones.
- The wishlist heart isn't saved. It's only local state (`setIsWishlisted`), so it resets when the page reloads. Either save it (to localStorage or the account) and add a Saved page, or remove it.
- There's no delivery information next to the price. Add one line under the price, for example: "Nairobi and Thika: free, 1–2 days · Elsewhere: from KSh 200, 2–5 days · Pay on delivery available". This answers the main question shoppers have before they buy.
- Description, Specs and Reviews are tabs. On phones, tabs hide content and people miss them. Use stacked sections, or accordions with Description open by default.
- Image gallery: check on a real phone that the main image can be swiped and pinch-zoomed. Hover zoom (`handleImageMouseMove`) does nothing on touch screens (confirm live).
- Make "Order on WhatsApp" more prominent. Many Kenyan shoppers prefer it, so keep it visible as the second main action, not below the fold.

## Cart and checkout

Checkout is where most sales will be lost. It asks for the wrong contact details, has no delivery address, and makes M-Pesa customers leave the page to pay. All findings are from `pages/Checkout.tsx`.

| Issue | Why it hurts | Fix |
|-------|--------------|-----|
| Email required, phone optional | Riders and support need a phone number. Many shoppers rarely check email. | Make phone required, validated as 07xx or 01xx. Make email optional. |
| No street, estate or landmark field. `shippingAddress` is just the city. | Nobody can deliver to "Nairobi". Every order needs a call to find the customer. | Add "Estate / street / building" and "Landmark or directions" fields, and an optional pickup option at Kariokor. |
| M-Pesa "Paybill/Till number" shows 0740730781 | That's a phone number, so it's a Send Money payment, not a Paybill or Till. Customers may choose the wrong M-Pesa menu. | Label it correctly ("Send Money to 0740 730 781, name …"). Better: get a Till or Paybill number and add Daraja STK Push, so the customer just types their PIN on the phone. |
| Customer pays first, then types the transaction code | They have to leave the browser mid-checkout, and the form may be lost or the code mistyped. | STK Push. Or let them place the order first and pay after, on the confirmation page. |
| Four separate policy checkboxes | Four extra taps and a wall of legal text right before paying | One line: "By placing this order you agree to our Terms, Privacy, Refund and Shipping policies", with links. |
| "Billing Information" heading, text-4xl title | Billing is a card-payment idea, and big headings push the form down on phones | Use "Your details" and a smaller title. |
| Track Order page isn't built yet (`pages/TrackOrder.tsx` says so) | After paying, customers can't check their order themselves | Send a WhatsApp or SMS confirmation with the order number. Make Track Order look up by phone number and order number. |

**Recommended checkout on mobile:** one page with three short steps. (1) Phone, name and delivery area with address and landmark. (2) Payment: M-Pesa STK or pay on delivery. (3) A sticky "Place order · KSh X" bar at the bottom. Show the delivery fee as soon as the area is chosen, which the page already does. Remember the customer's details on the device so repeat orders take seconds.

**Cart (`pages/Cart.tsx`):** the layout is fine. Show the delivery fee estimate ("Free in Nairobi and Thika") instead of "Calculated at checkout", and on phones make "Proceed to checkout" a sticky bottom button.

## Trust and accuracy

New online shoppers in Kenya decide whether to trust a shop within seconds. Every claim on the site should be true and easy to check.

- Make the promises match the policies. The home page says "24/7 Support" and "Hassle-free returns within 30 days". The refund policy says 7–30 days depending on product. Say what you can actually do, for example "Support 8am–8pm, Mon–Sat on WhatsApp" and "Returns within 7 days".
- "Fast Delivery: we deliver countrywide" should give real times. The shipping policy already says Nairobi 1–2 business days and elsewhere 2–5.
- Show the physical shop. KG Shopping Mall, Kariokor, is a strong trust signal. Put it in the footer and on the product page delivery line ("or pick up in Kariokor"), with a Google Maps link.
- Add a floating WhatsApp button on every page. The number is already in the footer. A floating button that doesn't cover the sticky buy bar is the main support channel for most Kenyan shoppers.
- Get real reviews. Ask for a review by WhatsApp a few days after delivery, and show stars on cards once a product has 3 or more reviews.
- Remove leftovers before more traffic arrives. These include the unused newsletter form, the stuck flash-sale timer, the developer error text on the shop page, and the unfinished Track Order page.

## Overall UI direction

Design for a 360–412 px Android phone on a slow connection first, then let the layout widen for tablet and desktop. Aim for a light, fast, marketplace-style shop: dense product grids, clear prices and very few decorative sections. Kenyan shoppers already know this pattern from Jumia and Kilimall, so it feels familiar, but Passmartshop can be cleaner and quicker.

### Principles

1. **Products first.** Something you can buy should be visible within one swipe on every page.
2. **One thumb.** Main actions (search, add to cart, checkout, WhatsApp) should be reachable at the bottom of the screen and at least 44 px tall.
3. **A short sticky header.** Today the sticky area stacks a utility bar, an announcement, the main header, a tag row and the flash strip. Keep one 56 px row with search, and let the rest scroll away.
4. **Add a bottom navigation bar on phones:** Home · Categories · Search · Cart · Account. It's the most familiar pattern for phone shoppers, and it frees up the header.
5. **Calm visual system.** Use orange for prices and main buttons only, with neutral greys elsewhere. Use one heading size per level (24 px on desktop, 18–20 px on phones), and section padding of 24–32 px instead of 64 px.
6. **Data-light by default.** Use small WebP thumbnails, no autoplay, no continuous animations (the flame flicker, the auto-scrolling tags) and a system font. Target first content in under 2.5 s on a 4G mid-range phone, and listing pages under about 1 MB.
7. **Every claim is true.** No timer that has run out, no form that does nothing, no promise the policies don't back up.

**Tablet (768–1024 px):** 3-column grid, filters in a slide-out panel (as now), and the sticky buy bar replaced by a sticky right-hand summary.

**Desktop:** 4–5 column grid, a filter sidebar (as now), a hover menu for categories, and the full search bar in the header.

## Action plan

### Week 1: quick fixes (each a few hours)

- [ ] Checkout: make phone required and email optional, add address and landmark fields, and correct the M-Pesa label
- [ ] Replace the four policy checkboxes with one consent line
- [ ] Hide the flash sale when its end date has passed, and set a real end date
- [ ] Remove or wire up the newsletter form. Replace the shop's developer error message.
- [ ] Make the home-page promises match the refund and support policies
- [ ] Remove `maximum-scale=1`, and stop the tag row auto-scrolling
- [ ] Scroll to the top on shop page change, and put filters and sort in the URL

### Weeks 2–3: speed and listings

- [ ] Replace the full-catalogue downloads with targeted, limited queries and one shared cache
- [ ] Add listing summaries (small product records) and category images on categories
- [ ] Generate real resized WebP thumbnails (about 400 px and 1000 px)
- [ ] Add `rankScore` and the "Recommended" default sort, with pins and daily rotation
- [ ] Fix the "Newest" sort for Firestore Timestamps, and base "Best selling" on `soldCount`

### Weeks 3–5: mobile experience

- [ ] New home page layout (see Home page above)
- [ ] Sticky buy bar on product pages, a bottom navigation bar, a floating WhatsApp button
- [ ] Daraja STK Push for M-Pesa, plus order confirmation by WhatsApp or SMS and a working Track Order
- [ ] A recently viewed row, and review requests after delivery
