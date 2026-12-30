import type {
  GHLContactSyncResult,
  GHLContactSyncService,
} from "@/lib/ghl/types";

export class DisabledGHLService
  implements GHLContactSyncService
{
  async sync(): Promise<GHLContactSyncResult> {
    return {
      status: "disabled",
      reason: "GHL_DISABLED",
    };
  }
}
