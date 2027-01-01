import { usePageMeta } from "@/hooks/usePageMeta";

export default function Terms() {
  usePageMeta({
    title: "Terms & Conditions",
    description: "Terms of use for Passmartshop. Please read before using our website.",
    canonicalPath: "/terms",
  });
  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-r from-orange-500 to-orange-700 text-white py-8 md:py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-2xl sm:text-2xl md:text-4xl font-bold mb-2">Terms &amp; Conditions</h1>
          <p className="text-white/90 max-w-2xl">
            Please read these terms carefully before using Passmartshop.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl space-y-8 text-gray-700">
          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">1. Use of the Website</h2>
            <p>
              By accessing or using this website, you agree to comply with these Terms &amp;
              Conditions and all applicable laws. If you do not agree, please do not use the site.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">2. Orders &amp; Pricing</h2>
            <ul className="list-disc list-inside space-y-1">
              <li>All prices are displayed in the relevant local currency and may change without notice.</li>
              <li>We reserve the right to cancel or reject an order if a product is mispriced or unavailable.</li>
              <li>An order is confirmed only after you receive an order confirmation from us.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">3. Payments</h2>
            <p>
              We support various payment methods including mobile money and card payments. All
              payments must be authorized and completed before we dispatch your order, unless
              otherwise agreed (e.g., payment on delivery or pickup where available).
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">4. Limitation of Liability</h2>
            <p>
              Passmartshop is not liable for indirect, incidental, or consequential damages arising
              from the use of our website or products, to the maximum extent permitted by law.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">5. Shipping &amp; Returns</h2>
            <p>
              Delivery timelines and return eligibility are described in our{" "}
              <a href="/shipping-policy" className="text-orange-600 hover:underline">
                Shipping Policy
              </a>{" "}
              and{" "}
              <a href="/refund-policy" className="text-orange-600 hover:underline">
                Refund Policy
              </a>
              . By placing an order you agree to those policies as well.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">6. Changes to These Terms</h2>
            <p>
              We may update these Terms &amp; Conditions from time to time. Continued use of the
              website after changes means you accept the updated terms.
            </p>
          </section>

          <section>
            <h2 className="text-lg sm:text-lg md:text-xl font-bold mb-3">7. Contact</h2>
            <p>
              Questions about these terms: Passmartshop, KG Shopping Mall,
              Opposite Mwariro Market, Kariokor, Nairobi ·{" "}
              <a href="mailto:support@passmartshop.com" className="text-orange-600 hover:underline">
                support@passmartshop.com
              </a>{" "}
              ·{" "}
              <a href="tel:+254740730781" className="text-orange-600 hover:underline">
                0740730781
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

