/**
 * ShodhSetu Paper Workflow: original deterministic extraction and screening.
 * Results are triage aids, not scientific validation.
 */
export type EvidenceAnchor = { paragraph: number; section: string; excerpt: string };
export type PaperSection = { name: string; text: string; evidence: EvidenceAnchor[] };
export type ScreeningDecision = "include" | "exclude" | "maybe";
export type StructuredPaper = {
  title: string; abstract: PaperSection | null; objectives: PaperSection | null;
  methods: PaperSection | null; results: PaperSection | null;
  limitations: PaperSection | null; conclusion: PaperSection | null;
  keyTerms: string[];
  screening: { decision: ScreeningDecision; relevance: number; matchedTerms: string[]; missingTerms: string[]; reason: string; humanReviewRequired: true };
};
const GROUPS = [
  ["abstract", ["abstract"]],
  ["objectives", ["objective","objectives","aim","aims","research question","purpose"]],
  ["methods", ["method","methods","methodology","materials and methods","experimental setup","study design"]],
  ["results", ["result","results","findings","experiments","evaluation"]],
  ["limitations", ["limitation","limitations","threats to validity","study limitations"]],
  ["conclusion", ["conclusion","conclusions","discussion","future work"]]
] as const;
const STOP = new Set("about above after again against also among because been being between both could each from have into more most other over same should some such than that their there these they this those through under using very were what when where which while with within would your the and for are was but not you its our can may will has had per via use".split(" "));
const normalize = (s: string) => s.toLocaleLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const terms = (s: string) => [...new Set(normalize(s).split(/\s+/u).filter(t => t.length > 2 && !STOP.has(t)))];
function titleFrom(text: string, supplied?: string) {
  return supplied?.trim().slice(0,300) || text.split(/\r?\n/u).map(s => s.trim()).find(s => s.length >= 8 && s.length <= 240) || "Untitled paper (title not detected)";
}
function heading(line: string): string | null {
  const candidate = line.trim().replace(/^\d+(?:\.\d+)*\s*/, "").replace(/[:.]$/, "").toLowerCase();
  for (const [key, labels] of GROUPS) if ((labels as readonly string[]).includes(candidate)) return key;
  return null;
}
function collect(text: string) {
  const map = new Map<string, Array<{index:number;text:string}>>();
  let active = "body", index = 0;
  for (const raw of text.split(/\r?\n/u)) {
    const line = raw.trim(); if (!line) continue;
    const h = heading(line); if (h) { active = h; continue; }
    if (line.length < 35) continue;
    index++; const arr = map.get(active) ?? [];
    arr.push({index,text:line.slice(0,4000)}); map.set(active,arr);
  }
  return map;
}
function section(name: string, entries?: Array<{index:number;text:string}>): PaperSection | null {
  if (!entries?.length) return null;
  const chosen = entries.slice(0,8);
  return {name,text:chosen.map(x=>x.text).join("\n\n").slice(0,12000),evidence:chosen.map(x=>({paragraph:x.index,section:name,excerpt:x.text.slice(0,500)}))};
}
export function structurePaper(input: {text:string;title?:string;researchQuestion?:string;criteria?:string[]}): StructuredPaper {
  const text = input.text.slice(0,120000), map = collect(text);
  const get = (key:string) => map.get(key) ?? [];
  const body = text.split(/\n\s*\n|(?<=[.!?])\s+(?=[A-Z0-9])/u).map(s=>s.replace(/\s+/g," ").trim()).filter(s=>s.length>=35).slice(0,500).map((text,index)=>({index:index+1,text}));
  const objectives = get("objectives").length ? get("objectives") : body.filter(p=>/\b(aim|objective|we investigate|this study|this paper|research question)\b/i.test(p.text)).slice(0,4);
  const methods = get("methods").length ? get("methods") : body.filter(p=>/\b(method|dataset|sample|participants|we used|experiment|survey|regression|model)\b/i.test(p.text)).slice(0,5);
  const results = get("results").length ? get("results") : body.filter(p=>/\b(results show|we found|finding|accuracy|significant|increased|decreased|outperformed)\b/i.test(p.text)).slice(0,5);
  const limitations = get("limitations").length ? get("limitations") : body.filter(p=>/\b(limitation|future work|threat to validity|however|small sample|cannot generalize)\b/i.test(p.text)).slice(0,4);
  const queryTerms = terms([input.researchQuestion ?? "",...(input.criteria ?? [])].join(" "));
  const corpus = normalize(titleFrom(text,input.title)+" "+text);
  const matchedTerms = queryTerms.filter(t=>corpus.includes(t)), missingTerms = queryTerms.filter(t=>!corpus.includes(t));
  const relevance = queryTerms.length ? Math.round(matchedTerms.length/queryTerms.length*100) : 0;
  const decision: ScreeningDecision = !queryTerms.length ? "maybe" : relevance>=45 ? "include" : relevance<15 ? "exclude" : "maybe";
  const counts = new Map<string,number>(), normalizedText = normalize(text);
  for (const term of terms(text)) counts.set(term, normalizedText.split(term).length-1);
  const keyTerms = [...counts.keys()].sort((a,b)=>(counts.get(b)??0)-(counts.get(a)??0)||a.localeCompare(b)).slice(0,12);
  return {
    title:titleFrom(text,input.title),
    abstract:section("abstract",get("abstract")) ?? section("abstract (not explicitly labelled)",body.slice(0,2)),
    objectives:section("objectives",objectives),methods:section("methods",methods),
    results:section("results",results),limitations:section("limitations",limitations),
    conclusion:section("conclusion",get("conclusion")),keyTerms,
    screening:{decision,relevance,matchedTerms,missingTerms,reason:queryTerms.length ? "Matched "+matchedTerms.length+" of "+queryTerms.length+" research-question/criteria terms. Lexical triage only." : "No research question or screening criteria were supplied.",humanReviewRequired:true}
  };
}
export function buildLiteratureMatrix(papers: StructuredPaper[]) {
  return papers.map((p,index)=>({
    id:index+1,title:p.title,
    objective:p.objectives?.text.slice(0,500) ?? "Not stated in supplied text",
    methods:p.methods?.text.slice(0,500) ?? "Not stated in supplied text",
    results:p.results?.text.slice(0,500) ?? "Not stated in supplied text",
    limitations:p.limitations?.text.slice(0,500) ?? "Not stated in supplied text",
    screening:p.screening.decision,relevance:p.screening.relevance,
    evidenceAnchorCount:[p.abstract,p.objectives,p.methods,p.results,p.limitations,p.conclusion].reduce((n,s)=>n+(s?.evidence.length??0),0)
  }));
}
