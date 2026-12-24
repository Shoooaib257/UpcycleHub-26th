import { format, isToday, isYesterday } from "date-fns";
import type { Status } from "@shared/api";

const rupees = (digits: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: 2 });
const whole = rupees(0), withPaise = rupees(2);
/** Prices are stored in paise. Paise are shown only when there are any. */
export const formatPrice = (paise: number) => (paise % 100 ? withPaise : whole).format(paise / 100);

/** "1450", "1,450" or "₹1,450.50" to paise, or null when it is not a price. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/[₹,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null;
}
export const STATUS_LABEL: Record<Status, string> = { active: "Available", reserved: "Reserved", sold: "Sold" };

export function shortTime(iso: string) {
  const date = new Date(iso);
  return isToday(date) ? format(date, "HH:mm") : isYesterday(date) ? "Yesterday" : format(date, "MMM d");
}
