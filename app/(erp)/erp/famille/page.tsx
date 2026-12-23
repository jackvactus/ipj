import type { Metadata } from "next";
import Link from "next/link";
import { FamilyActions, JustifyButton, PollVote } from "@/components/erp/family-portal";
import { ErpHeader, KpiBand, Panel, Status, RowList, type Kpi } from "@/components/erp/ui";
import { OnlineCoursesPanel } from "@/components/online-courses";
import { requireErp } from "@/lib/erp/context";
import { day, xof } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Suivi scolaire" };

type FamilyData = {
  student: { id: string; name: string; matricule: string; class: string | null; level: string | null; program: string | null; homeroom: string | null; year: string | null };
  guardian: { can_justify: boolean; is_payer: boolean; relationship: string } | null;
  report_cards: { id: string; term: string; number: string; average: number | null; rank: number | null; size: number | null; mention: string | null; at: string }[];
  grades: { title: string; subject: string; kind: string; date: string; value: number | null; code: string | null; weight: number }[];
  absences: { id: string; date: string; period: string; mark: string; minutes: number | null; excused: boolean; justification: string | null }[];
  attendance_rate: number | null;
  homework: { id: string; subject: string; title: string; homework: string | null; due: string | null; date: string }[];
  invoices: { id: string; number: string; label: string; due: string; total: number; balance: number; status: string }[];
  payments: { id: string; number: string; amount: number; method: string; status: string; at: string }[];
  behavior: { kind: string; title: string; date: string; measure: string | null; points: number | null }[];
  circulars: { id: string; title: string; body: string; kind: string; at: string }[];
  polls: { id: string; question: string; options: string[]; vote: number | null }[];
  calendar: { title: string; kind: string; from: string; to: string }[];
  document_requests: { kind: string; status: string; at: string }[];
};

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ eleve?: string }> }) {
  const { est } = await requireErp();
  const { eleve } = await searchParams;

  if (est.students.length === 0) {
    return (
      <>
        <ErpHeader eyebrow="Portail famille" title="Suivi scolaire" />
        <Panel title="Aucun étudiant rattaché">
          <p className="text-sm text-muted-foreground">
            Votre compte n’est rattaché à aucun étudiant dans {est.name}. Si vous disposez d’un code d’invitation parent,
            saisissez-le depuis la page <Link href="/demarrage" className="font-semibold text-primary underline">Démarrage</Link>.
          </p>
        </Panel>
        <OnlineCoursesPanel className="mt-6" />
      </>
    );
  }

  const current = est.students.find((s) => s.id === eleve) ?? est.students[0];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("family_overview", { p_student: current.id });

  if (error || !data) {
    return (
      <>
        <ErpHeader eyebrow="Portail famille" title={current.name} />
        <Panel title="Erreur de chargement">
          <p className="text-sm text-destructive">Impossible de charger le dossier : {error?.message}</p>
        </Panel>
      </>
    );
  }

  const d = data as FamilyData;
  const openBalance = d.invoices.reduce((sum, i) => sum + Number(i.balance || 0), 0);
  const latestCard = d.report_cards[0];

  const kpis: Kpi[] = [
    { label: "Classe", value: d.student.class ?? "—", hint: [d.student.level, d.student.year].filter(Boolean).join(" · ") },
    {
      label: "Assiduité",
      value: d.attendance_rate == null ? null : Number(d.attendance_rate),
      format: "pct",
      hint: `${d.absences.length} absence(s) ou retard(s)`,
      tone: d.attendance_rate != null && d.attendance_rate < 90 ? "warn" : undefined,
    },
    {
      label: "Dernier bulletin",
      value: latestCard?.average != null ? `${String(latestCard.average).replace(".", ",")} / 20` : "—",
      hint: latestCard ? `${latestCard.term}${latestCard.rank ? ` · rang ${latestCard.rank}/${latestCard.size}` : ""}` : "Aucun bulletin publié",
      tone: "accent",
    },
    {
      label: "Solde scolarité",
      value: openBalance,
      format: "xof",
      hint: openBalance > 0 ? "reste à régler" : "situation à jour",
      tone: openBalance > 0 ? "warn" : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow={`Portail famille · ${est.name}`}
        title={d.student.name}
        description={`Matricule ${d.student.matricule}${d.student.homeroom ? ` · Professeur principal : ${d.student.homeroom}` : ""}`}
      >
        {est.students.length > 1 && (
          <nav aria-label="Enfants" className="-mb-1 mt-4 flex gap-1.5 overflow-x-auto border-t pt-3">
            {est.students.map((s) => (
              <Link
                key={s.id}
                href={`/erp/famille?eleve=${s.id}`}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors",
                  s.id === current.id ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {s.name} {s.class ? `(${s.class})` : ""}
              </Link>
            ))}
          </nav>
        )}
      </ErpHeader>

      <KpiBand items={kpis} />

      <OnlineCoursesPanel title="Mes cours en ligne" description="Les cours du tronc commun, à suivre à votre rythme. Chaque cours s'ouvre sur sa plateforme, dans un nouvel onglet." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Bulletins publiés" flush>
          <RowList
            empty="Aucun bulletin publié pour le moment."
            rows={d.report_cards.map((b) => ({
              title: `${b.term} · ${b.number}`,
              sub: [b.rank && b.size ? `Rang ${b.rank} / ${b.size}` : null, b.mention].filter(Boolean).join(" · "),
              value: b.average != null ? `${String(b.average).replace(".", ",")} / 20` : "—",
              tone: b.average != null && b.average < 10 ? "bad" : "ok",
            }))}
          />
        </Panel>

        <Panel title="Dernières notes validées" flush>
          <RowList
            empty="Aucune note validée pour le moment."
            rows={d.grades.slice(0, 10).map((g) => ({
              title: `${g.subject} — ${g.title}`,
              sub: `${day(g.date)} · coef. ${g.weight}`,
              value: g.code ?? (g.value != null ? String(g.value).replace(".", ",") : "—"),
              tone: g.value != null && g.value < 10 ? "warn" : undefined,
            }))}
          />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Absences et retards">
          {d.absences.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune absence ni retard enregistré.</p>
          ) : (
            <ul className="divide-y">
              {d.absences.slice(0, 12).map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">
                        {day(a.date)} · {a.period}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {a.mark === "absent" ? "Absence" : `Retard (${a.minutes ?? 0} min)`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {a.excused ? (
                        <Status tone="good" label="Justifiée" />
                      ) : a.justification === "submitted" ? (
                        <Status tone="warn" label="En examen" />
                      ) : (
                        <Status tone="bad" label="Non justifiée" />
                      )}
                    </div>
                  </div>
                  {!a.excused && a.justification !== "submitted" && d.guardian?.can_justify && (
                    <JustifyButton entryId={a.id} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Cahier de textes et devoirs" flush>
          <RowList
            empty="Aucune séance publiée pour cette classe."
            rows={d.homework.slice(0, 10).map((h) => ({
              title: `${h.subject} — ${h.title}`,
              sub: [h.homework, h.due ? `À rendre le ${day(h.due)}` : day(h.date)].filter(Boolean).join(" · "),
            }))}
          />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Factures et échéances" flush>
          <RowList
            empty="Aucune facture enregistrée."
            rows={d.invoices.map((i) => ({
              title: `${i.label} (${i.number})`,
              sub: `Échéance ${day(i.due)} · total ${xof(i.total)}`,
              value: i.balance > 0 ? `${xof(i.balance)} dus` : "Soldée",
              tone: i.balance > 0 ? "warn" : "ok",
            }))}
          />
        </Panel>

        <Panel title="Paiements reçus" flush>
          <RowList
            empty="Aucun paiement enregistré."
            rows={d.payments.map((p) => ({
              title: `Reçu ${p.number}`,
              sub: `${day(p.at)} · ${p.method}`,
              value: xof(p.amount),
              tone: p.status === "confirmed" ? "ok" : "warn",
            }))}
          />
        </Panel>
      </div>

      {(d.circulars.length > 0 || d.polls.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Circulaires et annonces">
            {d.circulars.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune annonce en cours.</p>
            ) : (
              <ul className="space-y-4">
                {d.circulars.slice(0, 6).map((c) => (
                  <li key={c.id} className="border-b pb-3 last:border-b-0 last:pb-0">
                    <p className="text-sm font-bold">{c.title}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{c.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Sondages ouverts">
            {d.polls.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun sondage ouvert.</p>
            ) : (
              <ul className="space-y-4">
                {d.polls.map((q) => (
                  <li key={q.id}>
                    <p className="text-sm font-bold">{q.question}</p>
                    <PollVote pollId={q.id} options={q.options} voted={q.vote} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <FamilyActions studentId={current.id} />
    </div>
  );
}
