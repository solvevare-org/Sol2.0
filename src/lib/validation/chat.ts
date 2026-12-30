import { z } from "zod";

const contextSchema = z
  .object({
    serviceSlug: z.string().trim().min(1).max(100).optional(),
    serviceGroup: z.string().trim().min(1).max(100).optional(),
    industrySlug: z.string().trim().min(1).max(100).optional(),
    documentType: z
      .enum(["company", "service", "industry", "location"])
      .optional(),
    sectionType: z
      .enum([
        "overview",
        "problem",
        "feature",
        "implementation-step",
        "faq",
        "industry-overview",
        "industry-service",
        "company-overview",
        "company-identity",
        "company-contact",
        "location-context",
      ])
      .optional(),
  })
  .strict();

export const chatRequestSchema = z
  .object({
    requestId: z.string().uuid().optional(),
    message: z.string().trim().min(1).max(2000),
    conversation: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().trim().min(1).max(2000),
          })
          .strict(),
      )
      .max(8)
      .optional()
      .default([]),
    context: contextSchema.optional(),
    website: z.string().trim().max(200).optional().default(""),
  })
  .strict();

export type ChatRequest = z.infer<typeof chatRequestSchema>;
