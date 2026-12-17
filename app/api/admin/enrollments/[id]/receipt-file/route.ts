import { NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { deleteReceiptFile, getReceiptFile, saveReceiptFile } from "@/lib/receipt-files";
import { RECEIPT_MAX_BYTES } from "@/lib/receipt-file-shape";

export const runtime = "nodejs";

/**
 * The receipt an admin uploaded for one payment: store it, show it, remove it.
 *
 * Separate from /api/admin/receipt, which draws the academy's own receipt
 * from the payment row. This one hands back a file exactly as it was given.
 */

type Context = { params: Promise<{ id: string }> };

const unauthenticated = () => NextResponse.json({ error: "Not signed in." }, { status: 401 });

export async function GET(request: Request, context: Context) {
  if (!(await isAdminRequestAuthenticated())) return unauthenticated();
  const { id } = await context.params;

  const file = await getReceiptFile(id);
  if (!file) return NextResponse.json({ error: "No receipt uploaded." }, { status: 404 });

  const inline = new URL(request.url).searchParams.get("inline") === "1";
  return new NextResponse(Buffer.from(file.bytes), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(file.bytes.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${file.name}"`,
      // The type above was read from the bytes on the way in; this stops a
      // browser second-guessing it into something that runs.
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

export async function POST(request: Request, context: Context) {
  if (!(await isAdminRequestAuthenticated())) return unauthenticated();
  const { id } = await context.params;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected a file upload." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file received." }, { status: 400 });
  }
  if (file.size > RECEIPT_MAX_BYTES) {
    return NextResponse.json({ error: "That file is over 5 MB." }, { status: 413 });
  }

  const result = await saveReceiptFile(id, {
    name: file.name,
    bytes: new Uint8Array(await file.arrayBuffer()),
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: Context) {
  if (!(await isAdminRequestAuthenticated())) return unauthenticated();
  const { id } = await context.params;
  await deleteReceiptFile(id);
  return NextResponse.json({ ok: true });
}
