"use client";

import {
  AlignLeft, ArrowLeft, Ban, BookOpen, Check, CheckCircle2, Copy, Eye, FilePlus2, FileText, ImagePlus, ListOrdered, Loader2, Pencil, Plus, Printer, Receipt, Save, Search, Send,
  Trash2, UserRound, Wallet, XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DocumentSheet, DocTable, DocTotals, PaymentInfo } from "@/components/erp/documents/document-sheet";
import { FormActions, FormField, FormSection } from "@/components/erp/form-kit";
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
const LINE_GRID = "lg:grid-cols-[2rem_minmax(9rem,1.1fr)_minmax(12rem,2fr)_5.5rem_9rem_8rem_8.5rem_2.25rem]";

function LinesEditor({ lines, setLines, fees, currency = "F" }: { lines: LineValue[]; setLines: (l: LineValue[]) => void; fees: FeeOption[]; currency?: string }) {
  const update = (key: string, patch: Partial<LineValue>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const gross = lines.reduce((s, l) => s + (toInt(l.quantity) || 0) * (toInt(l.unit) || 0), 0);
  const discount = lines.reduce((s, l) => s + (toInt(l.discount) || 0), 0);
  const total = lines.reduce((s, l) => s + Math.max(0, lineNet(l)), 0);
  const num = "h-10 w-full rounded-md border border-input bg-background px-2.5 text-right text-sm tabular-nums shadow-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30";
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border">
        <div className={cn("hidden items-center gap-2 border-b bg-muted/60 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground lg:grid", LINE_GRID)}>
          <span>N°</span><span>Type de frais</span><span>Désignation</span><span className="text-right">Qté</span><span className="text-right">Prix unitaire</span><span className="text-right">Remise</span><span className="text-right">Montant net</span><span />
        </div>
        <ol className="divide-y">
          {lines.map((l, i) => {
            const net = lineNet(l);
            return (
              <li key={l.key} className={cn("grid grid-cols-2 items-center gap-2 px-3 py-3 sm:grid-cols-4 lg:py-2", LINE_GRID)}>
                <span className="col-span-2 flex items-center justify-between sm:col-span-4 lg:col-span-1">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">{i + 1}</span>
                  <span className="text-xs font-semibold text-muted-foreground lg:hidden">Ligne {i + 1}</span>
                </span>
                <select aria-label={`Type de frais, ligne ${i + 1}`} value={l.fee} className={cn(fieldClass, "col-span-2 sm:col-span-2 lg:col-span-1")}
                  onChange={(e) => { const f = fees.find((x) => x.id === e.target.value); update(l.key, { fee: e.target.value, label: l.label || f?.name || "" }); }}>
                  <option value="">Prestation libre</option>
                  {fees.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                <input aria-label={`Désignation, ligne ${i + 1}`} required maxLength={200} value={l.label} onChange={(e) => update(l.key, { label: e.target.value })} placeholder="Désignation de la prestation" className={cn(fieldClass, "col-span-2 sm:col-span-2 lg:col-span-1")} />
                <input aria-label={`Quantité, ligne ${i + 1}`} inputMode="numeric" value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} className={num} />
                <div className="relative"><input aria-label={`Prix unitaire, ligne ${i + 1}`} inputMode="numeric" required value={l.unit} onChange={(e) => update(l.key, { unit: e.target.value })} placeholder="0" className={cn(num, "pr-6")} /><span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[11px] text-muted-foreground">{currency}</span></div>
                <div className="relative"><input aria-label={`Remise, ligne ${i + 1}`} inputMode="numeric" value={l.discount} onChange={(e) => update(l.key, { discount: e.target.value })} placeholder="0" className={cn(num, "pr-6")} /><span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[11px] text-muted-foreground">{currency}</span></div>
                <span className={cn("text-right text-sm font-bold tabular-nums", net < 0 && "text-destructive")}>{xof(net)}</span>
                <button type="button" aria-label={`Supprimer la ligne ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))}
                  className="grid h-9 w-9 place-items-center justify-self-end rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted/30 px-3 py-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, emptyLine()])} disabled={lines.length >= 100}><Plus className="mr-1.5 h-4 w-4" />Ajouter une ligne</Button>
          <span className="text-xs text-muted-foreground">{lines.length} ligne{lines.length > 1 ? "s" : ""} · 100 au maximum</span>
        </div>
      </div>
      <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
        <div className="flex justify-between px-3"><dt className="text-muted-foreground">Montant brut</dt><dd className="tabular-nums">{xof(gross)}</dd></div>
        <div className="flex justify-between px-3"><dt className="text-muted-foreground">Remises</dt><dd className="tabular-nums">{discount ? `− ${xof(discount)}` : xof(0)}</dd></div>
        <div className="flex justify-between rounded-lg bg-primary px-3 py-2 font-bold text-primary-foreground"><dt>Total</dt><dd className="font-display text-base tabular-nums">{xof(total)}</dd></div>
      </dl>
    </div>
  );
}

function linesPayload(lines: LineValue[]) {
  const out = [];
  for (const [i, l] of lines.entries()) {
    const quantity = toInt(l.quantity || "1"), unit = toInt(l.unit), discount = toInt(l.discount || "0");
    if (!l.label.trim()) return { error: `Ligne ${i + 1} : indiquez la désignation.` };
    if (!Number.isInteger(quantity) || quantity < 1) return { error: `Ligne ${i + 1} : quantité invalide.` };
    if (!Number.isInteger(unit) || unit < 0) return { error: `Ligne ${i + 1} : prix unitaire invalide.` };
    if (!Number.isInteger(discount) || discount < 0 || discount > quantity * unit) return { error: `Ligne ${i + 1} : la remise dépasse le montant.` };
    out.push({ label: l.label.trim(), quantity, unit, discount, fee: l.fee || null });
  }
  return { lines: out };
}

function StudentSelect({ students, value, onChange, optional, id }: { students: StudentOption[]; value: string; onChange: (id: string) => void; optional?: boolean; id?: string }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? students.filter((s) => `${s.name} ${s.matricule ?? ""} ${s.className ?? ""}`.toLowerCase().includes(q)) : students;
    return list.slice(0, 300);
  }, [students, query]);
  const picked = students.find((s) => s.id === value);
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom, matricule ou classe" aria-label="Rechercher un étudiant" className={cn(fieldClass, "pl-9")} />
        </div>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Étudiant" required={!optional} className={fieldClass}>
          <option value="">{optional ? "Aucun étudiant (prospect, autre client)" : `Choisir parmi ${shown.length} étudiant${shown.length > 1 ? "s" : ""}…`}</option>
          {value && !shown.some((s) => s.id === value) && picked && <option value={picked.id}>{picked.name}</option>}
          {shown.map((s) => <option key={s.id} value={s.id}>{s.name}{s.matricule ? ` — ${s.matricule}` : ""}{s.className ? ` · ${s.className}` : ""}</option>)}
        </select>
      </div>
      {picked && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
          <span className="font-bold text-foreground">{picked.name}</span>
          {picked.matricule && <span className="font-mono text-muted-foreground">{picked.matricule}</span>}
          {picked.className && <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">{picked.className}</span>}
        </p>
      )}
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
  const [dirty, setDirty] = useState(false);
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
      setDirty(false);
      toast.success(initial ? "Devis mis à jour." : "Devis créé.");
      router.push(`/erp/finances/devis/${String(res.data)}`);
    });
  };

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
      <FormSection title="Destinataire" icon={<UserRound />} description="Rattachez un étudiant pour pouvoir facturer le devis ; laissez vide pour un prospect ou un organisme.">
        <FormField label="Étudiant concerné" span={12}><StudentSelect students={students} value={student} onChange={(v) => { setStudent(v); setDirty(true); }} optional /></FormField>
        <FormField label="Nom du destinataire" htmlFor="q-name" span={6} hint={picked ? `Vide : « ${picked.name} ».` : "Famille, entreprise ou organisme."}>
          <input id="q-name" value={client.name} maxLength={160} onChange={(e) => setClient({ ...client, name: e.target.value })} placeholder={picked?.name ?? "M. et Mme …"} className={fieldClass} />
        </FormField>
        <FormField label="Téléphone" htmlFor="q-phone" span={6}><input id="q-phone" type="tel" value={client.phone} maxLength={40} onChange={(e) => setClient({ ...client, phone: e.target.value })} placeholder="+228 90 00 00 00" className={fieldClass} /></FormField>
        <FormField label="E-mail" htmlFor="q-email" span={6}><input id="q-email" type="email" value={client.email} maxLength={160} onChange={(e) => setClient({ ...client, email: e.target.value })} placeholder="nom@exemple.tg" className={fieldClass} /></FormField>
        <FormField label="Adresse" htmlFor="q-address" span={6}><input id="q-address" value={client.address} maxLength={300} onChange={(e) => setClient({ ...client, address: e.target.value })} placeholder="Quartier, ville" className={fieldClass} /></FormField>
      </FormSection>
      <FormSection title="Proposition" icon={<FileText />} description={`Validité par défaut : ${validityDays} jours, modifiable dans Administration › Factures, devis et reçus.`}>
        <FormField label="Objet du devis" htmlFor="q-label" required span={6}><input id="q-label" required minLength={2} maxLength={200} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Scolarité 2027-2028, voyage d’étude…" className={fieldClass} /></FormField>
        <FormField label="Date du devis" htmlFor="q-issued" required span={3}><input id="q-issued" type="date" required value={issued} onChange={(e) => setIssued(e.target.value)} className={fieldClass} /></FormField>
        <FormField label="Valable jusqu’au" htmlFor="q-until" required span={3}><input id="q-until" type="date" required min={issued} value={until} onChange={(e) => setUntil(e.target.value)} className={fieldClass} /></FormField>
      </FormSection>
      <FormSection title="Lignes du devis" wide icon={<ListOrdered />} description="Choisissez un type de frais pour reprendre son compte de recette lors de la facturation.">
        <div className="sm:col-span-12"><LinesEditor lines={lines} setLines={(l) => { setLines(l); setDirty(true); }} fees={fees} /></div>
      </FormSection>
      <FormSection title="Conditions" icon={<AlignLeft />} description="Imprimées sous le tableau.">
        <FormField label="Notes et conditions particulières" htmlFor="q-notes" span={12} hint="1 000 caractères au maximum."><textarea id="q-notes" value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} rows={3} className={cn(fieldClass, "h-auto resize-y py-2")} /></FormField>
      </FormSection>
      <FormActions pending={pending} dirty={dirty} submitLabel={initial ? "Enregistrer le devis" : "Créer le devis"} onCancel={() => router.push(initial ? `/erp/finances/devis/${initial.id}` : "/erp/finances/devis")} />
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
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => (hasStudent ? setConvert(true) : toast.error("Rattachez d’abord le devis à un étudiant (Modifier)."))}>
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
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) { toast.error("Choisissez l’étudiant à facturer."); return; }
    const payload = linesPayload(lines);
    if ("error" in payload) { toast.error(payload.error); return; }
    start(async () => {
      const res = await callRpc("create_invoice_lines", { p_student: student, p_label: label, p_due: due, p_lines: payload.lines }, "/erp/finances");
      if (!res.ok) { toast.error(res.message ?? "Facture refusée."); return; }
      setDirty(false);
      toast.success("Facture émise et comptabilisée.");
      router.push(`/erp/finances/factures/${String(res.data)}`);
    });
  };
  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
      <FormSection title="Étudiant facturé" icon={<UserRound />} description="La facture apparaît dans l’espace famille et sur le relevé de compte de l’étudiant.">
        <FormField label="Étudiant" required span={12}><StudentSelect students={students} value={student} onChange={(v) => { setStudent(v); setDirty(true); }} /></FormField>
      </FormSection>
      <FormSection title="Facture" icon={<FileText />} description="Numéro attribué automatiquement à la validation (FAC-année-n°).">
        <FormField label="Objet de la facture" htmlFor="i-label" required span={8}><input id="i-label" required minLength={2} maxLength={200} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Frais annexes du 2e trimestre" className={fieldClass} /></FormField>
        <FormField label="Échéance" htmlFor="i-due" required span={4}><input id="i-due" type="date" required value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} /></FormField>
      </FormSection>
      <FormSection title="Lignes facturées" wide icon={<ListOrdered />} description="Passées au journal des ventes dès l’émission. Pour annuler, émettez un avoir : une facture ne se supprime jamais.">
        <div className="sm:col-span-12"><LinesEditor lines={lines} setLines={(l) => { setLines(l); setDirty(true); }} fees={fees} /></div>
      </FormSection>
      <FormActions pending={pending} dirty={dirty} submitLabel="Émettre la facture" icon={<Receipt className="mr-1.5 h-4 w-4" />} onCancel={() => router.push("/erp/finances/factures")} />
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
      <Button asChild size="sm" variant="outline"><Link href={`/erp/finances/releves?eleve=${student}`}><Eye className="mr-1.5 h-4 w-4" />Relevé de l’étudiant</Link></Button>
      {canCredit && balance > 0 && <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Ban className="mr-1.5 h-4 w-4" />Émettre un avoir</Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Annuler le solde par un avoir</DialogTitle><DialogDescription>L’avoir porte sur le reste à payer ({xof(balance)}). Il est numéroté et comptabilisé ; la facture d’origine n’est jamais supprimée.</DialogDescription></DialogHeader>
          <Field label="Motif (obligatoire)"><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={300} className={cn(fieldClass, "h-auto py-2")} placeholder="Erreur de tarif, départ de l’étudiant…" /></Field>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Fermer</Button><Button variant="destructive" disabled={pending || reason.trim().length < 5} onClick={credit}>Émettre l’avoir</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Écriture comptable manuelle ──────────────────────────────────────────
type EntryLine = { key: string; code: string; debit: string; credit: string; center: string };
const emptyEntry = (): EntryLine => ({ key: uid(), code: "", debit: "", credit: "", center: "" });
const ENTRY_GRID = "md:grid-cols-[2rem_7rem_minmax(10rem,1fr)_9rem_9rem_minmax(9rem,12rem)_2.25rem]";

export function ManualEntryForm({ estId, accounts, centers }: { estId: string; accounts: { code: string; name: string }[]; centers: { id: string; name: string }[] }) {
  const router = useRouter();
  const [journal, setJournal] = useState("OD");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [label, setLabel] = useState("");
  const [lines, setLines] = useState<EntryLine[]>([emptyEntry(), emptyEntry()]);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const debit = lines.reduce((s, l) => s + (toInt(l.debit) || 0), 0);
  const credit = lines.reduce((s, l) => s + (toInt(l.credit) || 0), 0);
  const balanced = debit > 0 && debit === credit;
  const update = (key: string, patch: Partial<EntryLine>) => { setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l))); setDirty(true); };
  const num = "h-10 w-full rounded-md border border-input bg-background px-2.5 text-right text-sm tabular-nums shadow-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30";
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanced) { toast.error("L’écriture doit être équilibrée : total débit = total crédit."); return; }
    const payload = lines.filter((l) => l.code && (toInt(l.debit) || toInt(l.credit))).map((l) => ({ code: l.code, debit: toInt(l.debit) || 0, credit: toInt(l.credit) || 0, center: l.center || null }));
    start(async () => {
      const res = await callRpc("post_manual_entry", { p_est: estId, p_journal: journal, p_date: date, p_label: label, p_lines: payload }, "/erp/finances");
      if (!res.ok) { toast.error(res.message ?? "Écriture refusée."); return; }
      setDirty(false);
      toast.success("Écriture enregistrée.");
      router.push(`/erp/finances/ecritures/${String(res.data)}`);
    });
  };
  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
      <FormSection title="En-tête de l’écriture" icon={<BookOpen />} description="Numéro attribué par journal et par année (OD-2027-000001).">
        <FormField label="Journal" htmlFor="e-journal" required span={4}>
          <select id="e-journal" value={journal} onChange={(e) => setJournal(e.target.value)} className={fieldClass}>{Object.entries(JOURNAL_LABELS).map(([k, v]) => <option key={k} value={k}>{k} — {v}</option>)}</select>
        </FormField>
        <FormField label="Date comptable" htmlFor="e-date" required span={4}><input id="e-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} /></FormField>
        <FormField label="Libellé" htmlFor="e-label" required span={12}><input id="e-label" required minLength={3} maxLength={200} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Régularisation, dotation, achat de fournitures…" className={fieldClass} /></FormField>
      </FormSection>
      <FormSection title="Imputations" wide icon={<ListOrdered />} description="Une ligne porte soit un débit, soit un crédit. Les comptes doivent exister dans le plan comptable.">
        <div className="space-y-3 sm:col-span-12">
          <datalist id="comptes">{accounts.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}</datalist>
          <div className="overflow-hidden rounded-xl border">
            <div className={cn("hidden items-center gap-2 border-b bg-muted/60 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:grid", ENTRY_GRID)}>
              <span>N°</span><span>Compte</span><span>Intitulé</span><span className="text-right">Débit</span><span className="text-right">Crédit</span><span>Centre de coût</span><span />
            </div>
            <ol className="divide-y">
              {lines.map((l, i) => {
                const known = accounts.find((a) => a.code === l.code);
                return (
                  <li key={l.key} className={cn("grid grid-cols-2 items-center gap-2 px-3 py-3 md:py-2", ENTRY_GRID)}>
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">{i + 1}</span>
                    <input list="comptes" aria-label={`Compte, ligne ${i + 1}`} value={l.code} onChange={(e) => update(l.key, { code: e.target.value.trim() })} placeholder="N° compte" className={cn(fieldClass, "font-mono", l.code && !known && "border-destructive/60")} />
                    <span className={cn("col-span-2 truncate text-sm md:col-span-1", known ? "text-foreground" : "text-muted-foreground")}>{known?.name ?? (l.code ? "Compte absent du plan" : "Saisissez un numéro de compte")}</span>
                    <input aria-label={`Débit, ligne ${i + 1}`} inputMode="numeric" value={l.debit} placeholder="0" onChange={(e) => update(l.key, { debit: e.target.value, credit: e.target.value ? "" : l.credit })} className={num} />
                    <input aria-label={`Crédit, ligne ${i + 1}`} inputMode="numeric" value={l.credit} placeholder="0" onChange={(e) => update(l.key, { credit: e.target.value, debit: e.target.value ? "" : l.debit })} className={num} />
                    <select aria-label={`Centre de coût, ligne ${i + 1}`} value={l.center} onChange={(e) => update(l.key, { center: e.target.value })} className={fieldClass}>
                      <option value="">Aucun</option>{centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button type="button" aria-label={`Supprimer la ligne ${i + 1}`} disabled={lines.length <= 2} onClick={() => { setLines(lines.filter((x) => x.key !== l.key)); setDirty(true); }}
                      className="grid h-9 w-9 place-items-center justify-self-end rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                  </li>
                );
              })}
            </ol>
            <div className={cn("hidden items-center gap-2 border-t bg-muted/40 px-3 py-2 text-sm font-bold md:grid", ENTRY_GRID)}>
              <span /><span /><span className="text-right text-xs uppercase tracking-wider text-muted-foreground">Totaux</span>
              <span className="text-right tabular-nums">{xof(debit)}</span><span className="text-right tabular-nums">{xof(credit)}</span><span /><span />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setLines([...lines, emptyEntry()]); setDirty(true); }}><Plus className="mr-1.5 h-4 w-4" />Ajouter une ligne</Button>
              <p className={cn("rounded-full px-3 py-1 text-xs font-bold tabular-nums", balanced ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300")}>
                {balanced ? "Écriture équilibrée" : debit === 0 && credit === 0 ? "Saisissez les montants" : `Écart à résorber : ${xof(Math.abs(debit - credit))}`}
              </p>
            </div>
          </div>
        </div>
      </FormSection>
      <FormActions pending={pending} dirty={dirty} disabled={!balanced} submitLabel="Passer l’écriture" onCancel={() => router.push("/erp/finances/ecritures")} />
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
