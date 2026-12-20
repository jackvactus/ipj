import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Building2, Database, FileUp, Globe, HardDriveDownload, KeyRound, Palette, PlugZap, ScrollText, Users } from "lucide-react";
import { BackupPanel, type BackupEntry } from "@/components/erp/backup-panel";
import { requireUser } from "@/lib/auth";
import { fullBackupStatus } from "@/lib/backup";
import { AppearanceControls } from "@/components/erp/appearance-controls";
import { AccountsManager, type Account, type Candidate, type InvitationRow } from "@/components/erp/accounts-manager";
import { ImportWizard } from "@/components/erp/import-wizard";
import { EstablishmentForm } from "@/components/erp/establishment-form";
import { PurgePanel } from "@/components/erp/purge-panel";
import { RolesMatrix, type MatrixModule, type MatrixRole } from "@/components/erp/roles-matrix";
import { ErpHeader } from "@/components/erp/ui";
import { getErpContext, requireErp } from "@/lib/erp/context";
import { MODULES } from "@/lib/erp/modules";
import { createClient } from "@/lib/supabase/server";

const EXTRA_MODULES: Record<string, string> = { analytique: "Tableaux de bord et analyses", integrations: "API et paiements en ligne", parametres: "Administration" };

const SETTINGS_LINKS = [
  { slug: "apparence", title: "Apparence", description: "Palette, thème, taille du texte et animations.", icon: Palette, cap: "settings.manage", tone: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  { slug: "etablissement", title: "Établissement et modules", description: "Coordonnées, identité et modules activés.", icon: Building2, cap: "establishment.manage", tone: "bg-primary/10 text-primary" },
  { slug: "comptes", title: "Comptes et invitations", description: "Accès du personnel, des élèves et des familles.", icon: Users, cap: "settings.manage", tone: "bg-success/10 text-success" },
  { slug: "roles", title: "Rôles et permissions", description: "Contrôlez les accès aux fonctions de l’ERP.", icon: KeyRound, cap: "settings.manage", tone: "bg-highlight/20 text-foreground" },
  { slug: "audit", title: "Journal d’audit", description: "Consultez les opérations sensibles et leur historique.", icon: ScrollText, cap: "audit.view", tone: "bg-warning/10 text-warning" },
  { slug: "integrations", title: "API et paiements en ligne", description: "Gérez les connexions avec vos services externes.", icon: PlugZap, cap: "integrations.manage", tone: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" },
  { slug: "importation", title: "Importation des données", description: "Importez les listes et données de votre établissement.", icon: FileUp, cap: "settings.manage", tone: "bg-orange-500/10 text-orange-700 dark:text-orange-300" },
  { slug: "sauvegardes", title: "Sauvegardes", description: "Téléchargez vos données en .sql et la base complète en .dump.", icon: HardDriveDownload, cap: "establishment.manage", tone: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  { slug: "site", title: "Site public", description: "Logo, page d’accueil, bandeau, médias et messages du site vitrine.", icon: Globe, cap: "site.admin", tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  { slug: "donnees", title: "Données et réinitialisation", description: "Suivez les données et les opérations de réinitialisation.", icon: Database, cap: "establishment.manage", tone: "bg-destructive/10 text-destructive" },
];

export async function SettingsHomeScreen() {
  const { est, staff } = await requireErp();
  if (!staff) redirect("/erp/famille");
  const profile = await requireUser();
  // « site.admin » n'est pas une capacité d'établissement : le site vitrine relève de l'administrateur de la plateforme.
  const links = SETTINGS_LINKS.filter((item) => (item.cap === "site.admin" ? profile.role === "admin" : est.caps.includes(item.cap)));
  return (
    <>
      <ErpHeader eyebrow="Administration · Centre de contrôle" title="Paramètres de l’établissement"
        description="Personnalisez votre espace et pilotez les accès, les modules et les données de l’établissement." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Établissement", value: est.name, hint: est.year?.label ? `Année scolaire ${est.year.label}` : "Configuration générale" },
          { label: "Votre rôle", value: est.roles.length ? est.roles.join(" · ") : "Membre", hint: "Droits appliqués à votre compte" },
          { label: "Modules activés", value: String(est.modules.length), hint: "Fonctions disponibles dans votre espace" },
        ].map((item) => <div key={item.label} className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{item.label}</p><p className="mt-2 truncate text-lg font-extrabold">{item.value}</p><p className="mt-1 text-xs text-muted-foreground">{item.hint}</p></div>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {links.map(({ slug, title, description, icon: Icon, tone }, index) => (
          <Link key={slug} href={`/erp/parametres/${slug}`} style={{ ["--i" as string]: index }} className="stagger group relative flex min-h-40 flex-col rounded-2xl border bg-card p-5 shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift">
            <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}><Icon aria-hidden className="h-5 w-5" /></span>
            <span className="mt-4 flex items-center justify-between gap-2 font-bold"><span>{title}</span><ArrowUpRight aria-hidden className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" /></span>
            <span className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</span>
          </Link>
        ))}
      </div>
      {links.length === 0 && <p className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">Aucun réglage n’est disponible pour votre rôle.</p>}
    </>
  );
}

export async function AppearanceScreen() {
  await requireErp("settings.manage");
  return <><ErpHeader eyebrow="Administration · Personnalisation" title="Apparence" description="Adaptez l’interface de GNOSIS à votre établissement et à vos préférences de lecture." /><AppearanceControls /></>;
}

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
    supabase.from("staff_records").select("person_id, full_name, job_title, person:person_id(profile_id, email)").eq("establishment_id", est.id).is("archived_at", null).order("full_name"),
    supabase.from("student_records").select("person_id, full_name, person:person_id(profile_id, email)").eq("establishment_id", est.id).is("archived_at", null).eq("status", "active").order("full_name").limit(1500),
    supabase.from("guardian_links").select("guardian:guardian_person_id(id, full_name, profile_id, email), student:student_record_id(full_name)").eq("establishment_id", est.id).limit(3000),
    supabase.from("staff_roles").select("code, label").order("position"),
  ]);
  type P = { profile_id: string | null; email: string | null } | null;
  const candidates: Candidate[] = [
    ...((staff ?? []) as unknown as { person_id: string; full_name: string; job_title: string | null; person: P }[]).map((s) => ({ id: s.person_id, name: s.full_name, kind: "personnel" as const, sub: s.job_title ?? "Personnel", email: s.person?.email ?? null, has: !!s.person?.profile_id })),
    ...((students ?? []) as unknown as { person_id: string; full_name: string; person: P }[]).map((s) => ({ id: s.person_id, name: s.full_name, kind: "eleve" as const, sub: "Élève", email: s.person?.email ?? null, has: !!s.person?.profile_id })),
  ];
  const seen = new Set<string>();
  for (const g of (guardians ?? []) as unknown as { guardian: { id: string; full_name: string; profile_id: string | null; email: string | null } | null; student: { full_name: string } | null }[]) {
    if (!g.guardian || seen.has(g.guardian.id)) continue;
    seen.add(g.guardian.id);
    candidates.push({ id: g.guardian.id, name: g.guardian.full_name, kind: "famille", sub: g.student ? `Responsable de ${g.student.full_name}` : "Responsable légal", email: g.guardian.email, has: !!g.guardian.profile_id });
  }
  const invitations: InvitationRow[] = ((invites ?? []) as unknown as (Omit<InvitationRow, "name"> & { person: { full_name: string } | null })[]).map((i) => ({ ...i, name: i.person?.full_name ?? "—" }));
  return (
    <>
      <ErpHeader eyebrow="Admin · Accès" title="Comptes et invitations"
        description="Créez directement un compte (adresse et mot de passe provisoire) ou envoyez un code à usage unique : la personne crée alors elle-même son mot de passe depuis « Démarrage du compte »." />
      <AccountsManager estId={est.id} estName={est.name} accounts={(accounts ?? []) as Account[]} invitations={invitations} candidates={candidates}
        roles={((roleRows ?? []) as { code: string; label: string }[]).filter((r) => r.code !== "support")} admin={can("settings.manage")} canAddStaff={est.modules.includes("rh")} />
    </>
  );
}

export async function EstablishmentScreen() {
  const { est } = await requireErp("establishment.manage");
  const supabase = await createClient();
  const [{ data: row }, { data: mods }] = await Promise.all([
    supabase.from("establishments").select("name, code, kind, motto, address, city, country, phone, email, website, head_name, head_title, brand_color, currency, locale, timezone, reminder_steps, absence_threshold, absence_window_days, library_penalty_per_day, library_max_loans, discount_limit_percent").eq("id", est.id).single(),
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

export async function BackupScreen() {
  const { est } = await requireErp();
  const profile = await requireUser();
  const ctx = await getErpContext();
  const canFull = ctx.platform_admin || profile.role === "admin";
  const supabase = await createClient();
  let query = supabase.from("audit_logs").select("id, created_at, details, actor:actor_id(full_name)").eq("action", "sauvegarde").order("created_at", { ascending: false }).limit(15);
  query = canFull ? query.or(`establishment_id.eq.${est.id},entity_id.in.(complete,comptes)`) : query.eq("establishment_id", est.id);
  const { data } = await query;
  const history: BackupEntry[] = ((data ?? []) as unknown as { id: number; created_at: string; details: { title?: string } | null; actor: { full_name: string } | null }[])
    .map((h) => ({ id: h.id, at: h.created_at, by: h.actor?.full_name ?? "—", title: h.details?.title ?? "Sauvegarde" }));
  return (
    <>
      <ErpHeader eyebrow="Admin · Données" title="Sauvegardes"
        description="Une sauvegarde régulière protège l’établissement contre une erreur de saisie, une suppression ou une panne. Chaque téléchargement est inscrit au journal d’audit." />
      <BackupPanel estCode={est.code} canEstablishment={est.caps.includes("establishment.manage")} canFull={canFull} full={canFull ? fullBackupStatus() : { ok: false }} history={history} />
    </>
  );
}
