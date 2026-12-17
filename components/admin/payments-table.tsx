"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DataTable, type Column, type Facet } from "./data-table";
import { FollowUpCell } from "./follow-up-cell";
import { EnrollmentEditor } from "./enrollment-editor";
import { DeleteStudentDialog } from "./delete-student-dialog";
import { OwnReceiptDialog } from "./own-receipt-dialog";
import type { ReceiptFileInfo } from "@/lib/receipt-file-shape";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, type PlainFollowUp } from "@/lib/lead-status";

export type PaymentRow = {
  /** The enrolment's own id — how a follow-up note is addressed back to it. */
  id: string;
  createdAt: string | number | Date;
  name?: string | null;
  email: string;
  phone?: string | null;
  amountMinorUnits: number;
  currency: string;
  source: string;
  country?: string | null;
  couponCode?: string | null;
  followUp: PlainFollowUp;
  /** The receipt an admin uploaded for this payment, if any. */
  receiptFile?: ReceiptFileInfo | null;
};

const title = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

function formatAmount(amountMinorUnits: number, currency: string) {
  if (amountMinorUnits === 0) return "Free";
  return `${currency} ${(amountMinorUnits / 100).toFixed(2)}`;
}

const COLUMNS: Column<PaymentRow>[] = [
  {
    key: "date",
    header: "Date",
    className: "whitespace-nowrap text-neutral-50",
    cell: (row) =>
      new Date(row.createdAt).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    search: (row) =>
      new Date(row.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
  },
  { key: "name", header: "Name", cell: (row) => row.name || "—", search: (row) => row.name },
  { key: "email", header: "Email", cell: (row) => row.email, search: (row) => row.email },
  {
    key: "phone",
    header: "Phone",
    className: "whitespace-nowrap",
    cell: (row) => row.phone || "—",
    search: (row) => row.phone,
  },
  {
    key: "amount",
    header: "Amount",
    className: "whitespace-nowrap",
    cell: (row) => formatAmount(row.amountMinorUnits, row.currency),
    search: (row) => formatAmount(row.amountMinorUnits, row.currency),
  },
  {
    key: "source",
    header: "Source",
    className: "capitalize",
    cell: (row) => row.source,
    search: (row) => row.source,
  },
  {
    key: "coupon",
    header: "Coupon",
    cell: (row) => row.couponCode ?? "—",
    search: (row) => row.couponCode,
  },
  {
    key: "followUp",
    header: "Follow-up",
    className: "align-top",
    cell: (row) => <FollowUpCell target={{ kind: "enrollment", id: row.id }} initial={row.followUp} />,
    // Searchable, so "not called" narrows the list to the people still owed a
    // call — which is the whole reason for the column.
    // "not called" contains "called", so each state also gets a word of its
    // own: "pending" finds only the uncalled, "done" only the called. The
    // status label is searchable too, so "Call back" lists everyone owed one.
    search: (row) =>
      `${row.followUp.called ? "called done" : "not called pending"} ` +
      `${LEAD_STATUS_LABEL[row.followUp.status]} ${row.followUp.note}`,
  },
];

export function PaymentsTable({
  rows,
  archived = false,
}: {
  rows: PaymentRow[];
  /** Showing the archive rather than the live list. Changes what the bulk
   *  action does and what the empty state says. */
  archived?: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<PaymentRow | null>(null);
  /** Whose receipt is open on screen. One at a time. */
  const [viewing, setViewing] = useState<PaymentRow | null>(null);
  /** Whose uploaded receipt is open. Held as an id, so the dialog reads the
   *  row afresh after an upload instead of showing what it was opened with. */
  const [ownReceiptId, setOwnReceiptId] = useState<string | null>(null);
  const ownReceiptRow = ownReceiptId ? rows.find((row) => row.id === ownReceiptId) ?? null : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* Which payment's buyer is being deleted. The dialog is handed the email
     rather than an account id, because that is all a payment row knows — see
     findStudentByEmail in lib/student-access.ts for what happens when no
     account answers to it. */
  const [deleting, setDeleting] = useState<PaymentRow | null>(null);
  const [deleted, setDeleted] = useState<string | null>(null);

  const columns = useMemo<Column<PaymentRow>[]>(
    () => [
      ...COLUMNS,
      {
        key: "edit",
        header: "",
        className: "whitespace-nowrap text-right",
        cell: (row) => (
          <span className="flex items-center justify-end gap-1.5">
            {/* Opens the receipt on screen; the download sits inside, so the
                common case — checking what it says before sending it on —
                doesn't put a file in Downloads first. Built from the
                enrolment row, so coupon and manual enrolments get one too. */}
            <button
              id={`receipt-${row.id}`}
              type="button"
              onClick={() => setViewing(row)}
              className="rounded-full border border-neutral-90/15 px-3 py-1 font-noi-grotesk text-[13px] text-neutral-70 transition-colors duration-150 hover:border-neutral-90/40 hover:text-neutral-90"
            >
              Receipt
            </button>
            {/* The admin's own file for this payment — a bank slip, a cash
                receipt. Filled in once one is uploaded, so a glance down the
                column shows which payments still have nothing behind them. */}
            <button
              id={`own-receipt-${row.id}`}
              type="button"
              onClick={() => setOwnReceiptId(row.id)}
              className={`rounded-full border px-3 py-1 font-noi-grotesk text-[13px] transition-colors duration-150 ${
                row.receiptFile
                  ? "border-neutral-90 bg-neutral-90 text-white hover:opacity-85"
                  : "border-neutral-90/15 text-neutral-70 hover:border-neutral-90/40 hover:text-neutral-90"
              }`}
            >
              {row.receiptFile ? "Uploaded receipt" : "Upload receipt"}
            </button>
            <button
              id={`edit-${row.id}`}
              type="button"
              onClick={() => setEditing(row)}
              className="rounded-full border border-neutral-90/15 px-3 py-1 font-noi-grotesk text-[13px] text-neutral-70 transition-colors duration-150 hover:border-neutral-90/40 hover:text-neutral-90"
            >
              Edit
            </button>
            {/* Ends their access to the course. It does not touch this payment
                row: the receipt and the revenue figures are a separate
                question from whether they can still watch. */}
            <button
              id={`delete-${row.id}`}
              type="button"
              onClick={() => setDeleting(row)}
              className="rounded-full border border-red-600/25 px-3 py-1 font-noi-grotesk text-[13px] text-red-600 transition-colors duration-150 hover:border-red-600/50 hover:bg-red-50"
            >
              Delete
            </button>
          </span>
        ),
      },
    ],
    [],
  );

  const facets = useMemo<Facet<PaymentRow>[]>(
    () => [
      {
        key: "status",
        label: "Any status",
        options: LEAD_STATUSES.map((value) => ({ value, label: LEAD_STATUS_LABEL[value] })),
        valueOf: (row) => row.followUp.status,
      },
      {
        key: "called",
        label: "Called or not",
        options: [
          { value: "no", label: "Not called" },
          { value: "yes", label: "Called" },
        ],
        valueOf: (row) => (row.followUp.called ? "yes" : "no"),
      },
      {
        key: "source",
        // Only the gateways that actually appear, so the list never offers one
        // this account has never taken a payment through.
        label: "Any source",
        options: [...new Set(rows.map((row) => row.source))]
          .sort()
          .map((value) => ({ value, label: title(value) })),
        valueOf: (row) => row.source,
      },
    ],
    [rows],
  );

  /** What the selection is worth, shown before archiving it — the number
   *  that is about to leave the revenue figures. */
  const selectedTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of rows) {
      if (!selected.has(row.id) || row.amountMinorUnits === 0) continue;
      totals.set(row.currency, (totals.get(row.currency) ?? 0) + row.amountMinorUnits);
    }
    return [...totals].map(([currency, amount]) => `${currency} ${(amount / 100).toFixed(2)}`);
  }, [rows, selected]);

  async function archiveSelected() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/enrollments/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [...selected], archived: !archived }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "That didn't work.");
      setSelected(new Set());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-90/8 bg-white px-4 py-3">
          <p className="font-noi-grotesk text-[14px] text-neutral-90">
            {selected.size} selected
            {selectedTotals.length > 0 && (
              <span className="text-neutral-50"> · {selectedTotals.join(" + ")}</span>
            )}
          </p>
          {error && (
            <p role="alert" className="font-noi-grotesk text-[13px] text-red-600">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="font-noi-grotesk text-[13px] text-neutral-50 transition-colors duration-150 hover:text-neutral-90"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={archiveSelected}
            disabled={busy}
            className="ml-auto inline-flex h-9 items-center rounded-full bg-neutral-90 px-4 font-noi-grotesk text-[14px] font-medium text-white transition-colors duration-150 hover:bg-neutral-70 disabled:opacity-40"
          >
            {busy ? "Working…" : archived ? "Restore selected" : "Archive selected"}
          </button>
        </div>
      )}

      {deleted && (
        <p
          role="status"
          className="rounded-2xl bg-white px-4 py-3 font-noi-grotesk text-[14px] text-neutral-90"
        >
          {deleted} is deleted — signed out, no access. This payment record is untouched.
        </p>
      )}

      <DataTable
        rows={rows}
        columns={columns}
        facets={facets}
        filterPlaceholder="Search name, email, coupon…"
        empty={archived ? "Nothing archived." : "No enrolments yet."}
        minWidth={1320}
        rowKey={(row) => row.id}
        selection={{ selected, onChange: setSelected }}
      />

      {deleting && (
        <DeleteStudentDialog
          lookup={{ email: deleting.email }}
          onClose={() => setDeleting(null)}
          onDeleted={(email) => {
            setDeleting(null);
            setDeleted(email);
            router.refresh();
          }}
        />
      )}

      {ownReceiptRow && (
        <OwnReceiptDialog
          enrollmentId={ownReceiptRow.id}
          who={ownReceiptRow.name || ownReceiptRow.email}
          file={ownReceiptRow.receiptFile ?? null}
          onClose={() => setOwnReceiptId(null)}
          onChanged={() => router.refresh()}
        />
      )}

      {editing && (
        <EnrollmentEditor
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/55 p-4"
          onClick={() => setViewing(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-neutral-90/10 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate font-noi-grotesk text-[15px] text-neutral-90">
                  Receipt — {viewing.name || viewing.email}
                </p>
                <p className="mt-0.5 font-noi-grotesk text-[13px] text-neutral-50">
                  {formatAmount(viewing.amountMinorUnits, viewing.currency)} · {title(viewing.source)}
                  {viewing.couponCode ? ` · ${viewing.couponCode}` : ""}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-1.5">
                {/* The same route, asked for as an attachment rather than
                    inline — one PDF, two dispositions. */}
                <a
                  id={`receipt-download-${viewing.id}`}
                  href={`/api/admin/receipt?id=${encodeURIComponent(viewing.id)}`}
                  className="rounded-full bg-neutral-90 px-3.5 py-1.5 font-noi-grotesk text-[13px] leading-none text-white transition-opacity duration-150 hover:opacity-85"
                >
                  Download
                </a>
                <button
                  id="receipt-close"
                  type="button"
                  onClick={() => setViewing(null)}
                  className="rounded-full border border-neutral-90/15 px-3.5 py-1.5 font-noi-grotesk text-[13px] leading-none transition-colors duration-150 hover:bg-neutral-90/6"
                >
                  Close
                </button>
              </span>
            </div>
            {/* The fragment is for the browser's PDF viewer, not the server:
                left to itself it opens the thumbnail rail and drops to 39%
                in a frame this size, so a one-page receipt arrives as a
                stamp in the corner. FitH fills the width; navpanes=0 takes
                the rail off. Unknown keys are ignored, so a viewer that
                doesn't speak these just shows its own default. */}
            <iframe
              id="receipt-frame"
              title={`Receipt for ${viewing.name || viewing.email}`}
              src={`/api/admin/receipt?id=${encodeURIComponent(viewing.id)}&inline=1#view=FitH&navpanes=0&toolbar=1`}
              className="h-[72vh] w-full border-0 bg-neutral-10"
            />
          </div>
        </div>
      )}
    </div>
  );
}
