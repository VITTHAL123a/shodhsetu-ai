import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_BYTES = 4 * 1024 * 1024, MAX_TOTAL_BYTES = 4 * 1024 * 1024, MAX_FILES = 10, MAX_TEXT = 120_000;
export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_TOTAL_BYTES + 1024 * 1024) return NextResponse.json({ error: "Upload request exceeds the 4 MB total request limit." }, { status: 413 });
    const form = await request.formData();
    const files = form.getAll("files").filter((item): item is File => item instanceof File);
    if (!files.length || files.length > MAX_FILES) return NextResponse.json({ error: "Upload between 1 and 10 supported files." }, { status: 400 });
    const documents = []; let totalChars = 0, totalBytes = 0;
    for (const file of files) {
      if (!file.size) return NextResponse.json({ error: file.name + " is empty." }, { status: 400 });
      if (file.size > MAX_BYTES) return NextResponse.json({ error: file.name + " exceeds the 4 MB file limit." }, { status: 413 });
      totalBytes += file.size;
      if (totalBytes > MAX_TOTAL_BYTES) return NextResponse.json({ error: "Combined upload exceeds the 4 MB total file limit." }, { status: 413 });
      const ext = file.name.toLowerCase().split(".").pop() ?? "", buffer = Buffer.from(await file.arrayBuffer());
      let text = "", kind = "";
      if (ext === "pdf") {
        kind = "PDF"; const parsed = await pdf(buffer); text = parsed.text ?? "";
        if (!text.trim()) return NextResponse.json({ error: file.name + ": no selectable text found. Scanned-PDF OCR is not enabled." }, { status: 422 });
      } else if (ext === "docx") {
        kind = "Word"; const parsed = await mammoth.extractRawText({ buffer }); text = parsed.value;
      } else if (ext === "xlsx" || ext === "xls") {
        kind = "Excel"; const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
        text = workbook.SheetNames.map(sheetName => {
          const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: "", raw: false }) as unknown[][];
          return "SHEET: " + sheetName + "\n" + rows.slice(0, 500).map(row => row.map(value => String(value ?? "")).join("\t")).join("\n");
        }).join("\n\n");
            } else if (["txt", "md", "csv"].includes(ext)) {
        kind = ext.toUpperCase(); text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
      } else return NextResponse.json({ error: file.name + ": supported formats are PDF, DOCX, XLSX, XLS, TXT, MD and CSV." }, { status: 415 });
      if (!text.trim()) return NextResponse.json({ error: file.name + ": no readable text was extracted." }, { status: 422 });
      if (text.length > MAX_TEXT) text = text.slice(0, MAX_TEXT);
      totalChars += text.length;
      if (totalChars > 500_000) return NextResponse.json({ error: "Combined extracted text exceeds 500,000 characters." }, { status: 413 });
      documents.push({ id: crypto.randomUUID(), name: file.name, kind, characters: text.length, text });
    }
    return NextResponse.json({ mode: "session-only-extraction", documents, limitations: ["Text extraction happens on the ShodhSetu server in this deployment.", "Documents are returned to the browser and are not persisted by this endpoint.", "Scanned-PDF OCR, image OCR and exact PDF page mapping are not available in this first version."] });
  } catch (error) {
    console.error("Knowledge ingestion failed:", error);
    return NextResponse.json({ error: "Could not extract one or more files. Check that they are valid and not encrypted." }, { status: 500 });
  }
}
