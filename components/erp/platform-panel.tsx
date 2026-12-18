"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { fieldClass } from "@/lib/erp/styles";

export function SupportButton({ tenantId, active }: { tenantId: string; active: boolean }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  if (active) {
    return (
      <Button
        size="sm"
        variant="destructive"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await callRpc("end_support", { p_tenant: tenantId }, "/plateforme");
            if (!r.ok) { toast.error(r.message); return; }
            toast.success("Session d’assistance fermée.");
            router.refresh();
          })
        }
      >
        Terminer l’assistance
      </Button>
    );
  }

  if (!open) {
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Ouvrir une assistance (2 h)
      </Button>
    );
  }

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim().length < 4) { toast.error("Indiquez le motif de l’intervention."); return; }
        start(async () => {
          const r = await callRpc("start_support", { p_tenant: tenantId, p_reason: reason.trim(), p_hours: 2 }, "/plateforme");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Session d’assistance ouverte.");
          setOpen(false);
          router.push("/erp");
        });
      }}
    >
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Motif ticket support..."
        className={fieldClass + " w-56"}
        required
      />
      <Button size="sm" disabled={pending}>Confirmer</Button>
      <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>Annuler</Button>
    </form>
  );
}
