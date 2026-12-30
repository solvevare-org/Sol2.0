import type {
  GHLContactInput,
  GHLContactSyncService,
} from "@/lib/ghl/types";

export async function syncGHLLeadWithEmailFallback(
  ghl: GHLContactSyncService,
  input: GHLContactInput,
  emailFallback: () => Promise<void>,
): Promise<void> {
  try {
    const result = await ghl.sync(input);
    if (result.status === "failed") {
      console.error("GHL contact sync failed.");
    }
  } catch {
    console.error("GHL contact sync failed.");
  }
  await emailFallback();
}
