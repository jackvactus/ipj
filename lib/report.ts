import { escapeHtml } from "@/lib/email-layout";

export type ActivityTotals = {
  signups: number;
  learners: number;
  lessons: number;
  exercises: number;
  attempts: number;
  pass_rate: number | null;
  average_score: number | null;
  certificates: number;
  contact_messages: number;
  direct_messages: number;
};

export type ActivityReport = {
  days: number;
  from: string;
  to: string;
  current: ActivityTotals;
  previous: ActivityTotals;
  by_day: { day: string; learners: number; lessons: number }[];
  modules: { title: string; lessons: number }[];
  top_students: { id: string; name: string; actions: number }[];
};

type Metric = { key: keyof ActivityTotals; label: string; percent?: boolean };

export const REPORT_METRICS: Metric[] = [
  { key: "signups", label: "Nouveaux étudiants" },
  { key: "learners", label: "Étudiants actifs" },
  { key: "lessons", label: "Leçons terminées" },
  { key: "exercises", label: "Exercices réalisés" },
  { key: "attempts", label: "Évaluations passées" },
  { key: "pass_rate", label: "Taux de réussite", percent: true },
  { key: "average_score", label: "Note moyenne", percent: true },
  { key: "certificates", label: "Attestations délivrées" },
  { key: "contact_messages", label: "Messages de contact" },
  { key: "direct_messages", label: "Messages internes" },
];

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export type ReportRow = { key: string; label: string; value: string; delta: string | null; trend: "up" | "down" | "flat" | null };

/** Chaque indicateur, avec son évolution par rapport à la période précédente. */
export function reportRows(report: ActivityReport): ReportRow[] {
  return REPORT_METRICS.map(({ key, label, percent }) => {
    const current = report.current[key];
    const previous = report.previous[key];
    const unit = percent ? " %" : "";
    const value = current === null ? "—" : `${number.format(Number(current))}${unit}`;
    if (current === null || previous === null) return { key, label, value, delta: null, trend: null };
    const change = Number(current) - Number(previous);
    const trend = change > 0 ? "up" : change < 0 ? "down" : "flat";
    const delta = change === 0 ? "Stable" : `${change > 0 ? "+" : "−"}${number.format(Math.abs(change))}${percent ? " pts" : ""}`;
    return { key, label, value, delta, trend };
  });
}

/** Le rapport pour un email : un tableau simple, lisible dans toutes les messageries. */
export function reportEmailHtml(report: ActivityReport) {
  const cell = "padding:9px 0;border-bottom:1px solid #dde6ee;font-size:15px;line-height:21px;";
  const rows = reportRows(report)
    .map((r) => `<tr><td style="${cell}color:#1c2d35;">${escapeHtml(r.label)}</td><td align="right" style="${cell}color:#1c2d35;font-weight:700;">${escapeHtml(r.value)}</td><td align="right" width="90" style="${cell}color:#5b6b73;">${escapeHtml(r.delta ?? "")}</td></tr>`)
    .join("");
  const modules = report.modules.length
    ? `<p style="margin:24px 0 8px 0;font-size:16px;font-weight:700;color:#085e90;">Modules les plus suivis</p><ul style="margin:0;padding-left:20px;font-size:15px;line-height:24px;color:#1c2d35;">${report.modules
        .slice(0, 5)
        .map((m) => `<li>${escapeHtml(m.title)} : ${m.lessons}</li>`)
        .join("")}</ul>`
    : "";
  return `<p style="margin:0 0 14px 0;font-size:15px;line-height:23px;color:#5b6b73;">Sur les ${report.days} derniers jours, comparés à la période précédente.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>${modules}`;
}
