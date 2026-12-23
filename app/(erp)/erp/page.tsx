import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FilePenLine, HardDriveDownload, Sparkles, Trash2, UserCog, Wallet } from "lucide-react";
import { ChartGrid, type ChartSpec } from "@/components/erp/charts";
import { Gauge, MiniCalendar } from "@/components/erp/dashboard-widgets";
import { LazyClasses3D } from "@/components/erp/three-lazy";
import { OnlineCoursesPanel } from "@/components/online-courses";
import { ErpHeader, KpiBand, Panel, RowList, type Kpi, type ListRow } from "@/components/erp/ui";
import { requireErp } from "@/lib/erp/context";
import { longDay, xof } from "@/lib/erp/format";
import { DASHBOARDS, ROLE_LABELS } from "@/lib/erp/modules";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tableau de bord" };

type RoleBoard = { kpis: Kpi[]; charts: ChartSpec[]; lists: { title: string; href?: string; empty?: string; rows: ListRow[] }[] };
type Pilot = {
  students: { total: number; girls: number; boys: number }; staff: { total: number; teachers: number };
  classes: { id: string; name: string; level: string; capacity: number; count: number; attendance: number | null; average: number | null; pass_rate: number | null }[];
  attendance: { date: string; rate: number; absent: number; late: number }[];
  finance: null | { invoiced: number; collected: number; overdue: number; overdue_count: number; months: { month: string; due: number; collected: number; spent: number }[]; methods: { method: string; amount: number }[] };
  admissions: Record<string, number>; subjects: { name: string; average: number; pass: number }[];
  risks: { student_record_id: string; full_name: string; class_name: string; absences: number; average: number | null; incidents: number; balance: number; score: number }[];
  todo: Record<string, number>; birth_ages: { level: string; girls: number; boys: number }[];
};

const METHODS: Record<string, string> = { cash: "Espèces", mobile_money: "Mobile Money", bank: "Virement", cheque: "Chèque", card: "Carte" };
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const TODO: Record<string, [string, string]> = {
  applications: ["Candidatures à étudier", "/erp/admissions"], justifications: ["Justificatifs d'absence", "/erp/presences/justificatifs"],
  grade_items: ["Évaluations à valider", "/erp/notes"], payments: ["Paiements à confirmer", "/erp/finances/paiements"], leaves: ["Demandes de congé", "/erp/rh/conges"],
  documents: ["Demandes de documents", "/erp/documents/demandes"], appointments: ["Rendez-vous demandés", "/erp/communication/rendez-vous"], open_sheets: ["Appels non clôturés", "/erp/presences"],
};

/** Variation relative (en %) entre la moyenne des n dernières valeurs et celle des n précédentes. */
function trendOf(values: number[], n: number) {
  if (values.length < 2 * n) return null;
  const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const before = avg(values.slice(-2 * n, -n));
  return before ? Math.round(((avg(values.slice(-n)) - before) / before) * 1000) / 10 : null;
}

function pilotView(d: Pilot) {
  const recent = d.attendance.slice(-20);
  const rates = recent.map((x) => Number(x.rate));
  const avgAttendance = recent.length ? recent.reduce((s, x) => s + Number(x.rate), 0) / recent.length : null;
  const kpis: Kpi[] = [
    { label: "Étudiants inscrits", value: d.students.total, hint: `${d.students.girls} étudiantes · ${d.students.boys} étudiants`, href: "/erp/scolarite/eleves", icon: "students" },
    { label: "Présence", value: avgAttendance == null ? null : Math.round(avgAttendance * 10) / 10, format: "pct", hint: "moyenne des derniers appels", href: "/erp/presences", tone: avgAttendance != null && avgAttendance < 90 ? "warn" : undefined, icon: "calendar", spark: rates, trend: trendOf(rates, 5) },
    { label: "Personnel", value: d.staff.total, hint: `dont ${d.staff.teachers} enseignants`, href: "/erp/rh/personnel", icon: "staff" },
  ];
  if (d.finance) {
    const rate = d.finance.invoiced ? (100 * d.finance.collected) / d.finance.invoiced : null;
    const collected = d.finance.months.map((m) => Number(m.collected));
    kpis.push(
      { label: "Encaissé", value: d.finance.collected, format: "xof", hint: `sur ${xof(d.finance.invoiced)} facturés`, href: "/erp/finances/paiements", tone: "accent", icon: "money", spark: collected, trend: trendOf(collected, 1) },
      { label: "Recouvrement", value: rate == null ? null : Math.round(rate * 10) / 10, format: "pct", hint: "de l'année en cours" },
      { label: "Impayés échus", value: d.finance.overdue, format: "xof", hint: `${d.finance.overdue_count} famille${d.finance.overdue_count > 1 ? "s" : ""}`, href: "/erp/finances/relances", tone: d.finance.overdue > 0 ? "bad" : undefined },
    );
  }
  const charts: ChartSpec[] = [
    { title: "Taux de présence par jour d'appel", kind: "line", format: "pct", series: ["Présence"], data: recent.map((x) => ({ label: x.date.slice(8, 10) + "/" + x.date.slice(5, 7), values: [Number(x.rate)] })) },
    { title: "Effectifs par niveau", kind: "bar", format: "int", series: ["Filles", "Garçons"], data: d.birth_ages.map((x) => ({ label: x.level, values: [x.girls, x.boys] })) },
  ];
  if (d.finance) {
    charts.push(
      { title: "Attendu, encaissé et dépensé par mois", kind: "bar", format: "xof", series: ["Attendu", "Encaissé", "Dépensé"], data: d.finance.months.map((m) => ({ label: MONTHS[Number(m.month.slice(5, 7)) - 1], values: [m.due, m.collected, m.spent] })) },
      { title: "Moyens de paiement", kind: "donut", format: "xof", series: ["Montant"], data: d.finance.methods.map((m) => ({ label: METHODS[m.method] ?? m.method, values: [m.amount] })) },
    );
  }
  if (d.subjects.length) charts.push({ title: "Moyenne par matière (bulletins publiés)", kind: "hbar", format: "dec", series: ["Moyenne"], data: d.subjects.slice(0, 10).map((s) => ({ label: s.name, values: [Number(s.average)] })) });
  const risks: ListRow[] = d.risks.map((r) => ({
    title: r.full_name, href: `/erp/eleves/${r.student_record_id}`,
    sub: [r.class_name, r.absences ? `${r.absences} absence${r.absences > 1 ? "s" : ""}` : null, r.average != null ? `moyenne ${String(r.average).replace(".", ",")}` : null, r.balance > 0 ? `${xof(r.balance)} dus` : null].filter(Boolean).join(" · "),
    value: r.score, tone: r.score >= 60 ? "bad" : "warn",
  }));
  const todo: ListRow[] = Object.entries(d.todo).filter(([, n]) => n > 0).map(([k, n]) => ({ title: TODO[k]?.[0] ?? k, href: TODO[k]?.[1], value: n }));
  // Jauges : seulement des taux calculés à partir des données réelles.
  const capacity = d.classes.reduce((s, c) => s + (c.capacity || 0), 0);
  const seated = d.classes.reduce((s, c) => s + Number(c.count || 0), 0);
  const passes = d.classes.map((c) => c.pass_rate).filter((x): x is number => x != null).map(Number);
  const round = (x: number | null) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10);
  const gauges = [
    { label: "Présence", value: round(avgAttendance), hint: "derniers appels", tone: "teal", href: "/erp/presences" },
    { label: "Recouvrement", value: round(d.finance && d.finance.invoiced ? (100 * d.finance.collected) / d.finance.invoiced : null), hint: "encaissé / facturé", tone: "blue", href: "/erp/finances/paiements" },
    { label: "Remplissage", value: round(capacity ? (100 * seated) / capacity : null), hint: `${seated} places sur ${capacity}`, tone: "violet", href: "/erp/scolarite/classes" },
    { label: "Réussite", value: round(passes.length ? passes.reduce((s, x) => s + x, 0) / passes.length : null), hint: "moyenne des classes", tone: "amber", href: "/erp/notes" },
  ];
  return { kpis, charts, risks, todo, gauges };
}

const ACTIVITY_STYLE: [RegExp, string, React.ElementType][] = [
  [/paiement|encaiss|factur|caisse/i, "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300", Wallet],
  [/sauvegard|import|export/i, "bg-sky-500/15 text-sky-600 dark:text-sky-300", HardDriveDownload],
  [/compte|invitation|rôle|permission|connexion/i, "bg-violet-500/15 text-violet-600 dark:text-violet-300", UserCog],
  [/note|bulletin|évaluation/i, "bg-amber-500/15 text-amber-600 dark:text-amber-300", FilePenLine],
  [/supprim|purge|archiv|refus|annul/i, "bg-rose-500/15 text-rose-600 dark:text-rose-300", Trash2],
];
const activityStyle = (text: string): [RegExp | null, string, React.ElementType] => ACTIVITY_STYLE.find(([re]) => re.test(text)) ?? [null, "bg-primary/10 text-primary", Sparkles];

export default async function ErpHome({ searchParams }: { searchParams: Promise<{ vue?: string; refus?: string }> }) {
  const { est, staff, can, canAny, profile } = await requireErp();
  if (!staff) redirect("/erp/famille");
  const { vue, refus } = await searchParams;

  const boards = DASHBOARDS.filter((b) => {
    if (b.role === "teacher") return est.roles.includes("teacher") || can("pedagogy.manage");
    if (b.role === "service_staff") return canAny(["inventory.manage", "canteen.manage", "transport.manage", "boarding.manage"]);
    return b.cap ? can(b.cap) : false;
  });
  const own = boards.find((b) => est.roles.includes(b.role)) ?? boards[0];
  const current = boards.find((b) => b.role === vue) ?? own;
  const supabase = await createClient();
  const first = profile.full_name?.trim().split(/\s+/)[0] || profile.email.split("@")[0];

  let body: React.ReactNode;
  if (!current) {
    body = (
      <Panel title="Bienvenue">
        <p className="text-sm text-muted-foreground">Votre rôle ne comporte pas encore de tableau de bord. Les écrans auxquels vous avez accès sont dans le menu.</p>
      </Panel>
    );
  } else if (current.role === "director") {
    const [{ data, error }, { data: logs }] = await Promise.all([
      supabase.rpc("erp_dashboard", { p_est: est.id }),
      can("audit.view")
        ? supabase.from("audit_logs").select("id, created_at, action, details, actor:actor_id(full_name)").eq("establishment_id", est.id).order("created_at", { ascending: false }).limit(8)
        : Promise.resolve({ data: null }),
    ]);
    const activity = logs ? (logs as unknown as { id: number; created_at: string; action: string; details: { title?: string } | null; actor: { full_name: string } | null }[])
      .map((l) => ({ id: l.id, at: l.created_at, action: l.action, title: l.details?.title ?? l.action, by: l.actor?.full_name ?? "Système" })) : null;
    if (error || !data) body = <Panel title="Pilotage"><p className="text-sm text-destructive">Le tableau de bord n’a pas pu être calculé : {error?.message}</p></Panel>;
    else {
      const d = data as Pilot;
      const v = pilotView(d);
      body = (
        <div className="space-y-6">
          <KpiBand items={v.kpis} />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Panel title="Indicateurs clés" description="Taux calculés sur les données de l’année en cours. Cliquez pour le détail.">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{v.gauges.map((g) => <Gauge key={g.label} {...g} />)}</div>
            </Panel>
            <Panel title="Calendrier"><MiniCalendar /></Panel>
          </div>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Panel title="Les classes en volume" description="Hauteur : effectif. Couleur : présence sur 30 jours (rouge sous 88 %, bleu au-dessus de 95 %). Faites glisser pour tourner." flush>
              {d.classes.length ? (
                <LazyClasses3D className="h-[380px]" classes={d.classes.map((c) => ({ name: c.name, level: c.level, count: Number(c.count), capacity: c.capacity, attendance: c.attendance == null ? null : Number(c.attendance), average: c.average == null ? null : Number(c.average) }))} />
              ) : <p className="px-5 py-16 text-center text-sm text-muted-foreground">Aucune classe pour l’année en cours.</p>}
              <div className="flex flex-wrap items-center gap-4 border-t px-5 py-2.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#c2412d]" /> moins de 88 %</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#e9a93a]" /> autour de 91 %</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#0b4fa8]" /> 95 % et plus</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#8a97ad]" /> pas d’appel</span>
                <Link href="/erp/scolarite/classes" className="ml-auto font-semibold text-primary hover:underline">Voir les classes en tableau</Link>
              </div>
            </Panel>
            <div className="grid gap-6">
              <Panel title="À traiter" flush><RowList rows={v.todo} empty="Rien en attente : tout est à jour." /></Panel>
              <Panel title="Étudiants à suivre" description="Absences, moyenne, comportement et impayés réunis dans un score sur 100." flush>
                <RowList rows={v.risks.slice(0, 7)} empty="Aucun étudiant ne dépasse le seuil d'alerte." />
              </Panel>
            </div>
          </div>
          <ChartGrid charts={v.charts} />
          {activity && (
            <Panel title="Activité récente" description="Les dernières opérations enregistrées dans l’établissement." flush
              actions={<Link href="/erp/parametres/audit" className="text-sm font-semibold text-primary hover:underline">Journal complet</Link>}>
              {activity.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted-foreground">Aucune opération enregistrée.</p> : (
                <ul className="grid divide-y md:grid-cols-2 md:divide-y-0">
                  {activity.map((a) => {
                    const [, tone, Icon] = activityStyle(`${a.action} ${a.title}`);
                    return (
                      <li key={a.id} className="flex items-center gap-3 px-5 py-3 md:border-b">
                        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", tone)}><Icon aria-hidden className="h-[1.1rem] w-[1.1rem]" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.title}</span><span className="block truncate text-xs text-muted-foreground">{a.by}</span></span>
                        <time dateTime={a.at} className="shrink-0 text-xs text-muted-foreground">{new Date(a.at).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          )}
        </div>
      );
    }
  } else {
    const { data, error } = await supabase.rpc("role_dashboard", { p_est: est.id, p_role: current.role });
    if (error || !data) body = <Panel title={current.label}><p className="text-sm text-destructive">Le tableau de bord n’a pas pu être calculé : {error?.message}</p></Panel>;
    else {
      const d = data as RoleBoard;
      body = (
        <div className="space-y-6">
          {d.kpis.length > 0 && <KpiBand items={d.kpis} />}
          {d.charts.length > 0 && <ChartGrid charts={d.charts} />}
          {d.lists.length > 0 && (
            <div className={cn("grid gap-6", d.lists.length > 1 && "lg:grid-cols-2", d.lists.length > 2 && "xl:grid-cols-3")}>
              {d.lists.map((l) => (
                <Panel key={l.title} title={l.title} flush actions={l.href ? <Link href={l.href} className="text-sm font-semibold text-primary hover:underline">Tout voir</Link> : undefined}>
                  <RowList rows={l.rows} empty={l.empty} />
                </Panel>
              ))}
            </div>
          )}
        </div>
      );
    }
  }

  return (
    <>
      <ErpHeader
        eyebrow={current ? `Tableau de bord · ${current.label}` : "Tableau de bord"}
        title={`Bonjour ${first}`}
        description={<span className="first-letter:uppercase">{longDay()} · {est.name}{est.year ? ` · année ${est.year.label}` : ""}</span>}
      >
        {boards.length > 1 && (
          <nav aria-label="Tableaux de bord" className="no-scrollbar relative -mx-4 -mb-1 mt-5 flex gap-1.5 overflow-x-auto border-t px-4 pt-4 sm:mx-0 sm:mt-6 sm:px-0">
            {boards.map((b) => (
              <Link key={b.role} href={b.role === own?.role ? "/erp" : `/erp?vue=${b.role}`} scroll={false} aria-current={b.role === current?.role ? "page" : undefined}
                className={cn("relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200",
                  b.role === current?.role ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-soft" : "border bg-background text-muted-foreground hover:-translate-y-px hover:border-primary/40 hover:text-foreground")}>
                {b.label}
              </Link>
            ))}
          </nav>
        )}
      </ErpHeader>
      {refus && <p role="alert" className="mb-4 rounded-md border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm">Cet écran n’est pas ouvert à votre rôle ({est.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ")}). Demandez l’accès à l’administrateur de l’établissement.</p>}
      {body}
      <OnlineCoursesPanel className="mt-6" />
    </>
  );
}
