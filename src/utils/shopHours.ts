import { useEffect, useState } from 'react';

export const SHOP_HOURS_TEXT = '🕐 Daily: 4:00 PM - 12:00 AM';
export const SHOP_OPEN_BADGE_TEXT = '🟢 Open Now';
export const ADVANCE_BOOKING_BANNER_TEXT =
  '🟠 We open at 4:00 PM - You can book your order now, delivery will start at 4:00 PM';
export const ADVANCE_BOOKING_WA_TEXT = '📌 Advance Booking - Delivery will start at 4:00 PM';
export const ESTIMATED_DELIVERY_TEXT = '⏱️ Estimated Delivery: 30-50 minutes';
export const ESTIMATED_DELIVERY_NOTE =
  'Delivery time depends on order quantity and preparation time.';

const SHOP_TIMEZONE = 'Asia/Karachi';

export function getShopHour(date: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: SHOP_TIMEZONE,
      hour: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hourStr = parts.find((p) => p.type === 'hour')?.value;
    if (hourStr !== undefined) {
      return Number(hourStr) % 24;
    }
  } catch {
    // Fallback to local clock if timezone formatting is unavailable
  }
  return date.getHours();
}

export function isShopOpenNow(date: Date = new Date()): boolean {
  const hour = getShopHour(date);
  return hour >= 16 && hour < 24;
}

export function useIsShopOpen(): boolean {
  const [isOpen, setIsOpen] = useState<boolean>(() => isShopOpenNow());

  useEffect(() => {
    const update = () => setIsOpen(isShopOpenNow());
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, []);

  return isOpen;
}
