"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { xof } from "@/lib/erp/format";
import { fieldClass } from "@/lib/erp/styles";

export function CollectPaymentForm({
  students,
  initialStudent,
}: {
  students: { id: string; name: string; matricule: string; balance: number }[];
  initialStudent: string;
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(initialStudent);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [provider, setProvider] = useState("");
  const [ref, setRef] = useState("");
  const [payer, setPayer] = useState("");
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const selected = students.find((s) => s.id === studentId);

  return (
    <form
      className="max-w-2xl space-y-4 rounded-lg border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const num = Number(amount.replace(/\s/g, ""));
        if (!studentId || !num || num <= 0) { toast.error("Choisissez un élève et un montant valide."); return; }
        const key = `pay-${studentId}-${num}-${Date.now()}`;
        start(async () => {
          const r = await callRpc(
            "record_payment",
            {
              p_student: studentId,
              p_amount: num,
              p_method: method,
              p_key: key,
              p_provider: provider.trim() || null,
              p_ref: ref.trim() || null,
              p_payer: payer.trim() || null,
            },
            "/erp/finances",
          );
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Paiement encaissé et imputé.");
          setReceiptId(String(r.data ?? ""));
          setAmount("");
          setRef("");
          router.refresh();
        });
      }}
    >
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Élève *</label>
        <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required className={fieldClass}>
          <option value="">Choisir un élève…</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.matricule}){s.balance > 0 ? ` — dû : ${xof(s.balance)}` : " — à jour"}
            </option>
          ))}
        </select>
        {selected && (
          <p className="text-xs text-muted-foreground">
            Solde restant : <strong className="text-foreground">{xof(selected.balance)}</strong>
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Montant (FCFA) *</label>
          <input type="number" min={100} step={50} required value={amount} onChange={(e) => setAmount(e.target.value)} className={fieldClass} placeholder="Ex. 25000" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Moyen de paiement</label>
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={fieldClass}>
            <option value="cash">Espèces</option>
            <option value="mobile_money">Mobile Money</option>
            <option value="bank">Virement bancaire</option>
            <option value="cheque">Chèque</option>
            <option value="card">Carte</option>
          </select>
        </div>
        {method === "mobile_money" && (
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Opérateur</label>
            <input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="TMoney, Flooz, Wave…" className={fieldClass} />
          </div>
        )}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Référence transaction / bordereau</label>
          <input value={ref} onChange={(e) => setRef(e.target.value)} className={fieldClass} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-semibold text-muted-foreground">Nom du payeur</label>
          <input value={payer} onChange={(e) => setPayer(e.target.value)} placeholder="Parent ou représentant" className={fieldClass} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {receiptId ? (
          <Button type="button" variant="outline" size="sm" onClick={() => router.push(`/erp/finances/paiements/${receiptId}`)}>
            Voir le reçu enregistré
          </Button>
        ) : <span />}
        <Button type="submit" disabled={pending}>{pending ? "Encaissement…" : "Valider l’encaissement"}</Button>
      </div>
    </form>
  );
}

export function CashSessionControls({
  estId,
  openSessionId,
  expectedAmount,
}: {
  estId: string;
  openSessionId: string | null;
  expectedAmount: number;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState(openSessionId ? String(expectedAmount) : "0");
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();

  if (!openSessionId) {
    return (
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await callRpc("open_cash_session", { p_est: estId, p_amount: Number(amount) || 0 }, "/erp/finances/caisse");
            if (!r.ok) { toast.error(r.message); return; }
            toast.success("Caisse ouverte.");
            router.refresh();
          });
        }}
      >
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Fond de caisse (FCFA)</label>
          <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className={fieldClass + " w-44"} />
        </div>
        <Button type="submit" disabled={pending}>Ouvrir la caisse</Button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await callRpc(
            "close_cash_session",
            { p_session: openSessionId, p_counted: Number(amount) || 0, p_reason: reason.trim() || null },
            "/erp/finances/caisse",
          );
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Caisse clôturée.");
          router.refresh();
        });
      }}
    >
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Montant compté (FCFA)</label>
        <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className={fieldClass + " w-44"} />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Motif si écart</label>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Facultatif" className={fieldClass + " w-56"} />
      </div>
      <Button type="submit" variant="destructive" disabled={pending}>Clôturer la caisse</Button>
    </form>
  );
}

export function PayrollControls({ estId }: { estId: string }) {
  const router = useRouter();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await callRpc("prepare_payroll", { p_est: estId, p_period: `${month}-01` }, "/erp/paie");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Campagne de paie préparée.");
          router.refresh();
        });
      }}
    >
      <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={fieldClass + " w-44"} required />
      <Button size="sm" type="submit" disabled={pending}>Préparer la paie</Button>
    </form>
  );
}

export function AdvancePayrollButton({ runId, status }: { runId: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (status === "paid") return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await callRpc("advance_payroll", { p_run: runId }, "/erp/paie");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success(status === "draft" ? "Paie validée." : "Paie marquée payée et comptabilisée.");
          router.refresh();
        })
      }
    >
      {status === "draft" ? "Valider" : "Marquer payée"}
    </Button>
  );
}
