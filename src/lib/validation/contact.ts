import { z } from "zod";

const phonePattern = /^\+?[0-9][0-9 ().-]*$/;

export const contactSubmissionSchema = z
  .object({
    idempotencyKey: z.string().uuid(),
    need: z.string().trim().min(1).max(2000),
    name: z.string().trim().min(1).max(100).optional(),
    business: z.string().trim().min(1).max(300),
    interestedService: z.string().trim().min(1).max(200).optional(),
    conversationSummary: z.string().trim().min(1).max(4000).optional(),
    contact: z.string().trim().min(1).max(254),
    website: z.string().trim().max(200).optional().default(""),
  })
  .strict()
  .refine(
    ({ contact }) => {
      if (z.string().email().safeParse(contact).success) return true;
      const digits = contact.replace(/\D/g, "");
      return phonePattern.test(contact) && digits.length >= 7 && digits.length <= 15;
    },
    { path: ["contact"], message: "Enter a valid email address or phone number." },
  );

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;

export function getReplyTo(contact: string): string | undefined {
  const parsedEmail = z.string().email().safeParse(contact);
  return parsedEmail.success ? parsedEmail.data : undefined;
}
