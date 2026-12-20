import { AccountsManager, type Account, type Candidate, type InvitationRow } from "@/components/erp/accounts-manager";
import { ImportWizard } from "@/components/erp/import-wizard";
import { EstablishmentForm } from "@/components/erp/establishment-form";
import { PurgePanel } from "@/components/erp/purge-panel";
import { RolesMatrix, type MatrixModule, type MatrixRole } from "@/components/erp/roles-matrix";
import { ErpHeader } from "@/components/erp/ui";
import { requireErp } from "@/lib/erp/context";
import { MODULES } from "@/lib/erp/modules";
import { createClient } from "@/lib/supabase/server";

const EXTRA_MODULES: Record<string, string> = { analytique: "Tableaux de bord et analyses", integrations: "API et paiements en ligne", parametres: "Administration" };

export async function RolesScreen() {
  const { est, can } = await requireErp("settings.manage");
  const supabase = await createClient();
  const [{ data: roleRows }, { data: mc }, { data: limits }, { data: accounts }] = await Promise.all([
    supabase.from("staff_roles").select("code, label, description, position, establishment_id").order("position"),
    supabase.from("module_capabilities").select("module, capability, kind, cap:capability(label)"),
    supabase.from("role_limits").select("role, module, action").eq("establishment_id", est.id),
    supabase.rpc("list_accounts", { p_est: est.id }),
  ]);
  const staffRoles = ((roleRows ?? []) as { code: string; label: string; description: string | null; establishment_id: string | null }[]).filter((r) => r.code !== "support");
  const caps = await Promise.all(staffRoles.map((r) => supabase.rpc("role_caps", { p_est: est.id, p_role: r.code }).then((x) => (x.data ?? []) as string[])));
  const members: Record<string, number> = {};
  for (const a of (accounts ?? []) as { roles: { role: string; status: string }[] }[]) for (const r of a.roles) if (r.status === "active") members[r.role] = (members[r.role] ?? 0) + 1;

  const roles: MatrixRole[] = staffRoles.map((r, i) => ({
    code: r.code, label: r.label, description: r.description, system: r.establishment_id === null, members: members[r.code] ?? 0,
    caps: caps[i], limits: ((limits ?? []) as { role: string; module: string; action: string }[]).filter((l) => l.role === r.code).map((l) => `${l.module}:${l.action}`),
  }));
  const rows = (mc ?? []) as unknown as { module: string; capability: string; kind: string; cap: { label: string } | null }[];
  const order = [...MODULES.map((m) => m.code), ...Object.keys(EXTRA_MODULES)];
  const codes = Array.from(new Set(rows.map((r) => r.module))).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  const modules: MatrixModule[] = codes.map((code) => ({
    code, label: MODULES.find((m) => m.code === code)?.label ?? EXTRA_MODULES[code] ?? code,
    base: rows.filter((r) => r.module === code && r.kind === "base").map((r) => ({ code: r.capability, label: r.cap?.label ?? r.capability })),
    valider: rows.filter((r) => r.module === code && r.kind === "valider").map((r) => ({ code: r.capability, label: r.cap?.label ?? r.capability })),
  }));

  return (
    <>
      <ErpHeader eyebrow="Admin · Sécurité" title="Rôles et permissions"
        description="Chaque rôle ouvre des modules et des actions. Les règles sont appliquées par la base de données elle-même : un écran ne peut pas les contourner." />
      <RolesMatrix estId={est.id} roles={roles} modules={modules} canEdit={can("settings.manage")} />
    </>
  );
}

export async function AccountsScreen() {
  const { est, can } = await requireErp("settings.manage");
  const supabase = await createClient();
  const [{ data: accounts }, { data: invites }, { data: staff }, { data: students }, { data: guardians }, { data: roleRows }] = await Promise.all([
    supabase.rpc("list_accounts", { p_est: est.id }),
    supabase.from("invitations").select("id, person_id, role, code_hint, expires_at, used_at, revoked_at, created_at, person:person_id(full_name)").eq("establishment_id", est.id).order("created_at", { ascending: false }).limit(60),
    supabase.from("staff_records").select("person_id, full_name, job_title, person:person_id(profile_id)").eq("establishment_id", est.id).is("archived_at", null).order("full_name"),
    supabase.from("student_records").select("person_id, full_name, person:person_id(profile_id)").eq("establishment_id", est.id).is("archived_at", null).eq("status", "active").order("full_name").limit(1500),
    supabase.from("guardian_links").select("guardian:guardian_person_id(id, full_name, profile_id), student:student_record_id(full_name)").eq("establishment_id", est.id).limit(3000),
    supabase.from("staff_roles").select("code, label").order("position"),
  ]);
  type P = { profile_id: string | null } | null;
  const candidates: Candidate[] = [
    ...((staff ?? []) as unknown as { person_id: string; full_name: string; job_title: string | null; person: P }[]).map((s) => ({ id: s.person_id, name: s.full_name, kind: "personnel" as const, sub: s.job_title ?? "Personnel", has: !!s.person?.profile_id })),
    ...((students ?? []) as unknown as { person_id: string; full_name: string; person: P }[]).map((s) => ({ id: s.person_id, name: s.full_name, kind: "eleve" as const, sub: "Élève", has: !!s.person?.profile_id })),
  ];
  const seen = new Set<string>();
  for (const g of (guardians ?? []) as unknown as { guardian: { id: string; full_name: string; profile_id: string | null } | null; student: { full_name: string } | null }[]) {
    if (!g.guardian || seen.has(g.guardian.id)) continue;
    seen.add(g.guardian.id);
    candidates.push({ id: g.guardian.id, name: g.guardian.full_name, kind: "famille", sub: g.student ? `Responsable de ${g.student.full_name}` : "Responsable légal", has: !!g.guardian.profile_id });
  }
  const invitations: InvitationRow[] = ((invites ?? []) as unknown as (Omit<InvitationRow, "name"> & { person: { full_name: string } | null })[]).map((i) => ({ ...i, name: i.person?.full_name ?? "—" }));
  return (
    <>
      <ErpHeader eyebrow="Admin · Accès" title="Comptes et invitations"
        description="Invitez le personnel et les familles avec un code à usage unique : la personne crée elle-même son mot de passe depuis « Démarrage du compte »." />
      <AccountsManager estId={est.id} estName={est.name} accounts={(accounts ?? []) as Account[]} invitations={invitations} candidates={candidates}
        roles={((roleRows ?? []) as { code: string; label: string }[]).filter((r) => r.code !== "support")} admin={can("settings.manage")} />
    </>
  );
}

export async function EstablishmentScreen() {
  const { est } = await requireErp("establishment.manage");
  const supabase = await createClient();
  const [{ data: row }, { data: mods }] = await Promise.all([
    supabase.from("establishments").select("name, code, kind, motto, address, city, phone, email, head_name, head_title, absence_threshold, library_penalty_per_day, discount_limit_percent").eq("id", est.id).single(),
    supabase.from("establishment_modules").select("module, enabled, erp_modules(label, phase, position)").eq("establishment_id", est.id),
  ]);
  const modules = ((mods ?? []) as unknown as { module: string; enabled: boolean; erp_modules: { label: string; phase: number; position: number } | null }[])
    .filter((m) => m.module !== "lms" && m.module !== "ia")
    .sort((a, b) => (a.erp_modules?.position ?? 0) - (b.erp_modules?.position ?? 0))
    .map((m) => ({ code: m.module, label: m.erp_modules?.label ?? m.module, enabled: m.enabled }));
  return (
    <>
      <ErpHeader eyebrow="Admin · Établissement" title="Établissement et modules" description="La fiche apparaît sur les bulletins, reçus et attestations. Un module désactivé disparaît des menus sans perdre ses données." />
      <EstablishmentForm values={(row ?? {}) as Record<string, string | number | null>} modules={modules} />
    </>
  );
}

const COUNTS: [string, string][] = [
  ["student_records", "Élèves"], ["persons", "Personnes"], ["enrollments", "Inscriptions"], ["grade_entries", "Notes saisies"], ["report_cards", "Bulletins"],
  ["attendance_entries", "Lignes d’appel"], ["invoices", "Factures"], ["payments", "Paiements"], ["journal_entries", "Écritures"],
];

export async function DataScreen() {
  const { est } = await requireErp("establishment.manage");
  const supabase = await createClient();
  const counts = await Promise.all(COUNTS.map(async ([table, label]) => {
    const { count } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("establishment_id", est.id);
    return { label, n: count ?? 0 };
  }));
  return (
    <>
      <ErpHeader eyebrow="Admin · Données" title="Données et réinitialisation" description="Videz l’établissement pour quitter la démonstration ou repartir de zéro. L’opération est tracée dans le journal d’audit." />
      <PurgePanel estId={est.id} code={est.code} name={est.name} admin={est.roles.includes("admin")} counts={counts} />
    </>
  );
}

export async function ImportScreen() {
  const { est } = await requireErp();
  return (
    <>
      <ErpHeader eyebrow="Admin · Données" title="Importation des données"
        description="Chargez un fichier CSV, Excel, JSON ou un export SQL : GNOSIS associe les colonnes, vérifie chaque ligne et n'insère que les lignes valides dans la table choisie." />
      <ImportWizard caps={est.caps} />
    </>
  );
}
