import "server-only";

import nodemailer from "nodemailer";
import { z } from "zod";
import { createContactEmail } from "@/lib/email/templates/contact";
import { getReplyTo, type ContactSubmission } from "@/lib/validation/contact";

const emailAddressSchema = z.string().trim().email();

const smtpConfigurationSchema = z
  .object({
    host: z.string().trim().min(1),
    port: z.coerce.number().int().min(1).max(65535),
    secure: z.enum(["true", "false"]).transform((value) => value === "true"),
    user: z.string().min(1),
    password: z.string().min(1),
    from: emailAddressSchema,
    recipient: emailAddressSchema,
  })
  .superRefine(({ port, secure }, context) => {
    if (port === 465 && !secure) {
      context.addIssue({
        code: "custom",
        path: ["secure"],
        message: "SMTP port 465 requires implicit TLS.",
      });
    }
    if (port === 587 && secure) {
      context.addIssue({
        code: "custom",
        path: ["secure"],
        message: "SMTP port 587 requires STARTTLS.",
      });
    }
  });

export type SmtpConfiguration = z.infer<typeof smtpConfigurationSchema>;

export class ContactDeliveryError extends Error {
  constructor(
    message: string,
    readonly safeToRetry: boolean,
  ) {
    super(message);
    this.name = "ContactDeliveryError";
  }
}

export function getSmtpConfiguration(): SmtpConfiguration {
  const parsed = smtpConfigurationSchema.safeParse({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE,
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM,
    recipient: process.env.CONTACT_EMAIL,
  });

  if (!parsed.success) {
    throw new Error("SMTP configuration is missing or invalid.");
  }

  return parsed.data;
}

export async function sendContactNotification(
  submission: ContactSubmission,
  configuration: SmtpConfiguration,
): Promise<"accepted" | "failed" | "not_applicable"> {
  const transport = nodemailer.createTransport({
    host: configuration.host,
    port: configuration.port,
    secure: configuration.secure,
    requireTLS: configuration.port === 587,
    auth: {
      user: configuration.user,
      pass: configuration.password,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const email = createContactEmail({
    need: submission.need,
    name: submission.name,
    business: submission.business,
    location: submission.location,
    interestedService: submission.interestedService,
    conversationSummary: submission.conversationSummary,
    contact: submission.contact,
    submittedAt: new Date(),
  });
  const replyTo = getReplyTo(submission.contact);
  let result;
  try {
    result = await transport.sendMail({
      from: configuration.from,
      to: configuration.recipient,
      ...(replyTo ? { replyTo } : {}),
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
  } catch (error) {
    const responseCode =
      error && typeof error === "object" && "responseCode" in error
        ? error.responseCode
        : undefined;
    throw new ContactDeliveryError(
      "SMTP did not confirm acceptance of the team notification.",
      typeof responseCode === "number" &&
        responseCode >= 400 &&
        responseCode < 600,
    );
  }

  if (result.accepted.length === 0) {
    throw new ContactDeliveryError(
      "SMTP did not accept the notification recipient.",
      true,
    );
  }

  // The team notification is already accepted. An acknowledgement failure must
  // not invite a retry that would send the same lead to the team again.
  if (replyTo) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const acknowledgement = await transport.sendMail({
        from: configuration.from,
        to: replyTo,
        replyTo: configuration.recipient,
        subject: "We received your enquiry — Solvevare",
        text: "Thanks for contacting Solvevare. We received your enquiry through our website. Our team will review it and follow up during US business hours.\n\nIf you have anything to add, reply to this email.\n\nSolvevare",
        html: '<!doctype html><html lang="en"><body style="font-family:Arial,Helvetica,sans-serif;color:#1d1d1f;padding:24px"><h1 style="font-size:22px">Thanks for contacting Solvevare</h1><p>We received your enquiry through our website. Our team will review it and follow up during US business hours.</p><p>If you have anything to add, reply to this email.</p><p>Solvevare</p></body></html>',
      });
      if (acknowledgement.accepted.length === 0) {
        console.error("SMTP did not accept the customer acknowledgement.");
        return "failed";
      }
      return "accepted";
    } catch (error) {
      // Retry only an explicit temporary SMTP rejection, never an uncertain
      // timeout after DATA where the message might already have been accepted.
      const code = (error as {responseCode?:number})?.responseCode;
      if (attempt === 0 && code && code >= 400 && code < 500) continue;
      console.error("Customer acknowledgement delivery failed after the team notification was accepted.");
      return "failed";
    }
    }
    return "failed";
  }
  return "not_applicable";
}
