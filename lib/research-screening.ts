import { ResearchQuestionSchema, type ResearchQuestion } from "@/lib/research-schema";

export type ScreeningLabel = "include" | "exclude" | "maybe";

export type ScreeningResult = {
  label: ScreeningLabel;
  matchedInclusion: string[];
  matchedExclusion: string[];
  reasons: string[];
  method: "transparent-keyword-screen";
  requiresHumanReview: true;
};

/**
 * Transparent first-pass screening. This is deliberately not called semantic
 * screening: it uses normalized lexical matching and always requires a human
 * decision before a paper is included in a review.
 */
function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matchesCriterion(text: string, criterion: string): boolean {
  const normalizedText = normalize(text);
  const normalizedCriterion = normalize(criterion);
  if (!normalizedCriterion) return false;

  // Multiword criteria use phrase matching. Single words require token boundaries.
  if (normalizedCriterion.includes(" ")) return normalizedText.includes(normalizedCriterion);
  return normalizedText.split(" ").includes(normalizedCriterion);
}

export function screenResearchRecord(
  input: ResearchQuestion,
  record: { title: string; abstract?: string | null; year?: number | null; type?: string | null },
): ScreeningResult {
  const question = ResearchQuestionSchema.parse(input);
  const searchableText = [record.title, record.abstract ?? "", record.type ?? ""].join(" ");
  const matchedInclusion = question.inclusionCriteria.filter((criterion) =>
    matchesCriterion(searchableText, criterion),
  );
  const matchedExclusion = question.exclusionCriteria.filter((criterion) =>
    matchesCriterion(searchableText, criterion),
  );

  const reasons: string[] = [];
  if (matchedExclusion.length) reasons.push("One or more exclusion criteria matched.");
  if (matchedInclusion.length) reasons.push("One or more inclusion criteria matched.");
  if (!matchedInclusion.length && !matchedExclusion.length) {
    reasons.push("No configured criterion matched; human screening is required.");
  }

  let label: ScreeningLabel = "maybe";
  if (matchedExclusion.length) label = "exclude";
  else if (question.inclusionCriteria.length > 0 && matchedInclusion.length === question.inclusionCriteria.length) {
    label = "include";
  }

  return {
    label,
    matchedInclusion,
    matchedExclusion,
    reasons,
    method: "transparent-keyword-screen",
    requiresHumanReview: true,
  };
}
