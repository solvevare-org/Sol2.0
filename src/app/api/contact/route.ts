import { getSmtpConfiguration, sendContactNotification } from "@/lib/email/mailer";
import {
  releaseContactSubmission,
  reserveContactSubmission,
} from "@/lib/email/rate-limit";
import { contactSubmissionSchema } from "@/lib/validation/contact";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

function jsonResponse(
  status: number,
  body: { ok: boolean; message: string; code?: string },
): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function hasTrustedOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const requestHost = request.headers.get("host")?.split(",")[0].trim();
    const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
    const requestProtocol =
      forwardedProtocol ?? new URL(request.url).protocol.replace(/:$/, "");
    const originUrl = new URL(origin);
    return (
      Boolean(requestHost) &&
      originUrl.host.toLowerCase() === requestHost?.toLowerCase() &&
      originUrl.protocol === `${requestProtocol}:`
    );
  } catch {
    return false;
  }
}

function getClientAddress(request: Request): string {
  const directAddress = request.headers.get("x-real-ip")?.trim();
  if (directAddress) return directAddress;

  const forwardedAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedAddress || "unknown";
}

export async function POST(request: Request): Promise<Response> {
  if (!hasTrustedOrigin(request)) {
    return jsonResponse(403, {
      ok: false,
      code: "ORIGIN_REJECTED",
      message: "This request could not be verified. Please refresh the page and try again.",
    });
  }

  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    return jsonResponse(415, {
      ok: false,
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Please submit the form again.",
    });
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse(413, {
      ok: false,
      code: "PAYLOAD_TOO_LARGE",
      message: "Some of the submitted information is too long. Please shorten it and try again.",
    });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse(400, {
      ok: false,
      code: "INVALID_REQUEST",
      message: "We could not read your request. Please try again.",
    });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse(413, {
      ok: false,
      code: "PAYLOAD_TOO_LARGE",
      message: "Some of the submitted information is too long. Please shorten it and try again.",
    });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse(400, {
      ok: false,
      code: "INVALID_JSON",
      message: "We could not read your request. Please try again.",
    });
  }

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

  try {
    await sendContactNotification(submission, smtpConfiguration);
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
    message: "Solvevare’s email server accepted your message.",
  });
}
