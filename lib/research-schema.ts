import { z } from "zod";

/**
 * ShodhSetu-owned research data contracts.
 * These schemas describe extracted observations, not scientific truth.
 * Every source-derived claim must retain a document location or be marked unsupported.
 */

export const EvidenceAnchorSchema = z.object({
  documentId: z.string().min(1),
  fileName: z.string().min(1),
  page: z.number().int().positive().nullable(),
  section: z.string().trim().min(1).max(500).nullable(),
  excerpt: z.string().trim().min(1).max(4000),
  extractionMethod: z.enum(["text", "table", "ocr", "model", "human"]),
  confidence: z.number().min(0).max(1).nullable(),
});

export const SupportedFieldSchema = <T extends z.ZodType>(valueSchema: T) =>
  z.object({
    value: valueSchema.nullable(),
    evidence: z.array(EvidenceAnchorSchema).default([]),
    status: z.enum(["supported", "not_stated", "uncertain", "conflicting"]),
    notes: z.string().max(2000).optional(),
  }).superRefine((field, ctx) => {
    if (field.status === "supported" && (field.value === null || field.evidence.length === 0)) {
      ctx.addIssue({
        code: "custom",
        message: "A supported field must have a value and at least one evidence anchor.",
      });
    }
    if (field.status === "not_stated" && field.value !== null) {
      ctx.addIssue({
        code: "custom",
        message: "A field marked not_stated must not contain an inferred value.",
      });
    }
  });

export const OutcomeSchema = z.object({
  name: z.string().min(1).max(500),
  value: z.number().finite().nullable(),
  unit: z.string().max(100).nullable(),
  direction: z.enum(["higher_is_better", "lower_is_better", "not_applicable", "unclear"]),
  populationOrSample: z.string().max(1000).nullable(),
  uncertainty: z.string().max(1000).nullable(),
  comparator: z.string().max(1000).nullable(),
  evidence: z.array(EvidenceAnchorSchema).min(1),
});

export const PaperAnalysisSchema = z.object({
  schemaVersion: z.literal("1.0"),
  documentId: z.string().min(1),
  bibliographic: z.object({
    title: SupportedFieldSchema(z.string().max(2000)),
    authors: SupportedFieldSchema(z.array(z.string().max(300))),
    publicationYear: SupportedFieldSchema(z.number().int().min(1500).max(2200)),
    doi: SupportedFieldSchema(z.string().regex(/^10\.\d{4,9}\/\S+$/i)),
    venue: SupportedFieldSchema(z.string().max(1000)),
  }),
  research: z.object({
    problem: SupportedFieldSchema(z.string().max(5000)),
    researchQuestion: SupportedFieldSchema(z.string().max(5000)),
    contribution: SupportedFieldSchema(z.string().max(5000)),
    methods: SupportedFieldSchema(z.array(z.string().max(2000))),
    datasetOrPopulation: SupportedFieldSchema(z.string().max(3000)),
    limitations: SupportedFieldSchema(z.array(z.string().max(2000))),
    ethicsAndFunding: SupportedFieldSchema(z.string().max(3000)),
  }),
  outcomes: z.array(OutcomeSchema).max(200),
  extraction: z.object({
    provider: z.string().max(200).nullable(),
    model: z.string().max(200).nullable(),
    completedAt: z.string().datetime().nullable(),
    warnings: z.array(z.string().max(1000)).max(100).default([]),
  }),
});

export const ScreeningDecisionSchema = z.object({
  paperId: z.string().min(1),
  decision: z.enum(["include", "exclude", "maybe"]),
  reason: z.string().trim().min(1).max(3000),
  decidedBy: z.enum(["human", "assistant"]),
  decidedAt: z.string().datetime(),
  criteriaVersion: z.string().min(1).max(100),
});

export const ResearchQuestionSchema = z.object({
  question: z.string().trim().min(3).max(2000),
  inclusionCriteria: z.array(z.string().trim().min(1).max(500)).max(50).default([]),
  exclusionCriteria: z.array(z.string().trim().min(1).max(500)).max(50).default([]),
});

export type EvidenceAnchor = z.infer<typeof EvidenceAnchorSchema>;
export type PaperAnalysis = z.infer<typeof PaperAnalysisSchema>;
export type ScreeningDecision = z.infer<typeof ScreeningDecisionSchema>;
export type ResearchQuestion = z.infer<typeof ResearchQuestionSchema>;
