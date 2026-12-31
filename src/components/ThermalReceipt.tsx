import React from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { formatPrice } from '../utils/format';
import {
  PrintableOrder,
  RECEIPT_PAYMENT_LABELS,
  formatReceiptDateTime,
  getNormalizedReceiptItems,
  getReceiptFullAddress,
  isSavedOrder,
} from '../utils/printReceipt';

interface ThermalReceiptProps {
  order: PrintableOrder | null;
  onClose?: () => void;
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({ order, onClose }) => {
  if (!order || typeof document === 'undefined') return null;

  const dateIso = isSavedOrder(order) ? order.createdAtIso : order.createdAt;
  const items = getNormalizedReceiptItems(order);
  const fullAddress = getReceiptFullAddress(order);

  const handlePrintNow = () => {
    document.body.classList.add('printing-receipt');
    try {
      window.focus();
      window.print();
    } catch {
      // Ignore print cancellation errors
    }
  };

  return createPortal(
    <div
      className="thermal-receipt-root fixed inset-0 z-[100] bg-[#0F172A]/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt preview for order ${order.id}`}
    >
      <div className="receipt-no-print w-full max-w-sm flex items-center justify-between mb-3 text-white">
        <span className="text-sm font-bold">58mm Receipt — {order.id}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Exact 58mm thermal receipt paper */}
      <div className="thermal-receipt-paper bg-white text-black w-[58mm] max-w-full px-[2.5mm] py-[3mm] shadow-2xl border border-neutral-300 font-mono text-[10px] leading-[1.35]">
        <div className="receipt-center text-center">
          <div className="receipt-shop-name text-[15px] font-bold tracking-tight">
            Chaska Bites
          </div>
          <div className="receipt-small text-[8.5px]">chaskabites.com</div>
        </div>

        <div className="receipt-divider border-t border-dashed border-black my-1.5" />

        <div className="receipt-meta space-y-0.5">
          <div className="receipt-row flex justify-between items-start gap-2">
            <span>Order No:</span>
            <strong>{order.id}</strong>
          </div>
          <div className="receipt-row flex justify-between items-start gap-2">
            <span>Date:</span>
            <span className="text-right">{formatReceiptDateTime(dateIso)}</span>
          </div>
        </div>

        <div className="receipt-divider border-t border-dashed border-black my-1.5" />

        <div className="receipt-customer space-y-0.5">
          <div>
            <strong>Customer:</strong> {order.customer.fullName}
          </div>
          <div>
            <strong>Mobile:</strong> {order.customer.phone}
          </div>
          <div className="receipt-wrap break-words">
            <strong>Address:</strong> {fullAddress}
          </div>
        </div>

        <div className="receipt-divider border-t border-dashed border-black my-1.5" />

        <div className="receipt-items space-y-1">
          <div className="receipt-row receipt-bold flex justify-between font-bold">
            <span>Item</span>
            <span>Total</span>
          </div>
          {items.map((item) => (
            <div key={item.cartKey} className="receipt-item">
              <div className="receipt-wrap receipt-bold font-bold break-words">
                {item.name}
              </div>
              <div className="receipt-row flex justify-between gap-2">
                <span>
                  {item.quantity} x {formatPrice(item.unitPrice)}
                </span>
                <span>{formatPrice(item.lineTotal)}</span>
              </div>
            </div>
          ))}
          {order.freeRaitaIncluded && (
            <div className="receipt-item">
              <div className="receipt-row flex justify-between gap-2">
                <span>Fresh Mint Raita</span>
                <span>FREE</span>
              </div>
            </div>
          )}
        </div>

        <div className="receipt-divider border-t border-dashed border-black my-1.5" />

        <div className="receipt-totals space-y-0.5">
          <div className="receipt-row flex justify-between gap-2">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="receipt-row flex justify-between gap-2">
              <span>
                {order.customer.area === 'Self Pickup' && !order.promoCode
                  ? 'Take Away Discount (Ready To Eat -5%)'
                  : 'Discount'}
              </span>
              <span>-{formatPrice(order.discount)}</span>
            </div>
          )}
          <div className="receipt-row flex justify-between gap-2">
            <span>Delivery Charges</span>
            <span>{order.deliveryFee === 0 ? 'FREE (Rs. 0)' : formatPrice(order.deliveryFee)}</span>
          </div>
          <div className="receipt-divider-thin border-t border-black my-1" />
          <div className="receipt-row receipt-grand-total flex justify-between gap-2 text-[12px] font-bold">
            <span>Grand Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>

        <div className="receipt-divider border-t border-dashed border-black my-1.5" />

        <div className="receipt-payment">
          <strong>Payment:</strong>{' '}
          {RECEIPT_PAYMENT_LABELS[order.paymentMethod] || 'Cash on Delivery'}
        </div>

        <div className="receipt-divider border-t border-dashed border-black my-1.5" />

        <div className="receipt-center receipt-footer text-center font-bold mt-1">
          Thank you for your order!
        </div>
      </div>

      {/* Big Print Now & Close controls (hidden when printing) */}
      <div className="receipt-no-print w-full max-w-sm mt-5 space-y-2.5">
        <button
          type="button"
          onClick={handlePrintNow}
          className="w-full py-4 px-6 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white text-base font-extrabold flex items-center justify-center gap-2.5 shadow-lg transition-colors cursor-pointer"
        >
          <Printer className="w-5 h-5" />
          Print Now
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 px-6 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};
