import { Binary, ObjectId } from "mongodb";
import { getDb } from "./mongodb";
import { COLLECTION as ENROLLMENTS } from "./enrollments";
import { RECEIPT_MAX_BYTES } from "./receipt-file-shape";

/**
 * Receipts the admin uploads themselves — the bank's transfer slip, a photo
 * of a cash receipt, an invoice made elsewhere — kept against the payment
 * they belong to.
 *
 * Stored in the database rather than in the bucket the blog images use. That
 * bucket is public: a file there is readable by anyone holding its address,
 * which is right for a blog picture and wrong for a document with someone's
 * name and what they paid. Here the bytes only ever leave through a route
 * that checks for an admin session first.
 *
 * One file per payment. The bytes live in their own collection, so listing
 * payments never drags megabytes along; the payment row carries a small
 * description of the file, which is how the table knows one exists.
 */

const COLLECTION = "receipt_files";

type ReceiptFileDoc = {
  /** The enrolment's own id — one file per payment, replaced on re-upload. */
  _id: ObjectId;
  name: string;
  contentType: string;
  size: number;
  data: Binary;
  uploadedAt: Date;
};

/**
 * What the file actually is, read from its first bytes. The browser's own
 * label is only a claim, and this file is later served back into an admin's
 * browser — so the type that goes on the response is one we recognised, never
 * one we were told. Null for anything that is not an image or a PDF.
 */
export function sniffReceiptType(bytes: Uint8Array): string | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0x25, 0x50, 0x44, 0x46)) return "application/pdf";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp";
  }
  return null;
}

/** A name safe to put in a header and to save under: no paths, no control
 *  characters, no quotes. */
function cleanName(name: string, contentType: string): string {
  const base = name.replace(/[^\w.\- ]+/g, "_").replace(/^\.+/, "").trim().slice(0, 120);
  if (base) return base;
  return contentType === "application/pdf" ? "receipt.pdf" : "receipt";
}

export type SaveReceiptResult = { ok: true } | { ok: false; status: number; error: string };

export async function saveReceiptFile(
  enrollmentId: string,
  file: { name: string; bytes: Uint8Array },
): Promise<SaveReceiptResult> {
  if (!ObjectId.isValid(enrollmentId)) return { ok: false, status: 400, error: "Bad id." };
  if (file.bytes.length === 0) return { ok: false, status: 400, error: "That file is empty." };
  if (file.bytes.length > RECEIPT_MAX_BYTES) {
    return { ok: false, status: 413, error: "That file is over 5 MB." };
  }
  const contentType = sniffReceiptType(file.bytes);
  if (!contentType) {
    return { ok: false, status: 415, error: "Use a JPG, PNG, WebP or PDF file." };
  }

  const db = await getDb();
  if (!db) return { ok: false, status: 503, error: "The database isn't configured." };

  const _id = new ObjectId(enrollmentId);
  const enrollments = db.collection(ENROLLMENTS);
  if (!(await enrollments.findOne({ _id }, { projection: { _id: 1 } }))) {
    return { ok: false, status: 404, error: "Payment not found." };
  }

  const name = cleanName(file.name, contentType);
  const uploadedAt = new Date();
  await db.collection<ReceiptFileDoc>(COLLECTION).updateOne(
    { _id },
    { $set: { name, contentType, size: file.bytes.length, data: new Binary(file.bytes), uploadedAt } },
    { upsert: true },
  );
  // Second, so a row never claims a file that failed to store.
  await enrollments.updateOne(
    { _id },
    { $set: { receiptFile: { name, contentType, size: file.bytes.length, uploadedAt } } },
  );
  return { ok: true };
}

export async function getReceiptFile(
  enrollmentId: string,
): Promise<{ name: string; contentType: string; bytes: Uint8Array } | null> {
  if (!ObjectId.isValid(enrollmentId)) return null;
  const db = await getDb();
  if (!db) return null;
  const doc = await db
    .collection<ReceiptFileDoc>(COLLECTION)
    .findOne({ _id: new ObjectId(enrollmentId) });
  if (!doc) return null;
  return { name: doc.name, contentType: doc.contentType, bytes: doc.data.buffer };
}

export async function deleteReceiptFile(enrollmentId: string): Promise<boolean> {
  if (!ObjectId.isValid(enrollmentId)) return false;
  const db = await getDb();
  if (!db) return false;
  const _id = new ObjectId(enrollmentId);
  // The row first: a row pointing at nothing is the worse of the two leftovers.
  await db.collection(ENROLLMENTS).updateOne({ _id }, { $unset: { receiptFile: "" } });
  const result = await db.collection<ReceiptFileDoc>(COLLECTION).deleteOne({ _id });
  return result.deletedCount > 0;
}
