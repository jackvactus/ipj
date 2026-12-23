import Link from "next/link";
import { AdvancePayrollButton, CashSessionControls, CollectPaymentForm, PayrollControls } from "@/components/erp/finance-client";
import { ErpHeader, KpiBand, Panel, Status, RowList } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { requireErp } from "@/lib/erp/context";
import { day, xof } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";

export async function CollectPaymentScreen({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { est } = await requireErp("finance.collect");
  const supabase = await createClient();
  const initialStudent = typeof searchParams.eleve === "string" ? searchParams.eleve : "";

  const [{ data: students }, { data: invoices }] = await Promise.all([
    supabase.from("student_records").select("id, full_name, matricule").eq("establishment_id", est.id).is("archived_at", null).order("full_name"),
    supabase.from("invoices").select("student_record_id, balance").eq("establishment_id", est.id).gt("balance", 0),
  ]);

  const balances = new Map<string, number>();
  for (const inv of invoices ?? []) balances.set(inv.student_record_id, (balances.get(inv.student_record_id) ?? 0) + Number(inv.balance ?? 0));

  const list = (students ?? []).map((s) => ({ id: s.id, name: s.full_name, matricule: s.matricule, balance: balances.get(s.id) ?? 0 }));

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow="Finances"
        title="Encaisser un paiement"
        description="Enregistre le règlement, impute automatiquement les factures échues et génère un reçu numéroté."
        actions={<Button asChild size="sm" variant="outline"><Link href="/erp/finances/paiements">Historique des paiements</Link></Button>}
      />
      <CollectPaymentForm students={list} initialStudent={initialStudent} />
    </div>
  );
}

export async function CashSessionScreen() {
  const { est } = await requireErp("finance.collect", "finance.accounting");
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [{ data: sessions }, { data: payments }] = await Promise.all([
    supabase
      .from("cash_sessions")
      .select("id, opened_at, closed_at, opening_amount, expected_amount, counted_amount, variance, status")
      .eq("establishment_id", est.id)
      .order("opened_at", { ascending: false })
      .limit(10),
    supabase
      .from("payments")
      .select("id, number, amount, method, confirmed_at, student_records(full_name)")
      .eq("establishment_id", est.id)
      .eq("status", "confirmed")
      .gte("confirmed_at", `${today}T00:00:00Z`)
      .order("confirmed_at", { ascending: false }),
  ]);

  const openSession = (sessions ?? []).find((s) => s.status === "open");
  const cashToday = (payments ?? []).filter((p) => p.method === "cash").reduce((s, p) => s + Number(p.amount ?? 0), 0);
  const totalToday = (payments ?? []).reduce((s, p) => s + Number(p.amount ?? 0), 0);
  const expected = Number(openSession?.opening_amount ?? 0) + cashToday;

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow="Finances"
        title="Caisse du jour"
        description="Ouverture, suivi des encaissements en espèces et clôture avec calcul d’écart."
        actions={<Button asChild size="sm"><Link href="/erp/finances/encaisser">Encaisser</Link></Button>}
      />

      <KpiBand
        items={[
          { label: "Encaissé aujourd’hui", value: totalToday, format: "xof", tone: "accent" },
          { label: "Dont espèces", value: cashToday, format: "xof" },
          { label: "Attendu en caisse", value: openSession ? expected : 0, format: "xof", hint: openSession ? "fond + espèces" : "caisse fermée" },
          { label: "Reçus du jour", value: payments?.length ?? 0 },
        ]}
      />

      <Panel title={openSession ? "Session de caisse ouverte" : "Ouvrir une session de caisse"}>
        <CashSessionControls estId={est.id} openSessionId={openSession?.id ?? null} expectedAmount={expected} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Encaissements du jour" flush>
          <RowList
            empty="Aucun paiement encaissé aujourd’hui."
            rows={(payments ?? []).map((p) => ({
              title: `${p.number} · ${(p.student_records as unknown as { full_name: string } | null)?.full_name ?? "Étudiant"}`,
              sub: p.method,
              value: xof(Number(p.amount ?? 0)),
              href: `/erp/finances/paiements/${p.id}`,
            }))}
          />
        </Panel>
        <Panel title="Dernières sessions de caisse" flush>
          <RowList
            empty="Aucune session enregistrée."
            rows={(sessions ?? []).map((s) => ({
              title: `${day(s.opened_at)} · ${s.status === "open" ? "Ouverte" : "Clôturée"}`,
              sub: `Fond ${xof(Number(s.opening_amount ?? 0))}${s.counted_amount != null ? ` · compté ${xof(Number(s.counted_amount))}` : ""}`,
              value: s.variance ? `Écart ${xof(Number(s.variance))}` : s.status === "open" ? "Active" : "OK",
              tone: s.variance ? "warn" : "ok",
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}

export async function TrialBalanceScreen() {
  const { est } = await requireErp("finance.accounting");
  const supabase = await createClient();
  const [{ data: rows }, { data: entries }] = await Promise.all([
    supabase.rpc("trial_balance", { p_est: est.id }),
    supabase
      .from("journal_entries")
      .select("id, entry_date, reference, label, source")
      .eq("establishment_id", est.id)
      .order("entry_date", { ascending: false })
      .limit(25),
  ]);

  const list = (rows ?? []) as { code: string; name: string; kind: string; debit: number; credit: number }[];
  const totalDebit = list.reduce((s, r) => s + Number(r.debit ?? 0), 0);
  const totalCredit = list.reduce((s, r) => s + Number(r.credit ?? 0), 0);

  return (
    <div className="space-y-6">
      <ErpHeader eyebrow="Finances · Comptabilité" title="Balance et journal" description="Balance générale calculée directement à partir des écritures comptables." />
      <KpiBand
        items={[
          { label: "Total débit", value: totalDebit, format: "xof" },
          { label: "Total crédit", value: totalCredit, format: "xof" },
          { label: "Équilibre", value: totalDebit === totalCredit ? "Équilibrée" : "Écart", tone: totalDebit === totalCredit ? "accent" : "bad" },
          { label: "Comptes mouvementés", value: list.length },
        ]}
      />

      <Panel title="Balance générale" flush>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Compte</th>
                <th className="px-4 py-2.5">Intitulé</th>
                <th className="px-4 py-2.5 text-right">Débit</th>
                <th className="px-4 py-2.5 text-right">Crédit</th>
                <th className="px-4 py-2.5 text-right">Solde</th>
              </tr>
            </thead>
            <tbody className="divide-y tabular-nums">
              {list.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Aucune écriture comptable.</td></tr>
              ) : (
                list.map((r) => {
                  const bal = Number(r.debit) - Number(r.credit);
                  return (
                    <tr key={r.code}>
                      <td className="px-4 py-2.5 font-mono font-bold">{r.code}</td>
                      <td className="px-4 py-2.5">{r.name}</td>
                      <td className="px-4 py-2.5 text-right">{xof(Number(r.debit))}</td>
                      <td className="px-4 py-2.5 text-right">{xof(Number(r.credit))}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{xof(bal)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Dernières écritures au journal" flush>
        <RowList
          empty="Aucune écriture."
          rows={(entries ?? []).map((e) => ({
            title: `${e.label}`,
            sub: `${day(e.entry_date)} · ${e.reference ?? e.source}`,
          }))}
        />
      </Panel>
    </div>
  );
}

export async function PayrollScreen() {
  const { est } = await requireErp("payroll.manage");
  const supabase = await createClient();
  const { data: runs } = await supabase
    .from("payroll_runs")
    .select("id, period, status, gross_total, net_total, employer_total")
    .eq("establishment_id", est.id)
    .order("period", { ascending: false });

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow="Gestion · Paie"
        title="Campagnes de paie"
        description="Préparez les bulletins du mois à partir des contrats actifs et des rubriques configurées."
        actions={<PayrollControls estId={est.id} />}
      />
      <Panel title="Campagnes enregistrées" flush>
        {(runs ?? []).length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">Aucune campagne de paie. Choisissez un mois ci-dessus pour la préparer.</p>
        ) : (
          <ul className="divide-y">
            {(runs ?? []).map((run) => (
              <li key={run.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm">
                <div>
                  <p className="font-bold">Période {String(run.period).slice(0, 7)}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    Brut {xof(Number(run.gross_total ?? 0))} · Net {xof(Number(run.net_total ?? 0))} · Charges {xof(Number(run.employer_total ?? 0))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Status tone={run.status === "paid" ? "good" : run.status === "validated" ? "accent" : "warn"} value={run.status} />
                  <AdvancePayrollButton runId={run.id} status={run.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
