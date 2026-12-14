import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return `Rs ${price.toLocaleString("en-NP")}`;
}

/**
 * An amount with thousands commas, no "Rs.": 53659 or "53659" -> "53,659".
 * Prices often arrive from the API as strings (decimal columns), and a
 * string's toLocaleString() adds no commas, so always go through Number.
 */
export function formatAmount(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return (Number.isFinite(n) ? n : 0).toLocaleString("en-NP", { maximumFractionDigits: 2 });
}

/** "Rs. 53,659" */
export function rs(value: number | string | null | undefined): string {
  return `Rs. ${formatAmount(value)}`;
}

export function getStockStatus(
  quantity: number,
  threshold: number = 10
): "in_stock" | "low_stock" | "out_of_stock" {
  if (quantity === 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";
  return "in_stock";
}
