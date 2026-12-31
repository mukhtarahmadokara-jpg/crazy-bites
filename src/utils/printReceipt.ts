import { OrderRecord, PaymentMethod, SavedOrder, SavedOrderItem } from '../types';
import { getProductById } from '../data/menuData';
import { calculateItemUnitPrice, formatCartItemName, formatPrice } from './format';

export type PrintableOrder = OrderRecord | SavedOrder;

export const RECEIPT_PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  easypaisa: 'Online (EasyPaisa)',
  jazzcash: 'Online (JazzCash)',
  bank: 'Online (Bank Transfer)',
};

export function isSavedOrder(order: PrintableOrder): order is SavedOrder {
  return 'createdAtIso' in order;
}

export function formatReceiptDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getNormalizedReceiptItems(order: PrintableOrder): SavedOrderItem[] {
  if (isSavedOrder(order)) {
    return order.items;
  }
  return order.items.map((item) => {
    const product = getProductById(item.productId);
    const displayName = product
      ? formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)
      : item.productId;
    const unitPrice = calculateItemUnitPrice(item);
    return {
      cartKey: item.cartKey,
      productId: item.productId,
      name: displayName,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
      spiceLevel: item.spiceLevel,
      weightLabel: item.selectedWeight?.label,
      specialInstructions: item.specialInstructions,
    };
  });
}

export function getReceiptFullAddress(order: PrintableOrder): string {
  return order.customer.area &&
    !order.customer.address.toLowerCase().includes(order.customer.area.toLowerCase())
    ? `${order.customer.address}, ${order.customer.area}`
    : order.customer.address;
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReceiptHtml(order: PrintableOrder): string {
  const dateIso = isSavedOrder(order) ? order.createdAtIso : order.createdAt;
  const items = getNormalizedReceiptItems(order);
  const fullAddress = getReceiptFullAddress(order);
  const paymentLabel = RECEIPT_PAYMENT_LABELS[order.paymentMethod] || 'Cash on Delivery';

  const itemsHtml = items
    .map(
      (item) => `
        <div class="item">
          <div class="wrap bold">${escapeHtml(item.name)}</div>
          <div class="row">
            <span>${escapeHtml(String(item.quantity))} x ${escapeHtml(formatPrice(item.unitPrice))}</span>
            <span>${escapeHtml(formatPrice(item.lineTotal))}</span>
          </div>
        </div>`
    )
    .join('');

  const raitaHtml = order.freeRaitaIncluded
    ? `
        <div class="item">
          <div class="row">
            <span>Fresh Mint Raita</span>
            <span>FREE</span>
          </div>
        </div>`
    : '';

  const discountLabel =
    order.customer.area === 'Self Pickup' && !order.promoCode
      ? 'Take Away Discount (Ready To Eat -5%)'
      : 'Discount';
  const discountHtml =
    order.discount > 0
      ? `
        <div class="row">
          <span>${escapeHtml(discountLabel)}</span>
          <span>-${escapeHtml(formatPrice(order.discount))}</span>
        </div>`
      : '';

  const deliveryLabel = order.deliveryFee === 0 ? 'FREE (Rs. 0)' : formatPrice(order.deliveryFee);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt ${escapeHtml(order.id)} - Chaska Bites</title>
  <style>
    @page {
      size: 58mm auto;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      background: #ffffff;
      color: #000000;
      font-family: "Courier New", Courier, monospace;
      font-size: 10px;
      line-height: 1.35;
    }
    body {
      width: 58mm;
      margin: 0 auto;
      padding: 3mm 2.5mm 6mm;
    }
    .center { text-align: center; }
    .shop-name {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.2px;
      margin-bottom: 1px;
    }
    .small { font-size: 8.5px; }
    .bold { font-weight: 700; }
    .divider {
      border-top: 1px dashed #000;
      margin: 5px 0;
    }
    .divider-solid {
      border-top: 1px solid #000;
      margin: 4px 0;
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 6px;
    }
    .item {
      margin: 4px 0;
    }
    .wrap {
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    .grand-total {
      font-size: 12px;
      font-weight: 700;
    }
    .footer {
      font-weight: 700;
      margin-top: 5px;
    }
    .actions {
      margin-top: 12px;
      text-align: center;
    }
    .print-btn {
      width: 100%;
      padding: 9px 12px;
      border: 1.5px solid #000;
      background: #000;
      color: #fff;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print {
      body {
        width: 58mm !important;
        margin: 0 !important;
        padding: 3mm 2.5mm !important;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="center">
    <div class="shop-name">Chaska Bites</div>
    <div class="small">chaskabites.com</div>
  </div>

  <div class="divider"></div>

  <div class="row">
    <span>Order No:</span>
    <strong>${escapeHtml(order.id)}</strong>
  </div>
  <div class="row">
    <span>Date:</span>
    <span>${escapeHtml(formatReceiptDateTime(dateIso))}</span>
  </div>

  <div class="divider"></div>

  <div><strong>Customer:</strong> ${escapeHtml(order.customer.fullName)}</div>
  <div><strong>Mobile:</strong> ${escapeHtml(order.customer.phone)}</div>
  <div class="wrap"><strong>Address:</strong> ${escapeHtml(fullAddress)}</div>

  <div class="divider"></div>

  <div class="row bold">
    <span>Item</span>
    <span>Total</span>
  </div>
  ${itemsHtml}
  ${raitaHtml}

  <div class="divider"></div>

  <div class="row">
    <span>Subtotal</span>
    <span>${escapeHtml(formatPrice(order.subtotal))}</span>
  </div>
  ${discountHtml}
  <div class="row">
    <span>Delivery Charges</span>
    <span>${escapeHtml(deliveryLabel)}</span>
  </div>
  <div class="divider-solid"></div>
  <div class="row grand-total">
    <span>Grand Total</span>
    <span>${escapeHtml(formatPrice(order.total))}</span>
  </div>

  <div class="divider"></div>

  <div><strong>Payment:</strong> ${escapeHtml(paymentLabel)}</div>

  <div class="divider"></div>

  <div class="center footer">Thank you for your order!</div>

  <div class="actions no-print">
    <button type="button" class="print-btn" onclick="window.print()">Print Now</button>
  </div>

  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        try {
          window.focus();
          window.print();
        } catch (err) {}
      }, 180);
    });
  </script>
</body>
</html>`;
}

/**
 * Attempts to open a dedicated 58mm receipt window/tab that auto-prints after loading.
 * Returns false if the browser blocked the popup so the caller can show the full-screen fallback overlay.
 */
export function openReceiptPrintWindow(order: PrintableOrder): boolean {
  if (typeof window === 'undefined') return false;

  const html = buildReceiptHtml(order);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  let popup: Window | null = null;
  try {
    popup = window.open(blobUrl, '_blank', 'width=380,height=720');
  } catch {
    popup = null;
  }

  if (!popup || popup.closed || typeof popup.closed === 'undefined') {
    URL.revokeObjectURL(blobUrl);
    return false;
  }

  try {
    popup.opener = null;
  } catch {
    // Safe to ignore
  }

  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  return true;
}
