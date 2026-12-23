import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ErpShell, type ShellGroup, type ShellNotice } from "@/components/erp/erp-shell";
import type { SearchEntry } from "@/components/student/command-palette";
import { requireUser } from "@/lib/auth";
import { activeEstablishment, getErpContext } from "@/lib/erp/context";
import { MODULES, ROLE_LABELS, moduleVisible, pageHref, pageVisible } from "@/lib/erp/modules";
import { canEditSite } from "@/lib/site-access";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: { default: "Tableau de bord", template: "%s | IPJ" }, robots: { index: false } };

/** Ce qui attend une décision, d'après les droits de la personne. Compté en parallèle, sans charger les lignes. */
async function notices(estId: string, caps: string[]): Promise<ShellNotice[]> {
  const supabase = await createClient();
  const checks: { cap: string[]; table: string; filter: [string, string[]]; title: string; text: (n: number) => string; href: string }[] = [
    { cap: ["admissions.manage"], table: "applications", filter: ["status", ["submitted", "in_review"]], title: "Candidatures", text: (n) => `${n} dossier${n > 1 ? "s" : ""} à étudier`, href: "/erp/admissions" },
    { cap: ["attendance.correct"], table: "absence_justifications", filter: ["status", ["submitted"]], title: "Justificatifs d'absence", text: (n) => `${n} à examiner`, href: "/erp/presences/justificatifs" },
    { cap: ["grades.validate"], table: "grade_items", filter: ["status", ["closed"]], title: "Notes à valider", text: (n) => `${n} évaluation${n > 1 ? "s" : ""} clôturée${n > 1 ? "s" : ""}`, href: "/erp/notes" },
    { cap: ["finance.collect", "finance.accounting"], table: "payments", filter: ["status", ["pending"]], title: "Paiements en attente", text: (n) => `${n} à confirmer`, href: "/erp/finances/paiements" },
    { cap: ["hr.manage"], table: "leave_requests", filter: ["status", ["submitted"]], title: "Demandes de congé", text: (n) => `${n} en attente`, href: "/erp/rh/conges" },
    { cap: ["documents.issue"], table: "document_requests", filter: ["status", ["requested"]], title: "Demandes de documents", text: (n) => `${n} des familles`, href: "/erp/documents/demandes" },
    { cap: ["communications.send"], table: "appointments", filter: ["status", ["requested"]], title: "Rendez-vous demandés", text: (n) => `${n} à confirmer`, href: "/erp/communication/rendez-vous" },
  ];
  const wanted = checks.filter((c) => c.cap.some((x) => caps.includes(x)));
  const counts = await Promise.all(wanted.map(async (c) => {
    const { count } = await supabase.from(c.table).select("id", { count: "exact", head: true }).eq("establishment_id", estId).in(c.filter[0], c.filter[1]);
    return count ?? 0;
  }));
  return wanted.flatMap((c, i) => (counts[i] > 0 ? [{ id: c.table, title: c.title, text: c.text(counts[i]), href: c.href }] : []));
}

export default async function ErpLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser();
  const ctx = await getErpContext();
  const est = await activeEstablishment(ctx);
  if (!est) redirect(ctx.platform_admin ? "/plateforme" : "/demarrage");
  const staff = est.roles.length > 0;

  const groups: ShellGroup[] = [];
  const search: SearchEntry[] = [];
  if (staff) {
    groups.push({ title: "Tableau de bord", icon: "dashboard", section: "", links: [{ href: "/erp", label: "Tableau de bord", exact: true }] });
    if (est.roles.includes("teacher") || est.staff_id) {
      if (est.roles.includes("teacher")) groups.push({ title: "Ma journée", icon: "teacher", section: "", links: [{ href: "/erp/enseignant", label: "Ma journée" }] });
    }
    for (const m of MODULES) {
      if (!moduleVisible(m, est.caps, est.modules)) continue;
      const links = m.pages.filter((p) => pageVisible(p, m, est.caps)).map((p) => ({ href: pageHref(m.code, p.slug), label: p.label, exact: p.slug === "" }));
      if (links.length === 0) continue;
      groups.push({ title: m.label, icon: m.icon, section: m.group, links });
      links.forEach((l) => search.push({ label: l.label, hint: m.label, href: l.href, kind: "page" }));
    }
  }
  // Le site vitrine relève de l'administrateur de la plateforme (RLS can_edit_site sur site_settings).
  if (staff && (await canEditSite())) {
    const link = { href: "/erp/parametres/site", label: "Site public" };
    const admin = groups.find((g) => g.icon === "settings");
    if (admin) admin.links.push(link);
    else groups.push({ title: "Administration", icon: "settings", section: "Administration", links: [link] });
    search.push({ label: "Site public", hint: "Logo, page d’accueil, bandeau, médias, messages", href: link.href, kind: "page" });
  }
  if (est.students.length > 0) {
    groups.push({ title: est.students.some((s) => s.self) && est.students.length === 1 ? "Mon espace" : "Ma famille", icon: "family", section: staff ? "Famille" : "", links: [{ href: "/erp/famille", label: "Suivi scolaire" }] });
  }
  search.unshift({ label: "Tableau de bord", hint: "Accueil", href: staff ? "/erp" : "/erp/famille", kind: "page" });

  const role = est.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ") || (est.students.some((s) => s.self) ? "Étudiant" : "Parent");
  const list = staff ? await notices(est.id, est.caps).catch(() => []) : [];

  return (
    <ErpShell
      groups={groups}
      establishments={ctx.establishments.map((e) => ({ id: e.id, name: e.name, code: e.code, city: e.city }))}
      current={{ id: est.id, name: est.name, code: est.code, year: est.year?.label ?? null, currency: est.currency, demo: est.is_demo, trial: est.trial_ends_on }}
      user={{ name: profile.full_name?.trim() || profile.email.split("@")[0], role, email: profile.email }}
      search={search}
      notices={list}
      support={est.support}
    >
      {children}
    </ErpShell>
  );
}
