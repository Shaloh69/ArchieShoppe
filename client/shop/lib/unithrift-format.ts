/**
 * Money to the centavo, as the price element prints it (design/references/shop/elements/price/).
 * This used to round to the whole peso: a ₱106.92 charge read "₱107" and a ₱1,234.50 balance
 * "₱1,235" (fixed 2026-10-31).
 */
export const peso = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export const shortDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
