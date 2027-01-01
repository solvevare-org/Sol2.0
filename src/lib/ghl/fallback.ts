import type {
  GHLContactInput,
  GHLContactSyncResult,
  GHLContactSyncService,
} from "@/lib/ghl/types";

export type GHLLeadSyncStatus = GHLContactSyncResult["status"];

export async function syncGHLLeadWithEmailFallback(
  ghl: GHLContactSyncService,
  input: GHLContactInput,
  emailFallback: () => Promise<void>,
  onSyncResult?: (status: GHLLeadSyncStatus) => void,
): Promise<void> {
  let status: GHLLeadSyncStatus = "failed";
  try {
    const result = await ghl.sync(input);
    status = result.status;
    if (result.status === "failed") {
      console.error("GHL contact sync failed.");
    }
  } catch {
    console.error("GHL contact sync failed.");
  }
  onSyncResult?.(status);
  await emailFallback();
}
