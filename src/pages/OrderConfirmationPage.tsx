import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const OrderConfirmationPage: React.FC = () => {
  const { navigate, lastOrder } = useStore();
  const customerName = lastOrder?.customer?.fullName?.trim();

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
      <div className="bg-white rounded-3xl border border-[#E6DFD3] p-8 sm:p-12 shadow-sm text-center">
        <div className="w-20 h-20 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-11 h-11" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-3">
          {customerName ? `Thank You, ${customerName}! 🎉` : 'Thank You! 🎉'}
        </h1>
        <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-md mx-auto mb-8">
          Your order has been received. Please press Send in WhatsApp to complete your order, we will confirm shortly.
        </p>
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
