"use client";

import { useState } from "react";
import { receiptFileProblem, uploadReceiptFile } from "./own-receipt-dialog";
import { RECEIPT_ACCEPT } from "@/lib/receipt-file-shape";
import { useRouter } from "next/navigation";
import { MANUAL_CURRENCIES, MANUAL_METHODS } from "@/lib/manual-enrolment";

/**
 * Adding a student by hand, from the Payments page: someone who paid in cash
 * or by bank transfer and so never went through checkout.
 *
 * One save does what a gateway payment does — gives course access, records
 * the payment, emails the receipt — through app/api/admin/enrollments/create.
 * The amount is typed in whole units, like the edit dialog beside it, because
 * "2600" meaning ₹26.00 is a mistake nobody notices until the quarter closes.
 *
 * An address that already has a payment is not refused, only questioned: the
 * first save comes back asking, and the button then says what a second save
 * will do.
 */

const FIELD =
  "h-10 w-full rounded-lg border border-neutral-90/15 bg-white px-3 font-noi-grotesk text-[14px] text-neutral-90 outline-none transition-colors duration-150 focus:border-neutral-90";
const LABEL = "font-noi-grotesk text-[12px] text-neutral-50";

type Done = {
  email: string;
  emailSent: boolean;
  wantedReceipt: boolean;
  /** A file was chosen and did not store — the student is saved all the same. */
  fileFailed: boolean;
};

export function AddStudentButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        id="admin-add-student"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-neutral-90 px-4 font-noi-grotesk text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-85"
      >
        Add student
      </button>
      {open && <AddStudentDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AddStudentDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<string>(MANUAL_CURRENCIES[0].code);
  const [method, setMethod] = useState<string>(MANUAL_METHODS[0]);
  const [sendReceipt, setSendReceipt] = useState(true);
  /** Their own receipt for this payment, kept with it. Optional. */
  const [file, setFile] = useState<File | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Set once the API has said this address already has a payment. */
  const [duplicate, setDuplicate] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const ready = name.trim() !== "" && email.trim() !== "" && amount.trim() !== "";

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/enrollments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          amount: Number(amount),
          currency,
          method,
          sendReceipt,
          allowDuplicate: duplicate,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        duplicate?: boolean;
        emailSent?: boolean;
        id?: string | null;
      };
      if (!res.ok) {
        if (data.duplicate) setDuplicate(true);
        throw new Error(data.error ?? "That didn't save.");
      }
      /* The student is saved by now, so a file that fails is reported, not
         thrown: throwing would invite a second save and a second payment. */
      let fileFailed = false;
      if (file) {
        try {
          if (!data.id) throw new Error("No payment to attach it to.");
          await uploadReceiptFile(data.id, file);
        } catch {
          fileFailed = true;
        }
      }
      setDone({
        email: email.trim(),
        emailSent: Boolean(data.emailSent),
        wantedReceipt: sendReceipt,
        fileFailed,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Add a student"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="flex max-h-full w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-6">
        {done ? (
          <>
            <div>
              <h2 className="font-noi-grotesk text-[17px] font-medium tracking-[-0.015em] text-neutral-90">
                Student added
              </h2>
              <p className="mt-1 font-noi-grotesk text-[14px] leading-[1.45] text-neutral-50">
                {done.email} now has access to the course. They sign in at /learn with this email
                and the code it sends them.
              </p>
              {done.wantedReceipt && !done.emailSent && (
                <p role="alert" className="mt-2 font-noi-grotesk text-[13px] text-red-600">
                  The receipt email could not be sent, so let them know yourself.
                </p>
              )}
              {done.fileFailed && (
                <p role="alert" className="mt-2 font-noi-grotesk text-[13px] text-red-600">
                  Your receipt file did not upload. Add it from their row with Upload receipt.
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-neutral-90 px-4 font-noi-grotesk text-[14px] font-medium text-white"
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <h2 className="font-noi-grotesk text-[17px] font-medium tracking-[-0.015em] text-neutral-90">
                Add student
              </h2>
              <p className="mt-0.5 font-noi-grotesk text-[13px] text-neutral-50">
                Records the payment and gives them the course.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={LABEL}>Name</span>
                <input
                  id="add-student-name"
                  className={FIELD}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className={LABEL}>Email</span>
                <input
                  id="add-student-email"
                  className={FIELD}
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    // A different address is a different question.
                    setDuplicate(false);
                  }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className={LABEL}>Phone (optional)</span>
                <input
                  id="add-student-phone"
                  className={FIELD}
                  value={phone}
                  placeholder="+971…"
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className={LABEL}>How they paid</span>
                <select
                  id="add-student-method"
                  className={FIELD}
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  {MANUAL_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={LABEL}>Amount paid</span>
                <input
                  id="add-student-amount"
                  className={FIELD}
                  inputMode="decimal"
                  value={amount}
                  placeholder="e.g. 149"
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className={LABEL}>Currency</span>
                <select
                  id="add-student-currency"
                  className={FIELD}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {MANUAL_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className={LABEL}>Your receipt file (optional) — JPG, PNG, WebP or PDF, up to 5 MB</span>
              <input
                id="add-student-file"
                type="file"
                accept={RECEIPT_ACCEPT}
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  const problem = chosen ? receiptFileProblem(chosen) : null;
                  if (problem) {
                    e.target.value = "";
                    setFile(null);
                    setError(problem);
                    return;
                  }
                  setError(null);
                  setFile(chosen);
                }}
                className="font-noi-grotesk text-[13px] text-neutral-70 file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-neutral-90/15 file:bg-white file:px-3 file:font-noi-grotesk file:text-[13px] file:text-neutral-90"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 font-noi-grotesk text-[14px] text-neutral-90">
              <input
                id="add-student-receipt"
                type="checkbox"
                checked={sendReceipt}
                onChange={(e) => setSendReceipt(e.target.checked)}
              />
              Email them the receipt
            </label>

            {error && (
              <p role="alert" className="font-noi-grotesk text-[13px] text-red-600">
                {error}
                {duplicate && " Save again to add it anyway."}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg px-4 font-noi-grotesk text-[14px] text-neutral-50 hover:text-neutral-90 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                id="add-student-save"
                onClick={save}
                disabled={busy || !ready}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-neutral-90 px-4 font-noi-grotesk text-[14px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? "Saving…" : duplicate ? "Add anyway" : "Add student"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
