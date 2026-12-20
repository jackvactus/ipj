"use client";

import {
  ArrowLeft, Ban, Check, CheckCircle2, Copy, Eye, FilePlus2, ImagePlus, Loader2, Pencil, Plus, Printer, Receipt, Save, Send, Trash2, Wallet, XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DocumentSheet, DocTable, DocTotals, PaymentInfo } from "@/components/erp/documents/document-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { callRpc } from "@/lib/actions/erp";
import { saveDocumentSettings } from "@/lib/actions/finance-documents";
import { JOURNAL_LABELS, type Letterhead } from "@/lib/erp/documents";
import { xof } from "@/lib/erp/format";
import { fieldClass } from "@/lib/erp/styles";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type StudentOption = { id: string; name: string; matricule: string | null; className?: string | null };
export type FeeOption = { id: string; name: string; category: string };
export type LineValue = { key: string; label: string; quantity: string; unit: string; discount: string; fee: string };

const uid = () => Math.random().toString(36).slice(2, 10);
const toInt = (v: string) => { const n = Number(String(v).replace(/[\s\u202f]/g, "").replace(",", ".")); return Number.isFinite(n) ? Math.round(n) : NaN; };
const lineNet = (l: LineValue) => { const q = toInt(l.quantity) || 0, u = toInt(l.unit) || 0, d = toInt(l.discount) || 0; return q * u - d; };
export const emptyLine = (): LineValue => ({ key: uid(), label: "", quantity: "1", unit: "", discount: "", fee: "" });

function Field({ label, children, className, hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cn("block space-y-1", className)}>
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

// ─── Barre d'outils des documents ─────────────────────────────────────────
export function DocToolbar({ back, children }: { back: string; children?: React.ReactNode }) {
  return (
    <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
      <Button asChild variant="ghost" size="sm"><Link href={back}><ArrowLeft className="mr-1.5 h-4 w-4" />Retour</Link></Button>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Button type="button" variant="outline" size="sm" onClick={() => { void navigator.clipboard?.writeText(window.location.href).then(() => toast.success("Lien copié.")); }}>
          <Copy className="mr-1.5 h-4 w-4" />Copier le lien
        </Button>
        <Button type="button" size="sm" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Imprimer ou PDF</Button>
      </div>
    </div>
  );
}

// ─── Lignes de facture ou de devis ────────────────────────────────────────
function LinesEditor({ lines, setLines, fees }: { lines: LineValue[]; setLines: (l: LineValue[]) => void; fees: FeeOption[] }) {
  const update = (key: string, patch: Partial<LineValue>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const total = lines.reduce((s, l) => s + Math.max(0, lineNet(l)), 0);
  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-[1.2fr_2fr_5rem_8rem_7rem_7rem_2.5rem] gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground lg:grid">
        <span>Type de frais</span><span>Libellé</span><span>Qté</span><span>Prix unitaire</span><span>Remise</span><span className="text-right">Net</span><span />
      </div>
      {lines.map((l, i) => {
        const net = lineNet(l);
        return (
          <div key={l.key} className="grid gap-2 rounded-xl border bg-background p-3 lg:grid-cols-[1.2fr_2fr_5rem_8rem_7rem_7rem_2.5rem] lg:items-center lg:border-0 lg:bg-transparent lg:p-1">
            <select aria-label={`Type de frais, ligne ${i + 1}`} value={l.fee} className={fieldClass}
              onChange={(e) => { const f = fees.find((x) => x.id === e.target.value); update(l.key, { fee: e.target.value, label: l.label || f?.name || "" }); }}>
              <option value="">Prestation libre</option>
              {fees.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <input aria-label={`Libellé, ligne ${i + 1}`} required maxLength={200} value={l.label} onChange={(e) => update(l.key, { label: e.target.value })} placeholder="Désignation" className={fieldClass} />
            <input aria-label={`Quantité, ligne ${i + 1}`} inputMode="numeric" value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} className={fieldClass} />
            <input aria-label={`Prix unitaire, ligne ${i + 1}`} inputMode="numeric" required value={l.unit} onChange={(e) => update(l.key, { unit: e.target.value })} placeholder="0" className={fieldClass} />
            <input aria-label={`Remise, ligne ${i + 1}`} inputMode="numeric" value={l.discount} onChange={(e) => update(l.key, { discount: e.target.value })} placeholder="0" className={fieldClass} />
            <span className={cn("text-right text-sm font-bold tabular-nums", net < 0 && "text-destructive")}>{xof(net)}</span>
            <button type="button" aria-label={`Supprimer la ligne ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))}
              className="grid h-9 w-9 place-items-center justify-self-end rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, emptyLine()])} disabled={lines.length >= 100}><Plus className="mr-1.5 h-4 w-4" />Ajouter une ligne</Button>
        <p className="text-sm">Total : <strong className="font-display text-lg tabular-nums">{xof(total)}</strong></p>
      </div>
    </div>
  );
}

function linesPayload(lines: LineValue[]) {
  const out = [];
  for (const [i, l] of lines.entries()) {
    const quantity = toInt(l.quantity || "1"), unit = toInt(l.unit), discount = toInt(l.discount || "0");
    if (!l.label.trim()) return { error: `Ligne ${i + 1} : indiquez un libellé.` };
    if (!Number.isInteger(quantity) || quantity < 1) return { error: `Ligne ${i + 1} : quantité invalide.` };
    if (!Number.isInteger(unit) || unit < 0) return { error: `Ligne ${i + 1} : prix unitaire invalide.` };
    if (!Number.isInteger(discount) || discount < 0 || discount > quantity * unit) return { error: `Ligne ${i + 1} : la remise dépasse le montant.` };
    out.push({ label: l.label.trim(), quantity, unit, discount, fee: l.fee || null });
  }
  return { lines: out };
}

function StudentSelect({ students, value, onChange, optional }: { students: StudentOption[]; value: string; onChange: (id: string) => void; optional?: boolean }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? students.filter((s) => `${s.name} ${s.matricule ?? ""} ${s.className ?? ""}`.toLowerCase().includes(q)) : students;
    return list.slice(0, 300);
  }, [students, query]);
  return (
    <div className="grid gap-2 sm:grid-cols-[minmax(0,14rem)_1fr]">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher nom, matricule, classe" aria-label="Rechercher un élève" className={fieldClass} />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Élève" required={!optional} className={fieldClass}>
        <option value="">{optional ? "Aucun élève (prospect, autre client)" : "Choisir un élève…"}</option>
        {value && !shown.some((s) => s.id === value) && students.filter((s) => s.id === value).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        {shown.map((s) => <option key={s.id} value={s.id}>{s.name}{s.matricule ? ` — ${s.matricule}` : ""}{s.className ? ` · ${s.className}` : ""}</option>)}
      </select>
    </div>
  );
}

// ─── Devis ────────────────────────────────────────────────────────────────
export type QuoteInitial = {
  id: string; student: string | null; client_name: string; client_phone: string | null; client_email: string | null; client_address: string | null;
  label: string; issued_on: string; valid_until: string; notes: string | null; lines: LineValue[];
};

export function QuoteForm({ estId, students, fees, validityDays, initial }: { estId: string; students: StudentOption[]; fees: FeeOption[]; validityDays: number; initial?: QuoteInitial }) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const plus = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const [student, setStudent] = useState(initial?.student ?? "");
  const [client, setClient] = useState({ name: initial?.client_name ?? "", phone: initial?.client_phone ?? "", email: initial?.client_email ?? "", address: initial?.client_address ?? "" });
  const [label, setLabel] = useState(initial?.label ?? "");
  const [issued, setIssued] = useState(initial?.issued_on ?? today);
  const [until, setUntil] = useState(initial?.valid_until ?? plus(today, validityDays));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [lines, setLines] = useState<LineValue[]>(initial?.lines.length ? initial.lines : [emptyLine()]);
  const [pending, start] = useTransition();
  const picked = students.find((s) => s.id === student);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = linesPayload(lines);
    if ("error" in payload) { toast.error(payload.error); return; }
    start(async () => {
      const res = await callRpc("save_quote", {
        p_est: estId, p_id: initial?.id ?? null,
        p_data: { student: student || null, client_name: client.name || picked?.name || "", client_phone: client.phone, client_email: client.email, client_address: client.address, label, issued_on: issued, valid_until: until, notes },
        p_lines: payload.lines,
      }, "/erp/finances");
      if (!res.ok) { toast.error(res.message ?? "Enregistrement impossible."); return; }
      toast.success(initial ? "Devis mis à jour." : "Devis créé.");
      router.push(`/erp/finances/devis/${String(res.data)}`);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        <h2 className="font-bold">Destinataire</h2>
        <Field label="Élève concerné (facultatif pour un prospect)"><StudentSelect students={students} value={student} onChange={setStudent} optional /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nom du destinataire" hint={picked ? `Laissez vide pour « ${picked.name} ».` : "Famille, entreprise ou organisme."}>
            <input value={client.name} maxLength={160} onChange={(e) => setClient({ ...client, name: e.target.value })} placeholder={picked?.name ?? "M. et Mme …"} className={fieldClass} />
          </Field>
          <Field label="Téléphone"><input type="tel" value={client.phone} maxLength={40} onChange={(e) => setClient({ ...client, phone: e.target.value })} className={fieldClass} /></Field>
          <Field label="E-mail"><input type="email" value={client.email} maxLength={160} onChange={(e) => setClient({ ...client, email: e.target.value })} className={fieldClass} /></Field>
          <Field label="Adresse"><input value={client.address} maxLength={300} onChange={(e) => setClient({ ...client, address: e.target.value })} className={fieldClass} /></Field>
        </div>
      </section>
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <Field label="Objet du devis"><input required minLength={2} maxLength={200} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Scolarité 2027-2028, voyage d’étude…" className={fieldClass} /></Field>
          <Field label="Date du devis"><input type="date" required value={issued} onChange={(e) => setIssued(e.target.value)} className={fieldClass} /></Field>
          <Field label="Valable jusqu’au"><input type="date" required min={issued} value={until} onChange={(e) => setUntil(e.target.value)} className={fieldClass} /></Field>
        </div>
        <LinesEditor lines={lines} setLines={setLines} fees={fees} />
        <Field label="Notes et conditions particulières"><textarea value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} rows={3} className={cn(fieldClass, "h-auto py-2")} /></Field>
      </section>
      <div className="flex justify-end gap-2">
        <Button asChild variant="outline"><Link href={initial ? `/erp/finances/devis/${initial.id}` : "/erp/finances/devis"}>Annuler</Link></Button>
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}{initial ? "Enregistrer le devis" : "Créer le devis"}</Button>
      </div>
    </form>
  );
}

export function QuoteActions({ id, status, hasStudent, canEdit }: { id: string; status: string; hasStudent: boolean; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [convert, setConvert] = useState(false);
  const [due, setDue] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 15); return d.toISOString().slice(0, 10); });
  if (!canEdit) return null;
  const set = (s: string, msg: string) => start(async () => {
    const res = await callRpc("set_quote_status", { p_quote: id, p_status: s }, "/erp/finances");
    if (res.ok) { toast.success(msg); router.refresh(); } else toast.error(res.message ?? "Opération refusée.");
  });
  const doConvert = () => start(async () => {
    const res = await callRpc("convert_quote", { p_quote: id, p_due: due }, "/erp/finances");
    if (!res.ok) { toast.error(res.message ?? "Conversion impossible."); return; }
    toast.success("Facture émise à partir du devis.");
    router.push(`/erp/finances/factures/${String(res.data)}`);
  });
  if (status === "invoiced") return null;
  return (
    <>
      {(status === "draft" || status === "sent") && <Button asChild variant="outline" size="sm"><Link href={`/erp/finances/devis/${id}?modifier=1`}><Pencil className="mr-1.5 h-4 w-4" />Modifier</Link></Button>}
      {status === "draft" && <Button variant="outline" size="sm" disabled={pending} onClick={() => set("sent", "Devis marqué comme envoyé.")}><Send className="mr-1.5 h-4 w-4" />Marquer envoyé</Button>}
      {(status === "draft" || status === "sent") && <Button variant="outline" size="sm" disabled={pending} onClick={() => set("accepted", "Devis accepté.")}><CheckCircle2 className="mr-1.5 h-4 w-4" />Accepté</Button>}
      {(status === "draft" || status === "sent") && <Button variant="outline" size="sm" disabled={pending} onClick={() => set("refused", "Devis refusé.")}><XCircle className="mr-1.5 h-4 w-4" />Refusé</Button>}
      {status === "refused" && <Button variant="outline" size="sm" disabled={pending} onClick={() => set("draft", "Devis rouvert.")}>Rouvrir</Button>}
      {status !== "refused" && (
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => (hasStudent ? setConvert(true) : toast.error("Rattachez d’abord le devis à un élève (Modifier)."))}>
          <FilePlus2 className="mr-1.5 h-4 w-4" />Facturer
        </Button>
      )}
      <Dialog open={convert} onOpenChange={setConvert}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Transformer en facture</DialogTitle><DialogDescription>Les lignes du devis sont reprises à l’identique. Le devis passe au statut « Facturé ».</DialogDescription></DialogHeader>
          <Field label="Échéance de la facture"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} /></Field>
          <DialogFooter><Button variant="outline" onClick={() => setConvert(false)}>Annuler</Button><Button disabled={pending} onClick={doConvert}>{pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Check className="mr-1.5 h-4 w-4" />}Émettre la facture</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Facture détaillée ────────────────────────────────────────────────────
export function InvoiceForm({ students, fees, initialStudent }: { students: StudentOption[]; fees: FeeOption[]; initialStudent?: string }) {
  const router = useRouter();
  const [student, setStudent] = useState(initialStudent ?? "");
  const [label, setLabel] = useState("");
  const [due, setDue] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10); });
  const [lines, setLines] = useState<LineValue[]>([emptyLine()]);
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) { toast.error("Choisissez l’élève à facturer."); return; }
    const payload = linesPayload(lines);
    if ("error" in payload) { toast.error(payload.error); return; }
    start(async () => {
      const res = await callRpc("create_invoice_lines", { p_student: student, p_label: label, p_due: due, p_lines: payload.lines }, "/erp/finances");
      if (!res.ok) { toast.error(res.message ?? "Facture refusée."); return; }
      toast.success("Facture émise et comptabilisée.");
      router.push(`/erp/finances/factures/${String(res.data)}`);
    });
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        <Field label="Élève facturé"><StudentSelect students={students} value={student} onChange={setStudent} /></Field>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <Field label="Objet de la facture"><input required minLength={2} maxLength={200} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Frais annexes du 2e trimestre" className={fieldClass} /></Field>
          <Field label="Échéance"><input type="date" required value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} /></Field>
        </div>
        <LinesEditor lines={lines} setLines={setLines} fees={fees} />
        <p className="text-xs text-muted-foreground">La facture est numérotée et passée en comptabilité (journal des ventes) dès sa validation. Pour l’annuler, émettez un avoir.</p>
      </section>
      <div className="flex justify-end gap-2">
        <Button asChild variant="outline"><Link href="/erp/finances/factures">Annuler</Link></Button>
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Receipt className="mr-1.5 h-4 w-4" />}Émettre la facture</Button>
      </div>
    </form>
  );
}

export function InvoiceActions({ id, student, balance, kind, canCollect, canCredit }: { id: string; student: string; balance: number; kind: string; canCollect: boolean; canCredit: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  if (kind !== "invoice") return null;
  const credit = () => start(async () => {
    const res = await callRpc("credit_invoice", { p_invoice: id, p_reason: reason }, "/erp/finances");
    if (!res.ok) { toast.error(res.message ?? "Avoir refusé."); return; }
    toast.success("Avoir émis.");
    setOpen(false);
    router.push(`/erp/finances/factures/${String(res.data)}`);
  });
  return (
    <>
      {canCollect && balance > 0 && <Button asChild size="sm" variant="secondary"><Link href={`/erp/finances/encaisser?eleve=${student}`}><Wallet className="mr-1.5 h-4 w-4" />Encaisser</Link></Button>}
      <Button asChild size="sm" variant="outline"><Link href={`/erp/finances/releves?eleve=${student}`}><Eye className="mr-1.5 h-4 w-4" />Relevé de l’élève</Link></Button>
      {canCredit && balance > 0 && <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Ban className="mr-1.5 h-4 w-4" />Émettre un avoir</Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Annuler le solde par un avoir</DialogTitle><DialogDescription>L’avoir porte sur le reste à payer ({xof(balance)}). Il est numéroté et comptabilisé ; la facture d’origine n’est jamais supprimée.</DialogDescription></DialogHeader>
          <Field label="Motif (obligatoire)"><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={300} className={cn(fieldClass, "h-auto py-2")} placeholder="Erreur de tarif, départ de l’élève…" /></Field>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Fermer</Button><Button variant="destructive" disabled={pending || reason.trim().length < 5} onClick={credit}>Émettre l’avoir</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Écriture comptable manuelle ──────────────────────────────────────────
type EntryLine = { key: string; code: string; debit: string; credit: string; center: string };
const emptyEntry = (): EntryLine => ({ key: uid(), code: "", debit: "", credit: "", center: "" });

export function ManualEntryForm({ estId, accounts, centers }: { estId: string; accounts: { code: string; name: string }[]; centers: { id: string; name: string }[] }) {
  const router = useRouter();
  const [journal, setJournal] = useState("OD");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [label, setLabel] = useState("");
  const [lines, setLines] = useState<EntryLine[]>([emptyEntry(), emptyEntry()]);
  const [pending, start] = useTransition();
  const debit = lines.reduce((s, l) => s + (toInt(l.debit) || 0), 0);
  const credit = lines.reduce((s, l) => s + (toInt(l.credit) || 0), 0);
  const balanced = debit > 0 && debit === credit;
  const update = (key: string, patch: Partial<EntryLine>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanced) { toast.error("L’écriture doit être équilibrée : total débit = total crédit."); return; }
    const payload = lines.filter((l) => l.code && (toInt(l.debit) || toInt(l.credit))).map((l) => ({ code: l.code, debit: toInt(l.debit) || 0, credit: toInt(l.credit) || 0, center: l.center || null }));
    start(async () => {
      const res = await callRpc("post_manual_entry", { p_est: estId, p_journal: journal, p_date: date, p_label: label, p_lines: payload }, "/erp/finances");
      if (!res.ok) { toast.error(res.message ?? "Écriture refusée."); return; }
      toast.success("Écriture enregistrée.");
      router.push(`/erp/finances/ecritures/${String(res.data)}`);
    });
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr]">
          <Field label="Journal"><select value={journal} onChange={(e) => setJournal(e.target.value)} className={fieldClass}>{Object.entries(JOURNAL_LABELS).map(([k, v]) => <option key={k} value={k}>{k} — {v}</option>)}</select></Field>
          <Field label="Date"><input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} /></Field>
          <Field label="Libellé"><input required minLength={3} maxLength={200} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Régularisation, dotation, achat…" className={fieldClass} /></Field>
        </div>
        <datalist id="comptes">{accounts.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}</datalist>
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_2fr_8rem_8rem_1.4fr_2.5rem] gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:grid">
            <span>Compte</span><span>Intitulé</span><span>Débit</span><span>Crédit</span><span>Centre de coût</span><span />
          </div>
          {lines.map((l, i) => (
            <div key={l.key} className="grid gap-2 rounded-xl border p-3 md:grid-cols-[1fr_2fr_8rem_8rem_1.4fr_2.5rem] md:items-center md:border-0 md:p-1">
              <input list="comptes" aria-label={`Compte, ligne ${i + 1}`} value={l.code} onChange={(e) => update(l.key, { code: e.target.value.trim() })} placeholder="605" className={cn(fieldClass, "font-mono")} />
              <span className="truncate text-sm text-muted-foreground">{accounts.find((a) => a.code === l.code)?.name ?? (l.code ? "Compte inconnu du plan" : "—")}</span>
              <input aria-label={`Débit, ligne ${i + 1}`} inputMode="numeric" value={l.debit} onChange={(e) => update(l.key, { debit: e.target.value, credit: e.target.value ? "" : l.credit })} className={cn(fieldClass, "text-right")} />
              <input aria-label={`Crédit, ligne ${i + 1}`} inputMode="numeric" value={l.credit} onChange={(e) => update(l.key, { credit: e.target.value, debit: e.target.value ? "" : l.debit })} className={cn(fieldClass, "text-right")} />
              <select aria-label={`Centre de coût, ligne ${i + 1}`} value={l.center} onChange={(e) => update(l.key, { center: e.target.value })} className={fieldClass}>
                <option value="">Aucun</option>{centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button type="button" aria-label={`Supprimer la ligne ${i + 1}`} disabled={lines.length <= 2} onClick={() => setLines(lines.filter((x) => x.key !== l.key))}
                className="grid h-9 w-9 place-items-center justify-self-end rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, emptyEntry()])}><Plus className="mr-1.5 h-4 w-4" />Ajouter une ligne</Button>
          <p className={cn("rounded-full px-3 py-1 text-sm font-bold tabular-nums", balanced ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300")}>
            Débit {xof(debit)} · Crédit {xof(credit)} {balanced ? "· équilibrée" : `· écart ${xof(Math.abs(debit - credit))}`}
          </p>
        </div>
      </section>
      <div className="flex justify-end gap-2">
        <Button asChild variant="outline"><Link href="/erp/finances/ecritures">Annuler</Link></Button>
        <Button type="submit" disabled={pending || !balanced}>{pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}Passer l’écriture</Button>
      </div>
    </form>
  );
}

// ─── Modèle des documents (logo, mentions, banque) ────────────────────────
export type DocumentSettingsValues = {
  logo_path: string | null; legal_id: string; registration_id: string; bank_details: string; mobile_money: string;
  payment_terms: string; document_footer: string; quote_validity_days: number; document_style: "classique" | "moderne" | "sobre";
};

const STYLES = [
  { id: "classique", label: "Classique", hint: "Bandeau de couleur, titre coloré" },
  { id: "moderne", label: "Moderne", hint: "En-tête plein à la couleur de l’école" },
  { id: "sobre", label: "Sobre", hint: "Noir et blanc, économe en encre" },
] as const;

export function DocumentSettingsForm({ estId, head, initial, ready, logoBase }: { estId: string; head: Letterhead; initial: DocumentSettingsValues; ready: boolean; logoBase: string | null }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sample, setSample] = useState(false);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof DocumentSettingsValues>(k: K, v: DocumentSettingsValues[K]) => setValues((x) => ({ ...x, [k]: v }));
  const logo = preview ?? (values.logo_path && logoBase ? `${logoBase}/${values.logo_path}` : null);
  const sampleHead: Letterhead = {
    ...head, logoUrl: logo, legalId: values.legal_id || null, registrationId: values.registration_id || null, bankDetails: values.bank_details || null,
    mobileMoney: values.mobile_money || null, paymentTerms: values.payment_terms || null, footer: values.document_footer || null, style: values.document_style,
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) { toast.error("Logo au format PNG, JPEG ou WebP."); return; }
    if (f.size > 2 * 1024 * 1024) { toast.error("Logo de 2 Mo au maximum."); return; }
    setUploading(true);
    const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
    const path = `${estId}/logo-${Date.now()}.${ext}`;
    const { error } = await createClient().storage.from("establishment-branding").upload(path, f, { contentType: f.type, upsert: false });
    setUploading(false);
    if (error) { toast.error(/bucket|not found/i.test(error.message) ? "Stockage absent : lancez npm run db:migrate (migration 025)." : "Dépôt refusé : seule la direction peut changer le logo."); return; }
    setPreview(URL.createObjectURL(f));
    set("logo_path", path);
    toast.success("Logo déposé : enregistrez pour l’appliquer.");
  };

  const save = () => start(async () => {
    const res = await saveDocumentSettings(values);
    if (res.ok) { toast.success(res.message); router.refresh(); } else toast.error(res.message);
  });

  return (
    <div className="space-y-5">
      {!ready && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">La base n’est pas à jour : lancez <code className="font-mono">npm run db:migrate</code> (migration 025) pour enregistrer le logo et les mentions.</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="font-bold">Logo de l’établissement</h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="grid h-24 w-40 place-items-center overflow-hidden rounded-xl border bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {logo ? <img src={logo} alt="Logo actuel" className="max-h-full max-w-full object-contain" /> : <span className="text-center text-xs text-slate-500">Initiales de l’école sur fond {head.brandColor}</span>}
            </div>
            <div className="flex flex-col gap-2">
              <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
              <Button type="button" variant="outline" size="sm" disabled={uploading || !ready} onClick={() => file.current?.click()}>{uploading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-1.5 h-4 w-4" />}Choisir un logo</Button>
              {values.logo_path && <Button type="button" variant="ghost" size="sm" onClick={() => { set("logo_path", null); setPreview(null); }}><Trash2 className="mr-1.5 h-4 w-4" />Retirer le logo</Button>}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">PNG ou JPEG sur fond transparent ou blanc, 2 Mo au maximum. Il apparaît sur les factures, devis, reçus, relevés et pièces comptables. La couleur des documents suit celle de l’établissement ({head.brandColor}).</p>
          <fieldset>
            <legend className="text-xs font-semibold text-muted-foreground">Style des documents</legend>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
              {STYLES.map((s) => (
                <button key={s.id} type="button" aria-pressed={values.document_style === s.id} onClick={() => set("document_style", s.id)}
                  className={cn("rounded-xl border p-3 text-left transition-colors hover:border-primary/50", values.document_style === s.id && "border-primary bg-primary/5 ring-2 ring-primary/20")}>
                  <span className="flex items-center justify-between text-sm font-bold">{s.label}{values.document_style === s.id && <Check className="h-4 w-4 text-primary" />}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">{s.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </section>
        <section className="space-y-3 rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="font-bold">Mentions légales</h2>
          <Field label="Numéro d’identification fiscale (NIF)"><input value={values.legal_id} maxLength={80} onChange={(e) => set("legal_id", e.target.value)} placeholder="1000123456" className={fieldClass} /></Field>
          <Field label="Agrément, RCCM ou autorisation d’ouverture"><input value={values.registration_id} maxLength={120} onChange={(e) => set("registration_id", e.target.value)} placeholder="Arrêté n° 0123/MEPSTA du …" className={fieldClass} /></Field>
          <Field label="Pied de page des documents" hint="Laissez vide pour le nom de l’école et ses numéros."><textarea value={values.document_footer} maxLength={400} rows={2} onChange={(e) => set("document_footer", e.target.value)} className={cn(fieldClass, "h-auto py-2")} /></Field>
          <Field label="Validité d’un devis (jours)"><input type="number" min={1} max={365} value={values.quote_validity_days} onChange={(e) => set("quote_validity_days", Number(e.target.value))} className={fieldClass} /></Field>
        </section>
        <section className="space-y-3 rounded-2xl border bg-card p-5 shadow-soft lg:col-span-2">
          <h2 className="font-bold">Règlement</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Coordonnées bancaires (RIB)"><textarea value={values.bank_details} maxLength={400} rows={4} onChange={(e) => set("bank_details", e.target.value)} placeholder={"Banque : …\nIBAN / RIB : …\nCode SWIFT : …"} className={cn(fieldClass, "h-auto py-2 font-mono")} /></Field>
            <Field label="Mobile Money"><textarea value={values.mobile_money} maxLength={300} rows={4} onChange={(e) => set("mobile_money", e.target.value)} placeholder={"T-Money : 90 00 00 00\nFlooz : 99 00 00 00"} className={cn(fieldClass, "h-auto py-2")} /></Field>
            <Field label="Conditions de paiement"><textarea value={values.payment_terms} maxLength={600} rows={4} onChange={(e) => set("payment_terms", e.target.value)} placeholder="Paiement à l’échéance. Tout trimestre commencé est dû." className={cn(fieldClass, "h-auto py-2")} /></Field>
          </div>
        </section>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setSample(true)}><Eye className="mr-1.5 h-4 w-4" />Voir un exemple de facture</Button>
        <Button type="button" disabled={pending || !ready} onClick={save}>{pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}Enregistrer le modèle</Button>
      </div>
      <Dialog open={sample} onOpenChange={setSample}>
        <DialogContent className="max-h-[92dvh] max-w-4xl overflow-y-auto bg-muted/40 p-3 sm:p-5">
          <DialogHeader className="sr-only"><DialogTitle>Exemple de facture</DialogTitle><DialogDescription>Rendu avec le logo et les mentions saisis, avant enregistrement.</DialogDescription></DialogHeader>
          <DocumentSheet head={sampleHead} title="Facture" number="FAC-2027-000123"
            meta={[{ label: "Date", value: new Date().toLocaleDateString("fr-FR") }, { label: "Échéance", value: "30 jours" }, { label: "Matricule", value: "2027-GN-0042" }]}
            recipient={{ label: "Facturé à", name: "AGBEKO Selom", lines: ["Classe de 4e A", "Responsable : M. AGBEKO Kodjo", "+228 90 00 00 00"] }}>
            <DocTable columns={[{ label: "Désignation" }, { label: "Qté", align: "center" }, { label: "Prix unitaire", align: "right" }, { label: "Remise", align: "right" }, { label: "Montant", align: "right" }]}
              rows={[["Frais de scolarité — 1er trimestre", "1", xof(150000), xof(10000), xof(140000)], ["Tenue scolaire", "2", xof(7500), "—", xof(15000)], ["Assurance scolaire", "1", xof(2500), "—", xof(2500)]]} />
            <DocTotals currency={head.currency} words={157500} rows={[{ label: "Sous-total", value: xof(167500) }, { label: "Remises", value: `− ${xof(10000)}` }, { label: "Total à payer", value: xof(157500), strong: true }]} />
            <PaymentInfo head={sampleHead} />
          </DocumentSheet>
        </DialogContent>
      </Dialog>
    </div>
  );
}
