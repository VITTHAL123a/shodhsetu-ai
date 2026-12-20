import { NextRequest, NextResponse } from "next/server";
import { buildLiteratureMatrix, structurePaper } from "@/lib/paper-workflow";
import { generateWithLocalModel } from "@/lib/local-llm";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  let body: any;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 }); }

  const question = typeof body?.researchQuestion === "string" ? body.researchQuestion.trim().slice(0, 2000) : "";
  const criteria = Array.isArray(body?.criteria)
    ? body.criteria.filter((v: unknown): v is string => typeof v === "string").slice(0, 20).map((v: string) => v.slice(0, 300))
    : [];
  const rawPapers = Array.isArray(body?.papers) ? body.papers : [];
  if (!rawPapers.length || rawPapers.length > 20) {
    return NextResponse.json({ error: "Provide between 1 and 20 papers." }, { status: 400 });
  }

  let totalChars = 0;
  const papers = [];
  for (let i = 0; i < rawPapers.length; i++) {
    const item = rawPapers[i];
    if (!item || typeof item.text !== "string" || !item.text.trim()) {
      return NextResponse.json({ error: "Paper " + (i + 1) + " has no readable text." }, { status: 400 });
    }
    if (item.text.length > 120000) {
      return NextResponse.json({ error: "Paper " + (i + 1) + " exceeds the 120,000 character limit." }, { status: 413 });
    }
    totalChars += item.text.length;
    if (totalChars > 500000) return NextResponse.json({ error: "Combined paper text exceeds 500,000 characters." }, { status: 413 });
    papers.push(structurePaper({
      text: item.text,
      title: typeof item.title === "string" ? item.title : undefined,
      researchQuestion: question,
      criteria
    }));
  }

  const matrix = buildLiteratureMatrix(papers);
  const counts = {
    include: papers.filter(p => p.screening.decision === "include").length,
    exclude: papers.filter(p => p.screening.decision === "exclude").length,
    maybe: papers.filter(p => p.screening.decision === "maybe").length
  };
  let researchSynthesis: string | null = null;
  let synthesisModel: string | null = null;
  try {
    const paperEvidence = papers.slice(0, 12).map((paper, index) => ({
      number: index + 1,
      title: paper.title,
      abstract: paper.abstract?.text?.slice(0, 1800) ?? null,
      objectives: paper.objectives?.text ?? null,
      methods: paper.methods?.text ?? null,
      results: paper.results?.text ?? null,
      limitations: paper.limitations?.text ?? null,
      conclusion: paper.conclusion?.text ?? null,
      screening: paper.screening?.decision
    }));
    const prompt = [
      "Research question: " + question,
      "Screening criteria: " + criteria.join("; "),
      "Structured paper evidence (extracted from supplied text):",
      JSON.stringify(paperEvidence),
      "Literature matrix:",
      JSON.stringify(matrix),
      "Write a critical cross-paper synthesis: recurring themes, methodological patterns, agreement/disagreement, evidence gaps, limitations, and cautious next research steps. Cite only paper numbers [1] etc. State when a paper section was not extracted. Never invent results."
    ].join("\n\n");
    const generated = await generateWithLocalModel(
      prompt,
      "You are a rigorous systematic literature review assistant. Only use supplied extracted text fields. Do not infer missing methods, sample sizes, statistics or findings. Distinguish extracted facts from cautious interpretation. State that screening suggestions need human review. Answer in the language of the research question.",
      { numPredict: 1800 }
    );
    if (generated) { researchSynthesis = generated.text; synthesisModel = generated.model; }
  } catch (error) {
    console.warn("Local paper synthesis unavailable; returning deterministic paper structure:", error);
  }
  return NextResponse.json({
    mode: researchSynthesis ? "local-llm-paper-synthesis" : "native-paper-workflow",
    papers,
    literatureMatrix: matrix,
    researchSynthesis,
    synthesisModel,
    screeningSummary: counts,
    limitations: [
      "Extraction is deterministic and based only on supplied text; it is not an LLM interpretation.",
      "Section detection depends on recognizable headings and may miss content in unusual layouts.",
      "Relevance is lexical term overlap, not semantic similarity or a study-quality score.",
      "Every include/exclude/maybe suggestion requires human review; no automatic final screening is performed.",
      "Evidence anchors refer to paragraph order in the supplied text, not verified PDF page numbers."
    ]
  });
}
