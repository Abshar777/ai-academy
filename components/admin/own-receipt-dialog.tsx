"use client";

import { useRef, useState } from "react";
import { RECEIPT_ACCEPT, RECEIPT_MAX_BYTES, type ReceiptFileInfo } from "@/lib/receipt-file-shape";

/**
 * The receipt the admin uploaded for one payment — the bank slip, the photo
 * of a cash receipt — shown, replaced or removed. With nothing uploaded yet,
 * it is just the place to choose a file.
 */

const BUTTON =
  "rounded-full border border-neutral-90/15 px-3.5 py-1.5 font-noi-grotesk text-[13px] leading-none transition-colors duration-150 hover:bg-neutral-90/6 disabled:opacity-40";

/** Refused in the browser first, so a 40 MB scan never crosses the network
 *  only to be turned away. The server checks again. */
export function receiptFileProblem(file: File): string | null {
  if (file.size > RECEIPT_MAX_BYTES) return "That file is over 5 MB.";
  if (!RECEIPT_ACCEPT.split(",").includes(file.type)) return "Use a JPG, PNG, WebP or PDF file.";
  return null;
}

export async function uploadReceiptFile(enrollmentId: string, file: File): Promise<void> {
  const body = new FormData();
  body.append("file", file, file.name);
  const res = await fetch(`/api/admin/enrollments/${encodeURIComponent(enrollmentId)}/receipt-file`, {
    method: "POST",
    body,
  });
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new Error(data?.error ?? "The file didn't upload.");
}

export function OwnReceiptDialog({
  enrollmentId,
  who,
  file,
  onClose,
  onChanged,
}: {
  enrollmentId: string;
  who: string;
  file: ReceiptFileInfo | null;
  onClose: () => void;
  /** After an upload, a replacement or a removal — the list needs re-reading. */
  onChanged: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const url = `/api/admin/enrollments/${encodeURIComponent(enrollmentId)}/receipt-file`;

  async function upload(chosen: File) {
    const problem = receiptFileProblem(chosen);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await uploadReceiptFile(enrollmentId, chosen);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The file didn't upload.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error("The file wasn't removed.");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The file wasn't removed.");
    } finally {
      setBusy(false);
      setConfirmRemove(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Uploaded receipt"
      onClick={() => !busy && onClose()}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-90/10 px-5 py-4">
          <div className="min-w-0">
            <p className="truncate font-noi-grotesk text-[15px] text-neutral-90">
              Uploaded receipt — {who}
            </p>
            <p className="mt-0.5 truncate font-noi-grotesk text-[13px] text-neutral-50">
              {file
                ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB · ${new Date(file.uploadedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}`
                : "Nothing uploaded yet."}
            </p>
          </div>
          <span className="flex shrink-0 flex-wrap items-center gap-1.5">
            {file && (
              <>
                <a
                  id="own-receipt-download"
                  href={url}
                  className="rounded-full bg-neutral-90 px-3.5 py-1.5 font-noi-grotesk text-[13px] leading-none text-white transition-opacity duration-150 hover:opacity-85"
                >
                  Download
                </a>
                <button
                  id="own-receipt-replace"
                  type="button"
                  disabled={busy}
                  onClick={() => input.current?.click()}
                  className={BUTTON}
                >
                  Replace
                </button>
                <button
                  id="own-receipt-remove"
                  type="button"
                  disabled={busy}
                  onClick={() => (confirmRemove ? remove() : setConfirmRemove(true))}
                  className={BUTTON + " border-red-600/25 text-red-600 hover:bg-red-50"}
                >
                  {confirmRemove ? "Remove for good?" : "Remove"}
                </button>
              </>
            )}
            <button id="own-receipt-close" type="button" disabled={busy} onClick={onClose} className={BUTTON}>
              Close
            </button>
          </span>
        </div>

        <input
          ref={input}
          id="own-receipt-file"
          type="file"
          accept={RECEIPT_ACCEPT}
          className="hidden"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) void upload(chosen);
          }}
        />

        {error && (
          <p role="alert" className="px-5 pt-3 font-noi-grotesk text-[13px] text-red-600">
            {error}
          </p>
        )}

        {file ? (
          file.contentType === "application/pdf" ? (
            <iframe
              id="own-receipt-frame"
              // Keyed on the upload time, so a replacement is actually re-read.
              key={file.uploadedAt}
              title={`Uploaded receipt for ${who}`}
              src={`${url}?inline=1&v=${encodeURIComponent(file.uploadedAt)}#view=FitH&navpanes=0`}
              className="h-[72vh] w-full border-0 bg-neutral-10"
            />
          ) : (
            <div className="flex max-h-[72vh] justify-center overflow-auto bg-neutral-10 p-4">
              {/* A private, admin-only file straight from the database —
                  nothing for the image optimiser to do with it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                id="own-receipt-image"
                src={`${url}?inline=1&v=${encodeURIComponent(file.uploadedAt)}`}
                alt={`Uploaded receipt for ${who}`}
                className="h-auto max-w-full self-start"
              />
            </div>
          )
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
            <p className="max-w-sm font-noi-grotesk text-[14px] leading-[1.45] text-neutral-50">
              Keep your own receipt with this payment — a bank slip, a photo of a cash receipt or
              an invoice. JPG, PNG, WebP or PDF, up to 5 MB. Only admins can see it.
            </p>
            <button
              id="own-receipt-choose"
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              className="inline-flex h-10 items-center rounded-full bg-neutral-90 px-5 font-noi-grotesk text-[14px] font-medium text-white transition-colors duration-150 hover:bg-neutral-70 disabled:opacity-40"
            >
              {busy ? "Uploading…" : "Choose a file"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
