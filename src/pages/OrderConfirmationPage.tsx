import React from 'react';
import { CheckCircle2, Clock, MapPin, MessageCircle, Printer, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getProductById } from '../data/menuData';
import { calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice } from '../utils/format';
import { buildWhatsAppUrl, createOrderRecordWhatsAppMessage } from '../utils/whatsapp';

export const OrderConfirmationPage: React.FC = () => {
  const { lastOrder, navigate } = useStore();

  if (!lastOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-3">No recent order found</h1>
        <p className="text-sm text-[#52525B] mb-6">
          Place an order from our menu to view your confirmation receipt here.
        </p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="px-6 py-3 rounded-xl bg-[#0F172A] text-white text-sm font-semibold cursor-pointer"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const waHref = buildWhatsAppUrl(createOrderRecordWhatsAppMessage(lastOrder));
  const paymentLabels = {
    cod: 'Cash on Delivery',
    easypaisa: 'Easypaisa',
    jazzcash: 'JazzCash',
    bank: 'Bank Transfer',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="bg-white rounded-3xl border border-[#E6DFD3] p-8 sm:p-10 shadow-sm">
        <div className="text-center pb-8 border-b border-[#E6DFD3]">
          <div className="w-16 h-16 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-xs font-semibold text-[#15803D] mb-1">Order Saved · Reference {lastOrder.id}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-2">
            Thank You, {lastOrder.customer.fullName.split(' ')[0]}!
          </h1>
          <p className="text-sm text-[#52525B] max-w-md mx-auto">
            To dispatch your order immediately with live updates, tap the WhatsApp button below to share your pre-filled receipt with our kitchen team.
          </p>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-[#E6DFD3] text-sm">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#D95F18] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#0F172A]">Estimated Delivery</p>
              <p className="text-[#52525B]">{lastOrder.estimatedMinutes} · {paymentLabels[lastOrder.paymentMethod]}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#C2271D] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#0F172A]">{lastOrder.customer.area}</p>
              <p className="text-[#52525B]">{lastOrder.customer.address}</p>
            </div>
          </div>
        </div>

        {/* Receipt Items */}
        <div className="py-6 border-b border-[#E6DFD3]">
          <h2 className="font-display text-lg font-bold text-[#0F172A] mb-4">Order Receipt</h2>
          <ul className="space-y-3 text-sm">
            {lastOrder.items.map((item) => {
              const product = getProductById(item.productId);
              if (!product) return null;
              const unit = calculateItemUnitPrice(item);
              return (
                <li key={item.cartKey} className="flex justify-between gap-4">
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      {item.quantity}x {formatCartItemName(product.name, item.selectedWeight)}
                    </p>
                    <p className="text-xs text-[#52525B]">
                      {item.selectedWeight && `${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} · `}
                      Spice: {item.spiceLevel}
                      {item.selectedAddOns.length > 0 && ` · +${item.selectedAddOns.map((a) => a.name).join(', ')}`}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatPrice(unit * item.quantity)}</span>
                </li>
              );
            })}
            {lastOrder.freeRaitaIncluded && (
              <li className="flex justify-between text-[#15803D] font-medium">
                <span>1x Fresh Mint Raita (Buy 1 Karahi Offer)</span>
                <span>FREE</span>
              </li>
            )}
          </ul>

          <div className="mt-5 pt-4 border-t border-[#F3EFE8] space-y-1.5 text-sm">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPrice(lastOrder.subtotal)}</span>
            </div>
            {lastOrder.discount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <span>Discount</span>
                <span className="tabular-nums">-{formatPrice(lastOrder.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>Delivery</span>
              <span className="tabular-nums">{lastOrder.deliveryFee === 0 ? 'FREE' : formatPrice(lastOrder.deliveryFee)}</span>
            </div>
            <div className="pt-2 flex justify-between text-base font-bold text-[#0F172A]">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(lastOrder.total)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-7 flex flex-col sm:flex-row gap-3">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3.5 px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Confirm Order on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-3.5 px-5 rounded-xl border border-[#E6DFD3] bg-[#FBF9F5] hover:bg-[#F3EFE8] text-sm font-semibold text-[#111827] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="py-3.5 px-5 rounded-xl bg-[#0F172A] hover:bg-[#C2271D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            Home
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
