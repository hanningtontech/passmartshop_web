/** Flash sale ends at this instant. Hide all flash UI when now >= end. */
export const FLASH_SALE_END_DATE = new Date("2027-01-31T23:59:59");

export const FLASH_SALE_TITLE = "Flash Sale";
export const FLASH_SALE_SUBTITLE =
  "Limited time deals — grab them before they're gone!";

export function isFlashSaleActive(now: Date = new Date()): boolean {
  return now.getTime() < FLASH_SALE_END_DATE.getTime();
}
