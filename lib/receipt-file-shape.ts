/**
 * The rules for a receipt the admin uploads, with no database behind them, so
 * the browser can refuse a wrong file before sending it — the same split as
 * lib/offer-shape.ts.
 */

export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;

/** What the file picker offers. Images and PDF only: these are scans, phone
 *  photos and bank PDFs, and nothing else can be shown safely in the page. */
export const RECEIPT_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/** What a payment row carries about its file — enough to say one exists and
 *  what it is, never the bytes. */
export type ReceiptFileInfo = {
  name: string;
  contentType: string;
  size: number;
  uploadedAt: string;
};
