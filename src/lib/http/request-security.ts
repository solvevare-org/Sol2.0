export type JsonRequestReadResult =
  | { ok: true; payload: unknown }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
    };

export function hasTrustedOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const requestHost = request.headers.get("host")?.split(",")[0].trim();
    const forwardedProtocol = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim();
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

export function getClientAddress(request: Request): string {
  const directAddress = request.headers.get("x-real-ip")?.trim();
  if (directAddress) return directAddress;

  const forwardedAddress = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  return forwardedAddress || "unknown";
}

export async function readJsonRequest(
  request: Request,
  maxBodyBytes: number,
): Promise<JsonRequestReadResult> {
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") ?? "",
    )
  ) {
    return {
      ok: false,
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Please submit the form again.",
    };
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    try {
      await request.body?.cancel();
    } catch {
      // Cancellation is best effort; the size rejection remains authoritative.
    }
    return {
      ok: false,
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message:
        "Some of the submitted information is too long. Please shorten it and try again.",
    };
  }

  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.byteLength > maxBodyBytes - totalBytes) {
        try {
          await reader.cancel();
        } catch {
          // Cancellation is best effort; the size rejection remains authoritative.
        }
        return {
          ok: false,
          status: 413,
          code: "PAYLOAD_TOO_LARGE",
          message:
            "Some of the submitted information is too long. Please shorten it and try again.",
        };
      }
      chunks.push(value);
      totalBytes += value.byteLength;
    }
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_REQUEST",
      message: "We could not read your request. Please try again.",
    };
  } finally {
    reader?.releaseLock();
  }

  const bodyBytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const rawBody = new TextDecoder().decode(bodyBytes);

  try {
    return {
      ok: true,
      payload: JSON.parse(rawBody),
    };
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_JSON",
      message: "We could not read your request. Please try again.",
    };
  }
}
