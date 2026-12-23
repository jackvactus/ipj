import { FilePlus2, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentSheet, DocTable, DocTotals, PaymentInfo } from "@/components/erp/documents/document-sheet";
import {
  DocToolbar, DocumentSettingsForm, InvoiceActions, InvoiceForm, ManualEntryForm, QuoteActions, QuoteForm, emptyLine,
  type FeeOption, type LineValue, type StudentOption,
} from "@/components/erp/documents/finance-forms";
import { ResourceCreate, ResourceDetail } from "@/components/erp/resource-views";
import { Empty, ErpHeader, Status } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { requireErp } from "@/lib/erp/context";
import { JOURNAL_LABELS, METHOD_LABELS, PROVIDER_LABELS, loadLetterhead } from "@/lib/erp/documents";
import { day, dayTime, xof } from "@/lib/erp/format";
import { valueLabel } from "@/lib/erp/labels";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Params = Record<string, string | string[] | undefined>;
const FIN_READ = ["finance.invoice", "finance.collect", "finance.accounting", "analytics.view"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const n = (v: unknown) => Number(v ?? 0);

const MIGRATION_HINT = (
  <Empty title="Documents financiers non installés">
    Lancez <code className="font-mono">npm run db:migrate</code> (migration 025 : devis, factures détaillées, écritures manuelles et modèle des documents).
  </Empty>
);

/** Étudiant tel qu'il figure sur un document : classe en cours et responsable payeur. */
async function studentCard(supabase: Supabase, id: string) {
  const [{ data: s }, { data: enr }, { data: links }] = await Promise.all([
    supabase.from("student_records").select("id, full_name, matricule").eq("id", id).maybeSingle(),
    supabase.from("enrollments").select("status, classes(name)").eq("student_record_id", id).in("status", ["enrolled", "pre_enrolled", "suspended"]).limit(1),
    supabase.from("guardian_links").select("guardian_person_id, is_payer, is_primary").eq("student_record_id", id).is("archived_at", null),
  ]);
  const sorted = (links ?? []).sort((a, b) => Number(b.is_payer) - Number(a.is_payer) || Number(b.is_primary) - Number(a.is_primary));
  type Payer = { full_name: string; phone: string | null };
  const payer: Payer | null = sorted[0]
    ? ((await supabase.from("persons").select("full_name, phone").eq("id", sorted[0].guardian_person_id).maybeSingle()).data as Payer | null)
    : null;
  const cls = (enr?.[0] as unknown as { classes: { name: string } | null } | undefined)?.classes?.name ?? null;
  return { id, name: s?.full_name ?? "Étudiant", matricule: s?.matricule ?? null, className: cls, payer };
}

async function studentOptions(supabase: Supabase, estId: string): Promise<StudentOption[]> {
  const [{ data: students }, { data: enr }] = await Promise.all([
    supabase.from("student_records").select("id, full_name, matricule").eq("establishment_id", estId).is("archived_at", null).eq("status", "active").order("full_name").limit(5000),
    supabase.from("enrollments").select("student_record_id, classes(name)").eq("establishment_id", estId).eq("status", "enrolled").limit(5000),
  ]);
  const classes = new Map((enr ?? []).map((e) => [e.student_record_id as string, (e as unknown as { classes: { name: string } | null }).classes?.name ?? null]));
  return (students ?? []).map((s) => ({ id: s.id, name: s.full_name, matricule: s.matricule, className: classes.get(s.id) ?? null }));
}

async function feeOptions(supabase: Supabase, estId: string): Promise<FeeOption[]> {
  const { data } = await supabase.from("fee_types").select("id, name, category").eq("establishment_id", estId).is("archived_at", null).order("name");
  return (data ?? []) as FeeOption[];
}

const recipientLines = (c: Awaited<ReturnType<typeof studentCard>>) => [
  c.matricule && `Matricule ${c.matricule}`, c.className && `Classe : ${c.className}`, c.payer && `Responsable : ${c.payer.full_name}`, c.payer?.phone,
];

// ─── Facture et avoir ─────────────────────────────────────────────────────
export async function InvoiceDocumentScreen({ id, searchParams }: { id: string; searchParams?: Params }) {
  if (id === "nouvelle" || id === "nouveau") return <NewInvoiceScreen searchParams={searchParams} />;
  if (!UUID.test(id)) notFound();
  const { est, can } = await requireErp(...FIN_READ);
  const supabase = await createClient();
  const { data: inv } = await supabase.from("invoices").select("*").eq("id", id).eq("establishment_id", est.id).maybeSingle();
  if (!inv) notFound();
  const [head, card, { data: lines }, { data: allocs }, { data: origin }] = await Promise.all([
    loadLetterhead(supabase, est.id),
    studentCard(supabase, inv.student_record_id),
    supabase.from("invoice_lines").select("label, quantity, unit_amount, exemption_amount, discount_amount, scholarship_amount, net_amount").eq("invoice_id", id).order("created_at"),
    supabase.from("payment_allocations").select("amount, payments(id, number, method, confirmed_at)").eq("invoice_id", id),
    inv.credited_invoice_id ? supabase.from("invoices").select("id, number").eq("id", inv.credited_invoice_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const credit = inv.kind === "credit_note";
  const gross = (lines ?? []).reduce((s, l) => s + n(l.quantity) * n(l.unit_amount), 0);
  const reductions = (lines ?? []).reduce((s, l) => s + n(l.exemption_amount) + n(l.discount_amount) + n(l.scholarship_amount), 0);
  const payments = (allocs ?? []).map((a) => ({ amount: n(a.amount), p: (a as unknown as { payments: { id: string; number: string | null; method: string; confirmed_at: string | null } | null }).payments }));
  const stamp = credit ? { label: "Avoir", tone: "info" as const }
    : inv.status === "paid" ? { label: "Payée", tone: "good" as const }
    : inv.status === "cancelled" ? { label: "Annulée", tone: "bad" as const }
    : inv.status === "partial" ? { label: "Acompte reçu", tone: "warn" as const }
    : inv.due_on < new Date().toISOString().slice(0, 10) && n(inv.balance) > 0 ? { label: "Échue", tone: "bad" as const } : null;

  return (
    <>
      <DocToolbar back="/erp/finances/factures">
        <Status value={inv.status} />
        <InvoiceActions id={inv.id} student={inv.student_record_id} balance={n(inv.balance)} kind={inv.kind} canCollect={can("finance.collect")} canCredit={can("finance.invoice")} />
      </DocToolbar>
      <DocumentSheet head={head} title={credit ? "Avoir" : "Facture"} number={inv.number} stamp={stamp}
        meta={[
          { label: "Date d’émission", value: day(inv.issued_on) },
          ...(credit ? [] : [{ label: "Échéance", value: day(inv.due_on) }]),
          { label: "Objet", value: inv.label },
          ...(origin ? [{ label: "Facture d’origine", value: <Link className="no-print-link underline" href={`/erp/finances/factures/${origin.id}`}>{origin.number}</Link> }] : []),
        ]}
        recipient={{ label: credit ? "Avoir au profit de" : "Facturé à", name: card.name, lines: recipientLines(card) }}
        notes={credit ? "Cet avoir annule le solde restant de la facture d’origine. Il ne donne pas lieu à remboursement sauf demande écrite." : undefined}
      >
        {credit ? (
          <DocTable columns={[{ label: "Désignation" }, { label: "Montant", align: "right" }]} rows={[[inv.label, xof(inv.total)]]} />
        ) : (
          <DocTable
            columns={[{ label: "Désignation" }, { label: "Qté", align: "center" }, { label: "Prix unitaire", align: "right" }, { label: "Réductions", align: "right" }, { label: "Montant", align: "right" }]}
            rows={(lines ?? []).map((l) => {
              const red = n(l.exemption_amount) + n(l.discount_amount) + n(l.scholarship_amount);
              const parts = [n(l.exemption_amount) && "exonération", n(l.discount_amount) && "remise", n(l.scholarship_amount) && "bourse"].filter(Boolean).join(", ");
              return [l.label, String(l.quantity), xof(l.unit_amount), red ? <span key="r" title={parts}>− {xof(red)}</span> : "—", xof(l.net_amount)];
            })}
          />
        )}
        <DocTotals currency={head.currency} words={n(inv.total)}
          rows={credit ? [{ label: "Montant de l’avoir", value: xof(inv.total), strong: true }] : [
            ...(reductions ? [{ label: "Montant brut", value: xof(gross) }, { label: "Réductions", value: `− ${xof(reductions)}` }] : []),
            { label: "Total facturé", value: xof(inv.total) },
            ...(n(inv.paid) ? [{ label: "Déjà réglé", value: `− ${xof(inv.paid)}` }] : []),
            ...(n(inv.credited) ? [{ label: "Avoirs", value: `− ${xof(inv.credited)}` }] : []),
            { label: n(inv.balance) > 0 ? "Reste à payer" : "Solde", value: xof(inv.balance), strong: true },
          ]} />
        {!credit && payments.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Règlements imputés</p>
            <DocTable columns={[{ label: "Reçu" }, { label: "Date" }, { label: "Moyen" }, { label: "Montant", align: "right" }]}
              rows={payments.map(({ amount, p }) => [p?.number ?? "—", dayTime(p?.confirmed_at), METHOD_LABELS[p?.method ?? ""] ?? p?.method ?? "—", xof(amount)])} />
          </div>
        )}
        <PaymentInfo head={head} show={!credit && n(inv.balance) > 0} />
      </DocumentSheet>
    </>
  );
}

export async function NewInvoiceScreen({ searchParams }: { searchParams?: Params } = {}) {
  const { est } = await requireErp("finance.invoice");
  const supabase = await createClient();
  const [students, fees] = await Promise.all([studentOptions(supabase, est.id), feeOptions(supabase, est.id)]);
  const initial = typeof searchParams?.eleve === "string" ? searchParams.eleve : undefined;
  return (
    <>
      <ErpHeader eyebrow="Finances · Facturation" title="Nouvelle facture" description="Plusieurs lignes, remises par ligne, numérotation et écriture comptable automatiques. Pour facturer toute une classe, utilisez les échéanciers." />
      <InvoiceForm students={students} fees={fees} initialStudent={initial} />
    </>
  );
}

// ─── Reçu de paiement ─────────────────────────────────────────────────────
export async function ReceiptScreen({ id }: { id: string }) {
  if (!UUID.test(id)) notFound();
  const { est } = await requireErp(...FIN_READ);
  const supabase = await createClient();
  const { data: pay } = await supabase.from("payments").select("*").eq("id", id).eq("establishment_id", est.id).maybeSingle();
  if (!pay) notFound();
  const [head, card, { data: allocs }, { data: refunds }, cashier] = await Promise.all([
    loadLetterhead(supabase, est.id),
    studentCard(supabase, pay.student_record_id),
    supabase.from("payment_allocations").select("amount, invoices(id, number, label, balance)").eq("payment_id", id),
    supabase.from("refunds").select("amount, reason, created_at").eq("payment_id", id),
    pay.received_by ? supabase.from("profiles").select("full_name").eq("id", pay.received_by).maybeSingle().then((r) => r.data?.full_name ?? null) : Promise.resolve(null),
  ]);
  const rows = (allocs ?? []).map((a) => ({ amount: n(a.amount), inv: (a as unknown as { invoices: { id: string; number: string; label: string; balance: number } | null }).invoices }));
  const allocated = rows.reduce((s, r) => s + r.amount, 0);
  const refunded = (refunds ?? []).reduce((s, r) => s + n(r.amount), 0);
  const stamp = pay.status === "confirmed" ? (refunded ? { label: "Remboursé en partie", tone: "warn" as const } : { label: "Payé", tone: "good" as const })
    : pay.status === "reversed" ? { label: "Remboursé", tone: "bad" as const } : pay.status === "failed" ? { label: "Échoué", tone: "bad" as const } : { label: "En attente", tone: "warn" as const };
  return (
    <>
      <DocToolbar back="/erp/finances/paiements">
        <Status value={pay.status} />
        <Button asChild size="sm" variant="outline"><Link href={`/erp/finances/releves?eleve=${pay.student_record_id}`}>Relevé de l’étudiant</Link></Button>
      </DocToolbar>
      <DocumentSheet head={head} title="Reçu" number={pay.number ?? "Provisoire"} stamp={stamp}
        meta={[
          { label: "Date", value: dayTime(pay.confirmed_at ?? pay.created_at) },
          { label: "Moyen", value: `${METHOD_LABELS[pay.method] ?? pay.method}${pay.provider ? ` · ${PROVIDER_LABELS[pay.provider] ?? pay.provider}` : ""}` },
          ...(pay.provider_ref ? [{ label: "Référence", value: <span className="font-mono">{pay.provider_ref}</span> }] : []),
          ...(cashier ? [{ label: "Encaissé par", value: cashier }] : []),
          { label: "Code de contrôle", value: <span className="font-mono">{String(pay.verify_token).slice(0, 12).toUpperCase()}</span> },
        ]}
        recipient={{ label: "Reçu de", name: pay.payer_name ?? card.payer?.full_name ?? card.name, lines: [`Pour l’étudiant ${card.name}`, ...recipientLines(card).slice(0, 2), pay.payer_phone] }}
        signature="Le caissier"
        notes="Ce reçu est délivré sous réserve d’encaissement effectif des chèques et virements. Conservez-le : il vous sera demandé en cas de réclamation."
      >
        <DocTable columns={[{ label: "Facture" }, { label: "Objet" }, { label: "Imputé", align: "right" }, { label: "Reste dû", align: "right" }]}
          empty="Montant reçu en avance : il sera imputé sur les prochaines factures."
          rows={rows.map((r) => [r.inv?.number ?? "—", r.inv?.label ?? "—", xof(r.amount), xof(r.inv?.balance ?? 0)])} />
        <DocTotals currency={head.currency} words={n(pay.amount)} rows={[
          { label: "Imputé sur factures", value: xof(allocated) },
          ...(n(pay.amount) - allocated > 0 ? [{ label: "Avance en compte", value: xof(n(pay.amount) - allocated) }] : []),
          ...(refunded ? [{ label: "Remboursé", value: `− ${xof(refunded)}` }] : []),
          { label: "Montant reçu", value: xof(pay.amount), strong: true },
        ]} />
      </DocumentSheet>
    </>
  );
}

// ─── Devis ────────────────────────────────────────────────────────────────
async function quoteHint(supabase: Supabase) {
  const { error } = await supabase.from("quotes").select("id").limit(1);
  return error ? MIGRATION_HINT : null;
}

export async function NewQuoteScreen() {
  const { est } = await requireErp("finance.invoice");
  const supabase = await createClient();
  const hint = await quoteHint(supabase);
  if (hint) return <><ErpHeader eyebrow="Finances" title="Nouveau devis" />{hint}</>;
  const [students, fees, head] = await Promise.all([studentOptions(supabase, est.id), feeOptions(supabase, est.id), loadLetterhead(supabase, est.id)]);
  return (
    <>
      <ErpHeader eyebrow="Finances · Devis" title="Nouveau devis" description="Proposition chiffrée pour une famille, un prospect ou un organisme. Une fois acceptée, elle devient une facture en un clic." />
      <QuoteForm estId={est.id} students={students} fees={fees} validityDays={head.quoteValidityDays} />
    </>
  );
}

export async function QuoteScreen({ id, edit }: { id: string; edit: boolean }) {
  if (id === "nouveau" || id === "nouvelle") return <NewQuoteScreen />;
  if (!UUID.test(id)) notFound();
  const { est, can } = await requireErp("finance.invoice", "finance.accounting");
  const supabase = await createClient();
  const { data: q, error } = await supabase.from("quotes").select("*").eq("id", id).eq("establishment_id", est.id).maybeSingle();
  if (error) return <><ErpHeader eyebrow="Finances" title="Devis" />{MIGRATION_HINT}</>;
  if (!q) notFound();
  const { data: lines } = await supabase.from("quote_lines").select("label, quantity, unit_amount, discount_amount, net_amount, fee_type_id").eq("quote_id", id).order("position");
  const editable = can("finance.invoice") && (q.status === "draft" || q.status === "sent");

  if (edit && editable) {
    const [students, fees, head] = await Promise.all([studentOptions(supabase, est.id), feeOptions(supabase, est.id), loadLetterhead(supabase, est.id)]);
    const initialLines: LineValue[] = (lines ?? []).map((l) => ({ ...emptyLine(), label: l.label, quantity: String(l.quantity), unit: String(l.unit_amount), discount: n(l.discount_amount) ? String(l.discount_amount) : "", fee: l.fee_type_id ?? "" }));
    return (
      <>
        <ErpHeader eyebrow={`Finances · Devis ${q.number}`} title="Modifier le devis" />
        <QuoteForm estId={est.id} students={students} fees={fees} validityDays={head.quoteValidityDays}
          initial={{ id: q.id, student: q.student_record_id, client_name: q.client_name, client_phone: q.client_phone, client_email: q.client_email, client_address: q.client_address, label: q.label, issued_on: q.issued_on, valid_until: q.valid_until, notes: q.notes, lines: initialLines }} />
      </>
    );
  }

  const [head, card] = await Promise.all([loadLetterhead(supabase, est.id), q.student_record_id ? studentCard(supabase, q.student_record_id) : Promise.resolve(null)]);
  const expired = (q.status === "draft" || q.status === "sent") && q.valid_until < new Date().toISOString().slice(0, 10);
  const gross = (lines ?? []).reduce((s, l) => s + n(l.quantity) * n(l.unit_amount), 0);
  const discount = (lines ?? []).reduce((s, l) => s + n(l.discount_amount), 0);
  const stamp = q.status === "accepted" ? { label: "Accepté", tone: "good" as const } : q.status === "refused" ? { label: "Refusé", tone: "bad" as const }
    : q.status === "invoiced" ? { label: "Facturé", tone: "info" as const } : expired ? { label: "Expiré", tone: "warn" as const } : null;
  return (
    <>
      <DocToolbar back="/erp/finances/devis">
        <Status value={expired ? "expired" : q.status} label={expired ? "Expiré" : undefined} tone={expired ? "warn" : undefined} />
        {q.invoice_id && <Button asChild size="sm" variant="outline"><Link href={`/erp/finances/factures/${q.invoice_id}`}>Voir la facture</Link></Button>}
        <QuoteActions id={q.id} status={q.status} hasStudent={Boolean(q.student_record_id)} canEdit={can("finance.invoice")} />
      </DocToolbar>
      <DocumentSheet head={head} title="Devis" number={q.number} stamp={stamp}
        meta={[{ label: "Date", value: day(q.issued_on) }, { label: "Valable jusqu’au", value: day(q.valid_until) }, { label: "Objet", value: q.label }]}
        recipient={{ label: "Destinataire", name: q.client_name, lines: [
          card && card.name !== q.client_name ? `Pour l’étudiant ${card.name}` : null, card?.className && `Classe : ${card.className}`, q.client_address, q.client_phone, q.client_email,
        ] }}
        signature="Bon pour accord — la direction"
        notes={<>{q.notes && <p className="mb-2 whitespace-pre-line">{q.notes}</p>}<p>Devis valable jusqu’au {day(q.valid_until)}. Pour l’accepter, retournez-le daté et signé avec la mention « Bon pour accord ».</p></>}
      >
        <DocTable columns={[{ label: "Désignation" }, { label: "Qté", align: "center" }, { label: "Prix unitaire", align: "right" }, { label: "Remise", align: "right" }, { label: "Montant", align: "right" }]}
          rows={(lines ?? []).map((l) => [l.label, String(l.quantity), xof(l.unit_amount), n(l.discount_amount) ? `− ${xof(l.discount_amount)}` : "—", xof(l.net_amount)])} />
        <DocTotals currency={head.currency} words={n(q.total)} rows={[
          ...(discount ? [{ label: "Montant brut", value: xof(gross) }, { label: "Remises", value: `− ${xof(discount)}` }] : []),
          { label: "Total du devis", value: xof(q.total), strong: true },
        ]} />
        <PaymentInfo head={head} />
      </DocumentSheet>
    </>
  );
}

// ─── Relevé de compte d'un étudiant ──────────────────────────────────────────
export async function StatementScreen({ searchParams }: { searchParams: Params }) {
  const { est } = await requireErp(...FIN_READ);
  const supabase = await createClient();
  const student = typeof searchParams.eleve === "string" && UUID.test(searchParams.eleve) ? searchParams.eleve : "";
  const students = await studentOptions(supabase, est.id);
  const picker = (
    <form method="get" className="no-print mb-5 flex flex-wrap items-end gap-2 rounded-2xl border bg-card p-4 shadow-soft">
      <label className="min-w-[16rem] flex-1 space-y-1">
        <span className="text-xs font-semibold text-muted-foreground">Étudiant</span>
        <select name="eleve" defaultValue={student} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="">Choisir un étudiant…</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.name}{s.matricule ? ` — ${s.matricule}` : ""}{s.className ? ` · ${s.className}` : ""}</option>)}
        </select>
      </label>
      <Button type="submit">Afficher le relevé</Button>
    </form>
  );
  if (!student) {
    return <><ErpHeader eyebrow="Finances" title="Relevés de compte" description="Toutes les factures, avoirs et règlements d’un étudiant, avec le solde progressif. À imprimer ou à remettre aux familles." />{picker}</>;
  }
  const [head, card, { data: invoices }, { data: payments }] = await Promise.all([
    loadLetterhead(supabase, est.id),
    studentCard(supabase, student),
    supabase.from("invoices").select("id, number, kind, label, issued_on, due_on, total, status").eq("student_record_id", student).eq("establishment_id", est.id).neq("status", "cancelled").order("issued_on"),
    supabase.from("payments").select("id, number, amount, method, confirmed_at, status").eq("student_record_id", student).eq("establishment_id", est.id).eq("status", "confirmed").order("confirmed_at"),
  ]);
  type Move = { date: string; ref: string; label: string; debit: number; credit: number };
  const moves: Move[] = [
    ...(invoices ?? []).map((i) => (i.kind === "credit_note"
      ? { date: i.issued_on, ref: i.number, label: i.label, debit: 0, credit: n(i.total) }
      : { date: i.issued_on, ref: i.number, label: `${i.label} (échéance ${day(i.due_on)})`, debit: n(i.total), credit: 0 })),
    ...(payments ?? []).map((p) => ({ date: (p.confirmed_at ?? "").slice(0, 10), ref: p.number ?? "—", label: `Règlement ${METHOD_LABELS[p.method] ?? p.method}`, debit: 0, credit: n(p.amount) })),
  ].sort((a, b) => a.date.localeCompare(b.date) || b.debit - a.debit);
  let running = 0;
  const rows = moves.map((m) => { running += m.debit - m.credit; return [day(m.date), m.ref, m.label, m.debit ? xof(m.debit) : "", m.credit ? xof(m.credit) : "", xof(running)]; });
  const debit = moves.reduce((s, m) => s + m.debit, 0), credit = moves.reduce((s, m) => s + m.credit, 0);
  return (
    <>
      {picker}
      <DocToolbar back="/erp/finances/factures" />
      <DocumentSheet head={head} title="Relevé de compte" number={card.matricule}
        meta={[{ label: "Arrêté au", value: day(new Date().toISOString()) }, { label: "Opérations", value: String(moves.length) }]}
        recipient={{ label: "Compte de", name: card.name, lines: recipientLines(card) }}
        stamp={running <= 0 && moves.length ? { label: "À jour", tone: "good" } : null}
        signature="Le service comptable"
      >
        <DocTable columns={[{ label: "Date" }, { label: "Pièce" }, { label: "Libellé" }, { label: "Débit", align: "right" }, { label: "Crédit", align: "right" }, { label: "Solde", align: "right" }]} rows={rows} empty="Aucune opération pour cet étudiant." />
        <DocTotals currency={head.currency} words={Math.max(running, 0)} rows={[
          { label: "Total facturé", value: xof(debit) }, { label: "Total réglé et avoirs", value: xof(credit) },
          { label: running > 0 ? "Reste à payer" : running < 0 ? "Avance en compte" : "Solde", value: xof(Math.abs(running)), strong: true },
        ]} />
        <PaymentInfo head={head} show={running > 0} />
      </DocumentSheet>
    </>
  );
}

// ─── Comptabilité : pièce d'écriture et saisie manuelle ───────────────────
export async function JournalEntryScreen({ id }: { id: string }) {
  if (id === "nouvelle" || id === "nouveau") return <NewEntryScreen />;
  if (!UUID.test(id)) notFound();
  const { est } = await requireErp("finance.accounting");
  const supabase = await createClient();
  const { data: e } = await supabase.from("journal_entries").select("*").eq("id", id).eq("establishment_id", est.id).maybeSingle();
  if (!e) notFound();
  const [head, { data: lines }] = await Promise.all([
    loadLetterhead(supabase, est.id),
    supabase.from("journal_lines").select("debit, credit, ledger_accounts(code, name), cost_centers(name), student_records(full_name)").eq("entry_id", id).order("debit", { ascending: false }),
  ]);
  type L = { debit: number; credit: number; ledger_accounts: { code: string; name: string } | null; cost_centers: { name: string } | null; student_records: { full_name: string } | null };
  const list = (lines ?? []) as unknown as L[];
  const debit = list.reduce((s, l) => s + n(l.debit), 0), credit = list.reduce((s, l) => s + n(l.credit), 0);
  const source = e.source_type === "invoice" || e.source_type === "credit_note" ? `/erp/finances/factures/${e.source_id}` : e.source_type === "payment" ? `/erp/finances/paiements/${e.source_id}` : null;
  return (
    <>
      <DocToolbar back="/erp/finances/ecritures">
        {source && <Button asChild size="sm" variant="outline"><Link href={source}>Document d’origine</Link></Button>}
      </DocToolbar>
      <DocumentSheet head={head} title="Pièce comptable" number={e.number}
        meta={[
          { label: "Journal", value: `${e.journal} — ${JOURNAL_LABELS[e.journal] ?? e.journal}` }, { label: "Date", value: day(e.entry_date) },
          { label: "Libellé", value: e.label }, { label: "Origine", value: e.source_type ? valueLabel(e.source_type) : "Saisie" },
        ]}
        stamp={debit === credit ? { label: "Équilibrée", tone: "good" } : { label: "Déséquilibrée", tone: "bad" }}
        signature={false}
        notes={<div className="grid grid-cols-3 gap-4 pt-2 text-center"><div><p className="font-bold">Établi par</p><div className="mt-2 h-14 rounded border border-dashed border-slate-300" /></div><div><p className="font-bold">Vérifié par</p><div className="mt-2 h-14 rounded border border-dashed border-slate-300" /></div><div><p className="font-bold">Visa de la direction</p><div className="mt-2 h-14 rounded border border-dashed border-slate-300" /></div></div>}
      >
        <DocTable columns={[{ label: "Compte" }, { label: "Intitulé" }, { label: "Tiers / centre" }, { label: "Débit", align: "right" }, { label: "Crédit", align: "right" }]}
          rows={list.map((l) => [<span key="c" className="font-mono">{l.ledger_accounts?.code}</span>, l.ledger_accounts?.name ?? "—", l.student_records?.full_name ?? l.cost_centers?.name ?? "—", n(l.debit) ? xof(l.debit) : "", n(l.credit) ? xof(l.credit) : ""])} />
        <DocTotals rows={[{ label: "Total débit", value: xof(debit) }, { label: "Total crédit", value: xof(credit) }, { label: "Écart", value: xof(debit - credit), strong: true }]} />
      </DocumentSheet>
    </>
  );
}

export async function NewEntryScreen() {
  const { est } = await requireErp("finance.accounting");
  const supabase = await createClient();
  const [{ data: accounts }, { data: centers }] = await Promise.all([
    supabase.from("ledger_accounts").select("code, name").eq("establishment_id", est.id).is("archived_at", null).order("code"),
    supabase.from("cost_centers").select("id, name").eq("establishment_id", est.id).is("archived_at", null).order("name"),
  ]);
  return (
    <>
      <ErpHeader eyebrow="Finances · Comptabilité" title="Nouvelle écriture"
        description="Opérations diverses, régularisations, dotations : l’écriture n’est acceptée qu’équilibrée et sur des comptes du plan comptable."
        actions={<Button asChild size="sm" variant="outline"><Link href="/erp/finances/comptes">Plan comptable</Link></Button>} />
      <ManualEntryForm estId={est.id} accounts={(accounts ?? []) as { code: string; name: string }[]} centers={(centers ?? []) as { id: string; name: string }[]} />
    </>
  );
}

// ─── Bon de dépense ───────────────────────────────────────────────────────
export async function ExpenseVoucherScreen({ id, edit }: { id: string; edit: boolean }) {
  if (id === "nouveau" || id === "nouvelle" || edit) return null;
  if (!UUID.test(id)) notFound();
  const { est } = await requireErp("finance.accounting");
  const supabase = await createClient();
  const { data: x } = await supabase.from("expenses").select("*, suppliers(name, phone, address, tax_id), cost_centers(name)").eq("id", id).eq("establishment_id", est.id).maybeSingle();
  if (!x) notFound();
  const head = await loadLetterhead(supabase, est.id);
  const sup = (x as unknown as { suppliers: { name: string; phone: string | null; address: string | null; tax_id: string | null } | null }).suppliers;
  const center = (x as unknown as { cost_centers: { name: string } | null }).cost_centers;
  return (
    <>
      <DocToolbar back="/erp/finances/depenses">
        <Status value={x.status} />
        <Button asChild size="sm" variant="outline"><Link href={`/erp/finances/depenses/${id}?modifier=1`}><Pencil className="mr-1.5 h-4 w-4" />Modifier</Link></Button>
      </DocToolbar>
      <DocumentSheet head={head} title="Bon de dépense" number={x.reference ?? id.slice(0, 8).toUpperCase()}
        stamp={x.status === "paid" ? { label: "Payée", tone: "good" } : x.status === "rejected" ? { label: "Rejetée", tone: "bad" } : x.status === "approved" ? { label: "Approuvée", tone: "info" } : null}
        meta={[
          { label: "Date", value: day(x.spent_on) }, ...(x.due_on ? [{ label: "Échéance", value: day(x.due_on) }] : []),
          { label: "Compte", value: <span className="font-mono">{x.account_code}</span> }, { label: "Règlement", value: METHOD_LABELS[x.method] ?? x.method },
          ...(center ? [{ label: "Centre de coût", value: center.name }] : []),
        ]}
        recipient={sup ? { label: "Fournisseur", name: sup.name, lines: [sup.address, sup.phone, sup.tax_id && `NIF ${sup.tax_id}`] } : { label: "Bénéficiaire", name: "Dépense sans fournisseur" }}
        signature={false}
        notes={<div className="grid grid-cols-3 gap-4 pt-2 text-center"><div><p className="font-bold">Demandeur</p><div className="mt-2 h-14 rounded border border-dashed border-slate-300" /></div><div><p className="font-bold">Visa comptable</p><div className="mt-2 h-14 rounded border border-dashed border-slate-300" /></div><div><p className="font-bold">Ordonnateur</p><div className="mt-2 h-14 rounded border border-dashed border-slate-300" /></div></div>}
      >
        <DocTable columns={[{ label: "Objet de la dépense" }, { label: "Montant", align: "right" }]} rows={[[x.label, xof(x.amount)]]} />
        <DocTotals currency={head.currency} words={n(x.amount)} rows={[{ label: "Montant à payer", value: xof(x.amount), strong: true }]} />
      </DocumentSheet>
    </>
  );
}

// ─── Réglages : modèle des documents ──────────────────────────────────────
export async function DocumentSettingsScreen() {
  const { est } = await requireErp("establishment.manage");
  const supabase = await createClient();
  const head = await loadLetterhead(supabase, est.id);
  const { data: row } = head.ready
    ? await supabase.from("establishments").select("logo_path, legal_id, registration_id, bank_details, mobile_money, payment_terms, document_footer, quote_validity_days, document_style").eq("id", est.id).single()
    : { data: null };
  const r = (row ?? {}) as Record<string, string | number | null>;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/establishment-branding` : null;
  return (
    <>
      <ErpHeader eyebrow="Administration · Personnalisation" title="Factures, devis et reçus"
        description="Logo, mentions légales et modalités de règlement imprimés sur tous les documents financiers de l’établissement."
        actions={<Button asChild size="sm" variant="outline"><Link href="/erp/finances/devis/nouveau"><FilePlus2 className="mr-1.5 h-4 w-4" />Créer un devis</Link></Button>} />
      <DocumentSettingsForm estId={est.id} head={head} ready={head.ready} logoBase={base}
        initial={{
          logo_path: (r.logo_path as string | null) ?? null, legal_id: String(r.legal_id ?? ""), registration_id: String(r.registration_id ?? ""),
          bank_details: String(r.bank_details ?? ""), mobile_money: String(r.mobile_money ?? ""), payment_terms: String(r.payment_terms ?? ""),
          document_footer: String(r.document_footer ?? ""), quote_validity_days: Number(r.quote_validity_days ?? 30) || 30,
          document_style: (r.document_style === "moderne" || r.document_style === "sobre" ? r.document_style : "classique"),
        }} />
    </>
  );
}

/** Dépense : fiche générique pour la modification, bon imprimable sinon. */
export async function ExpenseScreen({ id, searchParams }: { id: string; searchParams: Params }) {
  const edit = searchParams.modifier === "1";
  if (id === "nouveau" || id === "nouvelle") return <ResourceCreate moduleCode="finances" slug="depenses" />;
  if (edit) return <ResourceDetail moduleCode="finances" slug="depenses" id={id} edit />;
  return <ExpenseVoucherScreen id={id} edit={false} />;
}
