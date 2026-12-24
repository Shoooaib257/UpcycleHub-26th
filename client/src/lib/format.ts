import { format, isToday, isYesterday } from "date-fns";
import type { Status } from "@shared/api";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const formatPrice = (cents: number) => dollars.format(cents / 100);

/** "145", "145.5" or "$1,450.00" to cents, or null when it is not a price. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null;
}

export const STATUS_LABEL: Record<Status, string> = { active: "Available", reserved: "Reserved", sold: "Sold" };

export function shortTime(iso: string) {
  const date = new Date(iso);
  return isToday(date) ? format(date, "HH:mm") : isYesterday(date) ? "Yesterday" : format(date, "MMM d");
}
