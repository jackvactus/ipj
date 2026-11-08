"use client";

import { Loader2, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { retryCampaign, sendCampaignBatch } from "@/lib/actions/emails";

/** Renvoie les emails en échec d'un message groupé, par petits lots. */
export function CampaignRetry({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    setBusy(true);
    const queued = await retryCampaign(id);
    if (queued.error) {
      toast.error(queued.error);
      setBusy(false);
      return;
    }
    let sent = 0;
    let failed = 0;
    for (;;) {
      const batch = await sendCampaignBatch(id);
      if (batch.error) {
        toast.error(batch.error);
        break;
      }
      sent += batch.sent ?? 0;
      failed += batch.failed ?? 0;
      if (batch.remaining === 0) {
        toast.success(`${sent} envoyé${sent > 1 ? "s" : ""}, ${failed} toujours en échec.`);
        break;
      }
    }
    setBusy(false);
    router.refresh();
  };

  return (
    <Button variant="outline" size="sm" disabled={busy} onClick={retry}>
      {busy ? <Loader2 aria-hidden className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCcw aria-hidden className="mr-1.5 h-4 w-4" />} Renvoyer les échecs
    </Button>
  );
}
