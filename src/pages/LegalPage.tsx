import React from 'react';
import { STORE_CONFIG } from '../data/storeConfig';

interface LegalPageProps {
  type: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const isPrivacy = type === 'privacy';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <p className="text-xs font-semibold text-[#C2271D] mb-2">
        {isPrivacy ? 'Data Protection' : 'Ordering Guidelines'}
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-3">
        {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
      </h1>
      <p className="text-xs text-[#52525B] mb-10">Last updated: March 2026</p>

      <div className="bg-white rounded-2xl border border-[#E6DFD3] p-7 sm:p-10 space-y-7 text-sm text-[#3F3F46] leading-relaxed">
        {isPrivacy ? (
          <>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">1. Information We Collect</h2>
              <p>
                When you browse {STORE_CONFIG.brandName} or prepare a food order, details you enter—such as your name, phone/WhatsApp number, delivery area, street address, and optional email—are stored locally in your browser so future checkouts remain fast and convenient.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">2. How Your Order Details Are Used</h2>
              <p>
                Order summaries you choose to send via WhatsApp are formatted directly inside your device and passed to our business WhatsApp line ({STORE_CONFIG.displayPhone}) solely to confirm, prepare, and deliver your food. We never sell or rent customer details to third parties.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">3. Browser Storage</h2>
              <p>
                We use standard browser localStorage to preserve your shopping cart, saved favorites, promo codes, and recent order receipts between visits. You may clear this data anytime through your browser settings.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">4. Contact Us About Privacy</h2>
              <p>
                If you have questions about your personal details, email us at{' '}
                <a href={`mailto:${STORE_CONFIG.email}`} className="text-[#C2271D] underline">
                  {STORE_CONFIG.email}
                </a>{' '}
                or message us on WhatsApp at {STORE_CONFIG.displayPhone}.
              </p>
            </section>
          </>
        ) : (
          <>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">1. Menu Pricing &amp; Availability</h2>
              <p>
                All menu prices on {STORE_CONFIG.brandName} are listed in Pakistani Rupees (PKR / Rs.). Because dishes are prepared fresh from daily ingredients, occasional items may temporarily sell out during peak evening hours.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">2. Order Confirmation</h2>
              <p>
                Submitting a checkout form generates an order reference for your convenience. Orders sent via WhatsApp are officially confirmed once our kitchen team acknowledges your message and shares an estimated delivery time.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">3. Delivery &amp; Promotional Offers</h2>
              <p>
                Standard delivery fee is Rs. {STORE_CONFIG.delivery.standardFee}, waived automatically on orders of Rs. {STORE_CONFIG.delivery.freeThreshold.toLocaleString('en-PK')} or more. The complimentary Fresh Mint Raita promotion applies automatically with any Chicken Karahi order and cannot be exchanged for cash.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">4. Allergies &amp; Spice Preferences</h2>
              <p>
                Our kitchen handles dairy, wheat/gluten, eggs, and tree nuts (in select malai recipes). Please mention any dietary restrictions or spice notes before confirming your order.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
