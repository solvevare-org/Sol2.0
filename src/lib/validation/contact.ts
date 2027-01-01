import { z } from "zod";

const emailAddressSchema = z.string().trim().email();
const phonePattern = /^\+?[0-9](?:[0-9 ().-]*[0-9])?$/;

export function hasMeaningfulLeadValue(value: string): boolean {
  return /[\p{L}\p{N}]/u.test(value);
}

export function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  if (!emailAddressSchema.safeParse(trimmed).success) return false;
  if (trimmed.includes("mailto:")) return false;
  if (trimmed.length > 254 || whitespaceInEmail(trimmed)) return false;
  const parts = trimmed.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || local.length > 64) return false;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return false;
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  if (labels.some((label) => !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))) return false;
  const topLevelDomain = labels[labels.length - 1];
  return /^[A-Za-z]{2,63}$/.test(topLevelDomain);
}

function whitespaceInEmail(value: string): boolean {
  return /\s/.test(value);
}

export function isValidPhoneNumber(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return phonePattern.test(value.trim()) && digits.length >= 7 && digits.length <= 15;
}

export function isContactLike(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.includes("@") ||
    /^[+]?[\d][\d ().-]*$/.test(trimmed) ||
    /\b(?:mailto|e-?mail)\b/i.test(trimmed);
}

export const contactValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(254)
  .refine(
    (contact) =>
      isValidEmailAddress(contact) ||
      isValidPhoneNumber(contact),
    "Enter a valid email address or phone number.",
  );

export const locationValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine((location) => !isContactLike(location), "Enter a city or region, not contact information.")
  .refine((location) => !isValidEmailAddress(location) && !isValidPhoneNumber(location), "Enter a valid business location.")
  .refine((location) => /[\p{L}\p{N}]/u.test(location), "Enter a meaningful business location.")
  .refine((location) => /[\p{L}]/u.test(location), "Enter a location containing letters.")
  .refine((location) => {
    const compact = location.replace(/[\s,.-]/gu, "");
    return compact.length > 0 && /[\p{L}\p{N}]/u.test(compact);
  }, "Enter a valid business location.");

export function isValidLocation(value: string): boolean {
  return locationValueSchema.safeParse(value).success;
}

const meaningfulLeadValueSchema = (maximumLength: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maximumLength)
    .refine(hasMeaningfulLeadValue, "Enter a meaningful value.");

export const contactSubmissionSchema = z
  .object({
    idempotencyKey: z.string().uuid(),
    need: z.string().trim().min(1).max(2000),
    name: meaningfulLeadValueSchema(100).optional(),
    business: meaningfulLeadValueSchema(300),
    location: locationValueSchema.optional(),
    interestedService: z.string().trim().min(1).max(200).optional(),
    conversationSummary: z.string().trim().min(1).max(4000).optional(),
    contact: contactValueSchema,
    website: z.string().trim().max(200).optional().default(""),
  })
  .strict();

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;

export function getReplyTo(contact: string): string | undefined {
  const trimmed = contact.trim();
  return isValidEmailAddress(trimmed) ? trimmed : undefined;
}
