import { getSmtpConfiguration, sendContactNotification } from "@/lib/email/mailer";
import {
  releaseContactSubmission,
  reserveContactSubmission,
} from "@/lib/email/rate-limit";
import {
  getClientAddress,
  hasTrustedOrigin,
  readJsonRequest,
} from "@/lib/http/request-security";
import { contactSubmissionSchema } from "@/lib/validation/contact";
import { syncGHLLeadWithEmailFallback } from "@/lib/ghl/fallback";
import { createGHLService } from "@/lib/ghl/runtime";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

function jsonResponse(
  status: number,
  body: { ok: boolean; message: string; code?: string; acknowledgement?: "accepted" | "failed" | "not_applicable" },
): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!hasTrustedOrigin(request)) {
    return jsonResponse(403, {
      ok: false,
      code: "ORIGIN_REJECTED",
      message: "This request could not be verified. Please refresh the page and try again.",
    });
  }

  const requestResult = await readJsonRequest(request, MAX_BODY_BYTES);
  if (!requestResult.ok) {
    return jsonResponse(requestResult.status, {
      ok: false,
      code: requestResult.code,
      message: requestResult.message,
    });
  }
  const payload = requestResult.payload;

  const parsed = contactSubmissionSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonResponse(400, {
      ok: false,
      code: "INVALID_SUBMISSION",
      message: "Please check your details and try again.",
    });
  }

  const submission = parsed.data;
  if (submission.website) {
    return jsonResponse(400, {
      ok: false,
      code: "INVALID_SUBMISSION",
      message: "Please check your details and try again.",
    });
  }

  let smtpConfiguration;
  try {
    smtpConfiguration = getSmtpConfiguration();
  } catch {
    console.error("Contact email configuration is unavailable or invalid.");
    return jsonResponse(503, {
      ok: false,
      code: "EMAIL_UNAVAILABLE",
      message: "We can’t send your message right now. Please try again shortly.",
    });
  }

  const clientAddress = getClientAddress(request);
  let reservation;
  try {
    reservation = await reserveContactSubmission(
      clientAddress,
      submission.idempotencyKey,
    );
  } catch {
    console.error("Contact rate-limit storage is unavailable.");
    return jsonResponse(503, {
      ok: false,
      code: "SUBMISSION_UNAVAILABLE",
      message: "We can’t accept your message right now. Please try again shortly.",
    });
  }

  if (reservation === "duplicate") {
    return jsonResponse(409, {
      ok: false,
      code: "DUPLICATE_SUBMISSION",
      message: "This message is already being processed or was received. Please wait before retrying.",
    });
  }
  if (reservation === "limited") {
    return jsonResponse(429, {
      ok: false,
      code: "RATE_LIMITED",
      message: "Please wait a little before sending another message.",
    });
  }

  const ghl = (() => {
    try {
      return createGHLService();
    } catch {
      return undefined;
    }
  })();
  let acknowledgement: "accepted" | "failed" | "not_applicable" = "not_applicable";
  try {
    await syncGHLLeadWithEmailFallback(
      ghl ?? {
        async sync() {
          return {
            status: "disabled",
            reason: "GHL_DISABLED",
          };
        },
      },
      {
        idempotencyKey: submission.idempotencyKey,
        email:
          /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(submission.contact)
            ? submission.contact
            : undefined,
        phone:
          /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(submission.contact)
            ? undefined
            : submission.contact,
        name: submission.name,
        businessName: submission.business,
        interestedService: submission.interestedService,
        requirements: submission.need,
        conversationSummary: submission.conversationSummary,
        leadSource: "Solvevare Website AI Chatbot",
      },
      async () => {
        acknowledgement = await sendContactNotification(
          submission,
          smtpConfiguration,
        );
      },
    );
  } catch {
    try {
      await releaseContactSubmission(clientAddress, submission.idempotencyKey);
    } catch {
      console.error("Failed to release a contact submission reservation.");
    }
    console.error("SMTP did not accept the contact notification.");
    return jsonResponse(502, {
      ok: false,
      code: "EMAIL_DELIVERY_FAILED",
      message: "We couldn’t send your message just now. Your details are still here; please try again.",
    });
  }

  return jsonResponse(200, {
    ok: true,
    acknowledgement,
    message: "Solvevare’s email server accepted your message.",
  });
}
