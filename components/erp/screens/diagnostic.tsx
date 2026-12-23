import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CheckCircle2, Cpu, Database, HardDrive, KeyRound, ServerCog, ShieldCheck, Wrench, XCircle } from "lucide-react";
import { ErpHeader } from "@/components/erp/ui";
import { fullBackupStatus } from "@/lib/backup";
import { requireErp } from "@/lib/erp/context";
import { canEditSite } from "@/lib/site-access";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

type State = "ok" | "warn" | "bad";
type Check = { label: string; state: State; detail: string; fix?: string; href?: string };
type Group = { title: string; icon: React.ElementType; checks: Check[] };

const STATE = {
  ok: { icon: CheckCircle2, tone: "text-success", badge: "bg-success/10 text-success ring-success/25", label: "OK" },
  warn: { icon: AlertTriangle, tone: "text-warning", badge: "bg-warning/10 text-warning ring-warning/30", label: "À surveiller" },
  bad: { icon: XCircle, tone: "text-destructive", badge: "bg-destructive/10 text-destructive ring-destructive/25", label: "À corriger" },
} as const;

/** Fonction ou colonne absente : la migration correspondante n'est pas appliquée. */
const missing = (e: { code?: string; message?: string } | null) => !!e && (["42703", "42883", "PGRST202", "PGRST204"].includes(e.code ?? "") || /does not exist|schema cache|could not find/i.test(e.message ?? ""));

/**
 * Diagnostic : vérifie en direct ce dont GNOSIS a besoin pour fonctionner sans erreur
 * (base, migrations récentes, stockage, sauvegardes, configuration) et dit quoi faire
 * pour chaque point bloquant. Ne montre jamais la valeur d'un secret, seulement sa présence.
 */
export async function DiagnosticScreen() {
  const { est } = await requireErp("establishment.manage");
  const supabase = await createClient();

  const started = Date.now();
  const ping = await supabase.from("establishments").select("id", { count: "exact", head: true }).eq("id", est.id);
  const latency = Date.now() - started;

  const [content, rights, storage, backups, siteEditor, media] = await Promise.all([
    supabase.from("site_settings").select("hero_title, banner_active").limit(1),
    supabase.rpc("can_edit_site"),
    supabase.storage.from("site-branding").list("site", { limit: 1 }),
    supabase.from("audit_logs").select("created_at").eq("establishment_id", est.id).eq("action", "sauvegarde").order("created_at", { ascending: false }).limit(1),
    canEditSite(),
    supabase.from("media_assets").select("id", { count: "exact", head: true }).eq("establishment_id", est.id),
  ]);
  const full = fullBackupStatus();
  const lastBackup = (backups.data as { created_at: string }[] | null)?.[0]?.created_at;
  const backupAge = lastBackup ? Math.floor((Date.now() - new Date(lastBackup).getTime()) / 86_400_000) : null;
  const env = (name: string) => !!process.env[name];

  const groups: Group[] = [
    {
      title: "Base de données", icon: Database, checks: [
        ping.error
          ? { label: "Connexion à la base", state: "bad", detail: `La base ne répond pas : ${ping.error.message}`, fix: "Vérifiez NEXT_PUBLIC_SUPABASE_URL et la clé publique, puis que le projet Supabase n’est pas en pause." }
          : { label: "Connexion à la base", state: latency > 1500 ? "warn" : "ok", detail: `Réponse en ${latency} ms.`, fix: latency > 1500 ? "Réponse lente : vérifiez la région du projet Supabase ou la connexion du serveur." : undefined },
        missing(content.error)
          ? { label: "Migration 022 : contenu du site", state: "bad", detail: "Les colonnes du site (accueil, bandeau, réseaux) sont absentes : la publication du site échoue.", fix: "Lancez npm run db:migrate." }
          : { label: "Migration 022 : contenu du site", state: content.error ? "warn" : "ok", detail: content.error ? content.error.message : "Accueil, bandeau, SEO et réseaux sociaux disponibles." },
        missing(rights.error)
          ? { label: "Migration 023 : droits du site", state: "bad", detail: "L’administrateur de la plateforme ne peut pas encore enregistrer le site.", fix: "Lancez npm run db:migrate." }
          : { label: "Migration 023 : droits du site", state: rights.error ? "warn" : "ok", detail: rights.error ? rights.error.message : rights.data ? "Vous pouvez modifier le site public." : "Appliquée. Le site est réservé à l’administrateur de la plateforme." },
        media.error && (missing(media.error) || /media_assets|relation|42P01/i.test(`${media.error.message} ${media.error.code}`))
          ? { label: "Migration 024 : médiathèque", state: "bad", detail: "La médiathèque n’est pas installée : l’écran Médiathèque reste vide.", fix: "Lancez npm run db:migrate." }
          : { label: "Migration 024 : médiathèque", state: media.error ? "warn" : "ok", detail: media.error ? media.error.message : `Installée · ${media.count ?? 0} fichier${(media.count ?? 0) > 1 ? "s" : ""} dans la médiathèque.` },
      ],
    },
    {
      title: "Stockage et site public", icon: HardDrive, checks: [
        storage.error
          ? { label: "Espace « site-branding »", state: missing(storage.error) || /not found/i.test(storage.error.message) ? "bad" : "warn", detail: `Inaccessible : ${storage.error.message}`, fix: "Appliquez la migration 021 (npm run db:migrate) : elle crée l’espace du logo et des médias." }
          : { label: "Espace « site-branding »", state: "ok", detail: "Logo et médiathèque disponibles." },
        { label: "Gestion du site depuis le tableau de bord", state: siteEditor ? "ok" : "warn", detail: siteEditor ? "Votre compte peut modifier le site vitrine." : "Votre compte n’est pas administrateur de la plateforme : le site vitrine ne vous est pas ouvert.", fix: siteEditor ? undefined : "Si vous gérez GNOSIS, ajoutez votre profil à platform_admins ou lancez npm run db:promote-admin.", href: siteEditor ? "/erp/parametres/site" : undefined },
      ],
    },
    {
      title: "Sauvegardes", icon: ShieldCheck, checks: [
        { label: "Dernière sauvegarde de l’établissement", state: backupAge == null ? "bad" : backupAge > 30 ? "warn" : "ok", detail: backupAge == null ? "Aucune sauvegarde téléchargée." : backupAge === 0 ? "Aujourd’hui." : `Il y a ${backupAge} jour${backupAge > 1 ? "s" : ""}.`, fix: backupAge == null || backupAge > 30 ? "Téléchargez une sauvegarde .sql maintenant." : undefined, href: "/erp/parametres/sauvegardes" },
        full.ok
          ? { label: "Sauvegarde complète (.dump)", state: "ok", detail: full.version ?? "pg_dump disponible." }
          : { label: "Sauvegarde complète (.dump)", state: "warn", detail: full.reason ?? "Indisponible sur ce serveur.", fix: "Sur Vercel, utilisez npm run db:backup depuis votre ordinateur." },
      ],
    },
    {
      title: "Établissement", icon: Wrench, checks: [
        { label: "Année scolaire en cours", state: est.year ? "ok" : "bad", detail: est.year ? `Année ${est.year.label}.` : "Aucune année ouverte : inscriptions, notes et factures sont bloquées.", fix: est.year ? undefined : "Créez l’année scolaire dans Scolarité.", href: "/erp/scolarite" },
        { label: "Modules activés", state: est.modules.length > 2 ? "ok" : "warn", detail: `${est.modules.length} module${est.modules.length > 1 ? "s" : ""} actif${est.modules.length > 1 ? "s" : ""}.`, href: "/erp/parametres/etablissement" },
        { label: "Mode démonstration", state: est.is_demo ? "warn" : "ok", detail: est.is_demo ? "Données fictives : les messages ne partent pas." : "Établissement réel.", fix: est.is_demo ? "Videz les données de démonstration avant la mise en service." : undefined, href: est.is_demo ? "/erp/parametres/donnees" : undefined },
      ],
    },
    {
      title: "Configuration du serveur", icon: KeyRound, checks: [
        { label: "Adresse et clé publique Supabase", state: env("NEXT_PUBLIC_SUPABASE_URL") && env("NEXT_PUBLIC_SUPABASE_ANON_KEY") ? "ok" : "bad", detail: "NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY." },
        { label: "Clé de service", state: env("SUPABASE_SERVICE_ROLE_KEY") ? "ok" : "warn", detail: env("SUPABASE_SERVICE_ROLE_KEY") ? "Configurée (valeur masquée)." : "Absente : certaines tâches d’administration sont indisponibles.", fix: env("SUPABASE_SERVICE_ROLE_KEY") ? undefined : "Ajoutez SUPABASE_SERVICE_ROLE_KEY aux variables du serveur." },
        { label: "Chiffrement des emails", state: env("EMAIL_ENCRYPTION_KEY") ? "ok" : "warn", detail: env("EMAIL_ENCRYPTION_KEY") ? "Configuré (valeur masquée)." : "EMAIL_ENCRYPTION_KEY absente.", fix: env("EMAIL_ENCRYPTION_KEY") ? undefined : "Voir .env.example." },
        { label: "Adresse publique du site", state: env("NEXT_PUBLIC_SITE_URL") || env("VERCEL_PROJECT_PRODUCTION_URL") ? "ok" : "warn", detail: env("NEXT_PUBLIC_SITE_URL") ? "NEXT_PUBLIC_SITE_URL configurée." : env("VERCEL_PROJECT_PRODUCTION_URL") ? "Déduite de Vercel." : "Les liens des emails risquent de pointer vers localhost.", fix: env("NEXT_PUBLIC_SITE_URL") || env("VERCEL_PROJECT_PRODUCTION_URL") ? undefined : "Renseignez NEXT_PUBLIC_SITE_URL." },
      ],
    },
  ];

  const all = groups.flatMap((g) => g.checks);
  const count = { ok: all.filter((c) => c.state === "ok").length, warn: all.filter((c) => c.state === "warn").length, bad: all.filter((c) => c.state === "bad").length };
  const overall: State = count.bad ? "bad" : count.warn ? "warn" : "ok";
  const Overall = STATE[overall].icon;

  return (
    <>
      <ErpHeader eyebrow="Administration · Santé" title="Diagnostic du système"
        description="La plateforme vérifie en direct la base, les migrations, le stockage, les sauvegardes et la configuration, et indique quoi faire pour chaque point bloquant."
        actions={<Link href="/erp/parametres/diagnostic" className="inline-flex h-10 items-center gap-2 rounded-xl border bg-background px-4 text-sm font-bold transition-colors hover:border-primary/40"><ServerCog className="h-4 w-4" aria-hidden />Relancer le diagnostic</Link>} />

      <div className="mb-6 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))]">
        <div className={cn("erp-col flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-soft", overall === "bad" && "border-destructive/40", overall === "warn" && "border-warning/40")}>
          <span className={cn("grid h-14 w-14 shrink-0 place-items-center rounded-2xl", STATE[overall].badge)}><Overall className="h-7 w-7" aria-hidden /></span>
          <div>
            <p className="font-display text-lg font-extrabold">{overall === "ok" ? "Tout fonctionne" : overall === "warn" ? "Fonctionne, avec réserves" : "Action requise"}</p>
            <p className="text-sm text-muted-foreground">{all.length} vérifications · {new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
          </div>
        </div>
        {(["ok", "warn", "bad"] as const).map((k, i) => (
          <div key={k} style={{ ["--i" as string]: i + 1 }} className="erp-col relative overflow-hidden rounded-2xl border bg-card p-5 shadow-soft">
            <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", k === "ok" ? "bg-success" : k === "warn" ? "bg-warning" : "bg-destructive")} />
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{STATE[k].label}</p>
            <p className={cn("mt-1 font-display text-3xl font-extrabold tabular-nums", STATE[k].tone)}>{count[k]}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {groups.map(({ title, icon: Icon, checks }, gi) => (
          <section key={title} style={{ ["--i" as string]: gi }} className="erp-col overflow-hidden rounded-2xl border bg-card shadow-soft" aria-labelledby={`diag-${gi}`}>
            <h2 id={`diag-${gi}`} className="flex items-center gap-2 border-b bg-gradient-to-r from-muted/50 to-transparent px-5 py-3.5 font-bold"><Icon className="h-4 w-4 text-primary" aria-hidden />{title}</h2>
            <ul className="divide-y">
              {checks.map((c) => {
                const S = STATE[c.state];
                const body = (
                  <>
                    <S.icon aria-hidden className={cn("mt-0.5 h-5 w-5 shrink-0", S.tone)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold">{c.label}</span><span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset", S.badge)}>{S.label}</span></span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{c.detail}</span>
                      {c.fix && <span className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs"><Cpu className="mt-px h-3.5 w-3.5 shrink-0 text-primary" aria-hidden /><span>{c.fix}</span></span>}
                    </span>
                    {c.href && <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />}
                  </>
                );
                return <li key={c.label}>{c.href ? <Link href={c.href} className="group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40">{body}</Link> : <div className="flex items-start gap-3 px-5 py-3.5">{body}</div>}</li>;
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
