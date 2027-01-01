import {
  ContactDeliveryError,
  getSmtpConfiguration,
  sendContactNotification,
} from "@/lib/email/mailer";
import {
  releaseContactSubmission,
  reserveContactSubmission,
} from "@/lib/email/rate-limit";
import {
  getClientAddress,
  hasTrustedOrigin,
  readJsonRequest,
} from "@/lib/http/request-security";
import {
  contactSubmissionSchema,
  isValidEmailAddress,
} from "@/lib/validation/contact";
import {
  syncGHLLeadWithEmailFallback,
  type GHLLeadSyncStatus,
} from "@/lib/ghl/fallback";
import { createGHLService } from "@/lib/ghl/runtime";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

function jsonResponse(
  status: number,
  body: {
    ok: boolean;
    message: string;
    code?: string;
    acknowledgement?: "accepted" | "failed" | "not_applicable";
    crmSync?: GHLLeadSyncStatus;
    teamNotification?: "accepted" | "failed" | "unknown";
  },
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
  const crmSyncState: { value: GHLLeadSyncStatus } = { value: "failed" };
  let teamNotification: "accepted" | "failed" | "unknown" = "unknown";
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
        email: isValidEmailAddress(submission.contact)
          ? submission.contact
          : undefined,
        phone: isValidEmailAddress(submission.contact)
          ? undefined
          : submission.contact,
        name: submission.name,
        businessName: submission.business,
        interestedService: submission.interestedService,
        requirements: [
          submission.need,
          ...(submission.location
            ? [`Business location: ${submission.location}`]
            : []),
        ].join("\n\n"),
        conversationSummary: submission.conversationSummary,
        leadSource: "Solvevare Website AI Chatbot",
      },
      async () => {
        acknowledgement = await sendContactNotification(
          submission,
          smtpConfiguration,
        );
        teamNotification = "accepted";
      },
      (status) => {
        crmSyncState.value = status;
      },
    );
  } catch (error: unknown) {
    const safeToRetry =
      error instanceof ContactDeliveryError && error.safeToRetry;
    console.error("Contact notification delivery did not complete.");
    const crmAccepted =
      crmSyncState.value === "created" || crmSyncState.value === "updated";
    if (safeToRetry && !crmAccepted) {
      try {
        await releaseContactSubmission(
          clientAddress,
          submission.idempotencyKey,
        );
      } catch {
        console.error("Failed to release a contact submission reservation.");
      }
    }
    if (crmAccepted) {
      return jsonResponse(200, {
        ok: true,
        acknowledgement: "not_applicable",
        crmSync: crmSyncState.value,
        teamNotification: safeToRetry ? "failed" : "unknown",
        message: safeToRetry
          ? "Your enquiry was saved in the CRM, but the team email was not accepted."
          : "Your enquiry was saved in the CRM, but the team email delivery could not be confirmed. Please do not submit it again.",
      });
    }
    return jsonResponse(502, {
      ok: false,
      code: safeToRetry ? "EMAIL_DELIVERY_FAILED" : "DELIVERY_UNCERTAIN",
      message: safeToRetry
        ? "We couldn’t send your message just now. Your details are still here; please try again."
        : "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact the team directly if you need a status update.",
    });
  }

  return jsonResponse(200, {
    ok: true,
    acknowledgement,
    crmSync: crmSyncState.value,
    teamNotification,
    message: "The team notification was accepted.",
  });
}
