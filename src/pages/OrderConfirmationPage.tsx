import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ESTIMATED_DELIVERY_NOTE, ESTIMATED_DELIVERY_TEXT } from '../utils/shopHours';
import {
  buildWhatsAppUrl,
  createGeneralWhatsAppMessage,
  createOrderRecordWhatsAppMessage,
} from '../utils/whatsapp';

export const OrderConfirmationPage: React.FC = () => {
  const { navigate, lastOrder } = useStore();
  const customerName = lastOrder?.customer?.fullName?.trim();
  const orderNumber = lastOrder?.id?.trim();

  const whatsappUrl = useMemo(() => {
    const message = lastOrder
      ? createOrderRecordWhatsAppMessage(lastOrder)
      : createGeneralWhatsAppMessage();
    return buildWhatsAppUrl(message);
  }, [lastOrder]);

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
      <div className="bg-white rounded-3xl border border-[#E6DFD3] p-8 sm:p-12 shadow-sm text-center">
        <div className="w-20 h-20 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-11 h-11" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-3">
          {customerName ? `Thank You, ${customerName}! 🎉` : 'Thank You! 🎉'}
        </h1>
        {orderNumber && (
          <p className="inline-block px-4 py-1.5 rounded-full bg-[#FFF6EC] border border-[#FED7AA] text-sm font-bold text-[#0F172A] tabular-nums mb-4">
            Your Order No: {orderNumber}
          </p>
        )}
        <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-md mx-auto mb-5">
          Your order has been received. Please press Send in WhatsApp to complete your order, we will confirm shortly.
        </p>

        <div className="mb-6">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 px-6 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] text-white text-base sm:text-lg font-extrabold inline-flex items-center justify-center gap-3 shadow-lg shadow-[#16A34A]/25 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-6 h-6 shrink-0" />
            <span dir="rtl">واٹس ایپ پر آرڈر بھیجیں</span>
          </a>
        </div>

        <div className="mb-7 space-y-1">
          <p className="text-sm font-semibold text-[#0F172A]">
            {ESTIMATED_DELIVERY_TEXT}
          </p>
          <p className="text-xs text-[#71717A]">
            {ESTIMATED_DELIVERY_NOTE}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-7 py-3.5 rounded-xl bg-[#0F172A] hover:bg-[#C2271D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          Back to Home
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
