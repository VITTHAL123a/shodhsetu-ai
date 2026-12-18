import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { generateWithLocalModel, generateWithLocalVisionModel } from "@/lib/local-llm";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_TEXT_CHARS = 55_000;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function getOutputText(data: any): string {
  if (typeof data?.output_text === "string") return data.output_text;
  const chunks: string[] = [];
  for (const item of data?.output ?? []) {
    for (const part of item?.content ?? []) {
      if (part?.type === "output_text" && part.text) chunks.push(part.text);
    }
  }
  return chunks.join("\n");
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  try {
    const form = await request.formData();
    const file = form.get("file");
    const question = String(form.get("question") ?? "").trim();
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a PDF, Excel, Word or image file first." }, { status: 400 });
    }
    if (file.size === 0) return NextResponse.json({ error: "The selected file is empty." }, { status: 400 });
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File is larger than 15 MB. Please upload a smaller file." }, { status: 413 });
    }

    const name = file.name;
    const ext = name.toLowerCase().split(".").pop() ?? "";
    const buffer = Buffer.from(await file.arrayBuffer());
    let extracted = "";
    let fileKind = "";
    let imagePart: { type: "input_image"; image_url: string } | null = null;
    let notes: string[] = [];

    if (ext === "pdf" || file.type === "application/pdf") {
      fileKind = "PDF";
      const parsed = await pdf(buffer);
      extracted = parsed.text ?? "";
      notes.push(`PDF pages detected: ${parsed.numpages ?? "unknown"}.`);
      if (!extracted.trim()) {
        return NextResponse.json({
          error: "No selectable text was found in this PDF. It may be a scanned document; OCR for scanned PDFs is not enabled yet."
        }, { status: 422 });
      }
    } else if (["xlsx", "xls"].includes(ext)) {
      fileKind = "Excel workbook";
      const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
      const sections: string[] = [];
      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false }) as unknown[][];
        const preview = rows.slice(0, 250).map(row => row.map(value => String(value ?? "")).join("\t")).join("\n");
        sections.push(`SHEET: ${sheetName}\nROWS: ${rows.length}\n${preview}`);
        if (rows.length > 250) notes.push(`Sheet "${sheetName}" has ${rows.length} rows; only the first 250 rows were included in this analysis.`);
      }
      extracted = sections.join("\n\n");
    } else if (ext === "docx" || file.type.includes("wordprocessingml")) {
      fileKind = "Word document";
      const result = await mammoth.extractRawText({ buffer });
      extracted = result.value;
      if (result.messages.length) notes.push("Some Word formatting or embedded objects may not be represented in extracted text.");
    } else if (IMAGE_TYPES.has(file.type) || ["png", "jpg", "jpeg", "webp"].includes(ext)) {
      fileKind = "Image";
      const mime = IMAGE_TYPES.has(file.type) ? file.type : (ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");
      imagePart = { type: "input_image", image_url: `data:${mime};base64,${buffer.toString("base64")}` };
    } else {
      return NextResponse.json({ error: "Unsupported file. Use PDF, XLSX, XLS, DOCX, PNG, JPG or WEBP." }, { status: 415 });
    }

    if (extracted.length > MAX_TEXT_CHARS) {
      extracted = extracted.slice(0, MAX_TEXT_CHARS);
      notes.push("The extracted content was long, so analysis used the first 55,000 characters. Upload smaller sections for a complete review.");
    }
    if (!imagePart && !extracted.trim()) {
      return NextResponse.json({ error: "No readable text or data was found in this file." }, { status: 422 });
    }

    if (!apiKey) {
      if (imagePart) {
        const generated = await generateWithLocalVisionModel(
          "User question: " + (question || "Describe this image carefully, extract visible text and tables, identify charts or diagrams, and distinguish direct observations from uncertain interpretations."),
          "You are ShodhSetu's visual research assistant. Inspect only the supplied image. Transcribe visible text faithfully, preserve units and values, describe charts without inventing unseen data, flag illegible regions, and state uncertainty. Answer in clear Hindi/Hinglish unless asked otherwise.",
          imagePart.image_url
        );
        if (generated) return NextResponse.json({
          fileName: name, fileType: fileKind, analysis: generated.text, notes,
          mode: "local-vision-analysis", model: generated.model
        });
        return NextResponse.json({ error: "No supported local vision model is installed. Install a vision model in Ollama (for example qwen2.5vl or llava), or use a hosted vision provider. No API key is required when a local vision model is available." }, { status: 503 });
      }
      try {
        const generated = await generateWithLocalModel(
          `File: ${name}\\nType: ${fileKind}\\nUser question: ${question || "Analyze the document and explain its findings, evidence, patterns and limitations."}\\n\\nDocument text (may be incomplete):\\n${extracted.slice(0, 42000)}\\n\\nProvide overview, key findings, evidence-backed details, important values, limitations, and follow-up questions. Cite sections or quoted phrases only when present in the supplied text. For spreadsheets, do not infer statistical significance without a valid test.`,
          "You are ShodhSetu, a careful document research assistant. Analyze only supplied content. Never invent values, page numbers, quotations, sources or citations. State when information is missing. Answer in clear Hindi/Hinglish unless asked otherwise. Distinguish observed facts from interpretation.",
          { numPredict: 2200 }
        );
        if (generated) return NextResponse.json({
          fileName: name, fileType: fileKind, analysis: generated.text, notes,
          mode: "local-llm-analysis", model: generated.model
        });
      } catch (modelError) {
        console.warn("Local LLM unavailable; falling back to deterministic file inspection:", modelError);
      }
      const lines = extracted.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const words = extracted.match(/\b[\p{L}\p{N}][\p{L}\p{N}'’-]*\b/gu) ?? [];
      const preview = lines.slice(0, 35).join("\n").slice(0, 9000);
      const report = [
        "# ShodhSetu file inspection (keyless mode)",
        "",
        `**File:** ${name}`,
        `**Type:** ${fileKind}`,
        `**Extracted characters:** ${extracted.length.toLocaleString()}`,
        `**Approximate words:** ${words.length.toLocaleString()}`,
        `**Non-empty lines / rows:** ${lines.length.toLocaleString()}`,
        "",
        "## Content preview",
        preview || "No text preview is available.",
        "",
        "## Processing notes",
        ...(notes.length ? notes.map(note => `- ${note}`) : ["- Text extraction completed without additional warnings."]),
        "",
        "## Limitations",
        "- This is deterministic extraction and inspection, not AI interpretation or a scientific conclusion.",
        "- For spreadsheets, values are shown as extracted rows; formulas, statistical tests and causal claims have not been independently validated.",
        "- Scanned PDFs need OCR, and image understanding needs a configured vision model.",
        "- The preview is limited; inspect the original file before relying on any result.",
        "",
        "## Your research question",
        question || "No specific question was supplied."
      ].join("\n");
      return NextResponse.json({ fileName: name, fileType: fileKind, analysis: report, notes, mode: "native-file-inspection" });
    }

    const instructions = `You are ShodhSetu AI, a careful research and document-analysis assistant. Analyze only the content supplied by the user. Never invent facts, values, quotations, page numbers, sheet names, citations, or sources. If something is not present, say "Not stated in the file". Clearly distinguish observed facts from your interpretation. For spreadsheets, identify columns, data quality issues, missing values, patterns and calculations only when the provided data supports them; show formulas or explain calculation assumptions. Do not claim statistical significance without a valid test and adequate data. For PDFs and Word documents, summarize the argument, methods, evidence, findings, limitations and useful follow-up questions. For images, describe visible content and transcribe legible text while marking uncertain readings. Answer in simple Hindi/Hinglish unless the user explicitly asks otherwise. Use clear Markdown headings and concise tables where useful. Include a final section called "Evidence & limitations" that says what parts of the file support the conclusions and what could not be verified.`;
    const userText = `File name: ${name}\nFile type: ${fileKind}\nUser's research question: ${question || "Analyze this file and explain its important information, findings, patterns and limitations."}\n\nExtracted file content:\n${extracted || "[Image attached for visual analysis]"}\n\nAdditional processing notes: ${notes.join(" ") || "None"}\n\nProduce a useful, evidence-grounded analysis with: (1) short overview, (2) key findings, (3) detailed analysis appropriate to the file type, (4) important numbers or evidence, (5) limitations or missing information, and (6) practical next research steps.`;

    const content: any[] = [{ type: "input_text", text: userText }];
    if (imagePart) content.push(imagePart);

    const aiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions,
        input: [{ role: "user", content }],
        max_output_tokens: 3000
      })
    });
    const aiData = await aiResponse.json();
    if (!aiResponse.ok) {
      const message = aiData?.error?.message || "The AI provider could not complete this analysis.";
      return NextResponse.json({ error: message }, { status: aiResponse.status === 429 ? 429 : 502 });
    }
    const analysis = getOutputText(aiData);
    if (!analysis.trim()) {
      return NextResponse.json({ error: "The AI returned an empty analysis. Please try again." }, { status: 502 });
    }

    return NextResponse.json({
      fileName: name,
      fileType: fileKind,
      analysis,
      notes,
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini"
    });
  } catch (error) {
    console.error("Document analysis failed:", error);
    return NextResponse.json({ error: "Could not read this file. Check that it is a valid, unencrypted document and try again." }, { status: 500 });
  }
}
