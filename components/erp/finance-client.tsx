"use client";

import { Banknote, CheckCircle2, CreditCard, FileCheck2, Landmark, Printer, Search, Smartphone, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AffixInput, FormActions, FormField, FormSection } from "@/components/erp/form-kit";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { xof } from "@/lib/erp/format";
import { fieldClass } from "@/lib/erp/styles";
import { cn } from "@/lib/utils";

const METHODS = [
  { id: "cash", label: "Espèces", icon: Banknote }, { id: "mobile_money", label: "Mobile Money", icon: Smartphone },
  { id: "bank", label: "Virement", icon: Landmark }, { id: "cheque", label: "Chèque", icon: FileCheck2 }, { id: "card", label: "Carte", icon: CreditCard },
] as const;
const PROVIDERS = [["yas", "Yas (T-Money)"], ["moov", "Moov Money (Flooz)"], ["orange", "Orange Money"], ["wave", "Wave"], ["mtn", "MTN MoMo"], ["autre", "Autre opérateur"]] as const;

export function CollectPaymentForm({
  students,
  initialStudent,
}: {
  students: { id: string; name: string; matricule: string; balance: number }[];
  initialStudent: string;
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(initialStudent);
  const [query, setQuery] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [provider, setProvider] = useState("yas");
  const [ref, setRef] = useState("");
  const [payer, setPayer] = useState("");
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const selected = students.find((s) => s.id === studentId);
  const q = query.trim().toLowerCase();
  const shown = (q ? students.filter((s) => `${s.name} ${s.matricule}`.toLowerCase().includes(q)) : students).slice(0, 300);
  const num = Number(amount.replace(/[\s\u202f\u00a0]/g, ""));
  const needsRef = method !== "cash";
  const overpay = selected && num > selected.balance && selected.balance > 0;

  return (
    <form
      className="max-w-4xl rounded-2xl border bg-card p-5 shadow-soft sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!studentId) { toast.error("Choisissez l’étudiant."); return; }
        if (!Number.isInteger(num) || num <= 0) { toast.error("Saisissez un montant entier supérieur à zéro."); return; }
        if (needsRef && ref.trim().length < 3) { toast.error("La référence de l’opération est obligatoire hors espèces."); return; }
        const key = `pay-${studentId}-${num}-${Date.now()}`;
        start(async () => {
          const r = await callRpc("record_payment", {
            p_student: studentId, p_amount: num, p_method: method, p_key: key,
            p_provider: method === "mobile_money" ? provider : null, p_ref: ref.trim() || null, p_payer: payer.trim() || null,
          }, "/erp/finances");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Paiement encaissé et imputé. Le reçu est prêt.");
          setReceiptId(String(r.data ?? ""));
          setAmount("");
          setRef("");
          router.refresh();
        });
      }}
    >
      <FormSection title="Étudiant" icon={<UserRound />} description="Le solde affiché comprend toutes les factures non soldées de l’étudiant.">
        <FormField label="Rechercher" htmlFor="c-q" span={4}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input id="c-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom ou matricule" className={cn(fieldClass, "pl-9")} />
          </div>
        </FormField>
        <FormField label="Étudiant" htmlFor="c-student" required span={8}>
          <select id="c-student" value={studentId} onChange={(e) => setStudentId(e.target.value)} required className={fieldClass}>
            <option value="">Choisir un étudiant…</option>
            {selected && !shown.some((s) => s.id === selected.id) && <option value={selected.id}>{selected.name}</option>}
            {shown.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.matricule}){s.balance > 0 ? ` — dû : ${xof(s.balance)}` : " — à jour"}</option>)}
          </select>
        </FormField>
        {selected && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-3 sm:col-span-12">
            <div><p className="text-sm font-bold">{selected.name}</p><p className="font-mono text-xs text-muted-foreground">{selected.matricule}</p></div>
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Reste à payer</p>
              <p className={cn("font-display text-xl font-extrabold tabular-nums", selected.balance > 0 ? "text-warning" : "text-success")}>{xof(selected.balance)}</p>
            </div>
            <Link href={`/erp/finances/releves?eleve=${selected.id}`} className="text-xs font-semibold text-primary underline-offset-4 hover:underline">Voir le relevé</Link>
          </div>
        )}
      </FormSection>

      <FormSection title="Règlement" icon={<Wallet />} description="Hors espèces, la référence de l’opération (n° de transaction, de chèque ou de virement) est exigée.">
        <FormField label="Moyen de paiement" required span={12}>
          <div role="radiogroup" aria-label="Moyen de paiement" className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {METHODS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)}
                className={cn("flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border bg-background px-3 text-sm font-semibold transition-colors hover:border-primary/40",
                  method === id && "border-primary bg-primary/5 text-primary ring-2 ring-primary/20")}>
                <Icon className="h-4 w-4" aria-hidden />{label}
              </button>
            ))}
          </div>
        </FormField>
        <FormField label="Montant reçu" htmlFor="c-amount" required span={6}
          hint={overpay ? `Le surplus de ${xof(num - (selected?.balance ?? 0))} restera en avance sur le compte de l’étudiant.` : undefined}>
          <AffixInput id="c-amount" inputMode="numeric" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="25 000" suffix="F CFA" className="text-base font-bold" />
        </FormField>
        <div className="flex items-end gap-2 sm:col-span-6">
          {selected && selected.balance > 0 && <Button type="button" variant="outline" size="sm" className="h-10" onClick={() => setAmount(String(selected.balance))}>Solder ({xof(selected.balance)})</Button>}
          {selected && selected.balance > 1 && <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => setAmount(String(Math.ceil(selected.balance / 2)))}>Moitié</Button>}
        </div>
        {method === "mobile_money" && (
          <FormField label="Opérateur" htmlFor="c-provider" required span={6}>
            <select id="c-provider" value={provider} onChange={(e) => setProvider(e.target.value)} className={fieldClass}>
              {PROVIDERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </FormField>
        )}
        <FormField label={method === "cheque" ? "Numéro du chèque" : method === "bank" ? "Référence du virement" : "Référence de l’opération"} htmlFor="c-ref" required={needsRef} span={6}>
          <input id="c-ref" value={ref} onChange={(e) => setRef(e.target.value)} required={needsRef} minLength={needsRef ? 3 : undefined} maxLength={120} placeholder={method === "cash" ? "Facultatif" : "Ex. MP241220.1532.A12345"} className={cn(fieldClass, "font-mono")} />
        </FormField>
        <FormField label="Nom du payeur" htmlFor="c-payer" span={6} hint="Imprimé sur le reçu ; par défaut, le responsable payeur.">
          <input id="c-payer" value={payer} onChange={(e) => setPayer(e.target.value)} maxLength={120} placeholder="Parent ou représentant" className={fieldClass} />
        </FormField>
      </FormSection>

      <FormActions pending={pending} submitLabel="Valider l’encaissement" icon={<CheckCircle2 className="mr-1.5 h-4 w-4" />}
        extra={receiptId ? <Button type="button" variant="outline" onClick={() => router.push(`/erp/finances/paiements/${receiptId}`)}><Printer className="mr-1.5 h-4 w-4" />Imprimer le reçu</Button> : undefined} />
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
