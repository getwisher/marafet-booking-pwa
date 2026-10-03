import type { Price } from "@core/studioSchema.ts";

/** «Цена по запросу» (сумма 0) показываем тихо, чтобы список услуг не выглядел списком отказов. */
export function priceClass(p: Price): string {
  return p.amount === 0 && !p.to ? "price price--ask" : "price";
}
