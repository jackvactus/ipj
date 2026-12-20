"use client";

import {
  Banknote,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type RolePreview = {
  id: string;
  label: string;
  badge: string;
  headline: string;
  summary: string;
  icon: typeof Building2;
  kpis: { label: string; value: string; hint: string; tone?: "accent" | "warn" }[];
  actions: string[];
  permissions: string[];
};

const ROLES: RolePreview[] = [
  {
    id: "director",
    label: "Direction",
    badge: "Pilotage général",
    headline: "Toute l’école en un coup d’œil, classe par classe.",
    summary:
      "Effectifs, assiduité en relief 3D, recouvrement FCFA, élèves à suivre et dossiers en attente : la direction arbitre sur des chiffres réels, mis à jour à la seconde.",
    icon: Building2,
    kpis: [
      { label: "Élèves inscrits", value: "201", hint: "104 filles · 97 garçons" },
      { label: "Présence (30 j)", value: "94,2 %", hint: "tous cycles confondus" },
      { label: "Recouvrement", value: "86,4 %", hint: "28 450 000 FCFA encaissés", tone: "accent" },
    ],
    actions: [
      "Vue 3D interactive des classes : effectif et taux de présence",
      "Alertes automatiques sur les élèves à risque (absences, notes, impayés)",
      "Arbitrage des candidatures, congés et budgets en un clic",
    ],
    permissions: ["Pilotage BI", "Validation conseils", "Établissement & modules", "Journal d’audit"],
  },
  {
    id: "studies",
    label: "Études & Scolarité",
    badge: "Pédagogie",
    headline: "Emplois du temps sans conflits, bulletins calculés sans ressaisie.",
    summary:
      "Affectations des enseignants, génération automatique d’emploi du temps, suivi des évaluations, conseils de classe et publication sécurisée des bulletins.",
    icon: BookOpen,
    kpis: [
      { label: "Heures placées", value: "208 h", hint: "0 conflit salle / prof" },
      { label: "Évaluations saisies", value: "92 %", hint: "trimestre en cours" },
      { label: "Bulletins prêts", value: "176", hint: "rang et mention calculés", tone: "accent" },
    ],
    actions: [
      "Générateur d’emplois du temps avec gestion des indisponibilités",
      "Validation des notes, moyennes pondérées et rangs automatiques",
      "Dossier élève 360° : inscriptions, absences, sanctions et santé",
    ],
    permissions: ["Structure scolaire", "Emplois du temps", "Validation notes", "Bulletins officiels"],
  },
  {
    id: "finance",
    label: "Comptabilité & Caisse",
    badge: "Finances XOF",
    headline: "Encaissements rapides, reçus numérotés et comptabilité reliée.",
    summary:
      "Échéanciers par niveau, bourses et remises plafonnées, ouverture/clôture de caisse, suivi espèces, virement et Mobile Money, relances d’impayés et écritures automatiques.",
    icon: Banknote,
    kpis: [
      { label: "Caisse du jour", value: "1 285 000 F", hint: "19 reçus émis", tone: "accent" },
      { label: "Impayés échus", value: "4 120 000 F", hint: "24 familles à relancer", tone: "warn" },
      { label: "Balance", value: "Équilibrée", hint: "journal généré en continu" },
    ],
    actions: [
      "Encaissement multi-modes (Espèces, TMoney, Flooz, Virement, Chèque)",
      "Reçus infalsifiables avec numéro séquentiel et code de vérification",
      "Imputation automatique sur les tranches et génération du journal comptable",
    ],
    permissions: ["Caisse & reçus", "Facturation & bourses", "Relances impayés", "Plan comptable & paie"],
  },
  {
    id: "teacher",
    label: "Enseignant",
    badge: "Salle de classe",
    headline: "L’appel en 30 secondes, les notes en un tableau clair.",
    summary:
      "Chaque matin, l’enseignant retrouve ses cours du jour, fait l’appel sur téléphone ou ordinateur, remplit le cahier de textes et saisit ses évaluations sans quitter son espace.",
    icon: ClipboardCheck,
    kpis: [
      { label: "Séances du jour", value: "4 cours", hint: "6e A · 4e B · Tle D" },
      { label: "Appels faits", value: "3 / 4", hint: "2 absences signalées" },
      { label: "Devoirs à noter", value: "1", hint: "clôture vendredi", tone: "accent" },
    ],
    actions: [
      "Feuille d’appel rapide (présent, absent, retard) avec motif immédiat",
      "Saisie des notes en grille avec moyenne de classe calculée en direct",
      "Cahier de textes et devoirs partagés avec les familles",
    ],
    permissions: ["Ma journée", "Appel des classes", "Saisie des notes", "Cahier de textes"],
  },
  {
    id: "family",
    label: "Parents & Élèves",
    badge: "Portail mobile",
    headline: "Bulletins, absences, emploi du temps et scolarité dans la poche.",
    summary:
      "Les parents suivent tous leurs enfants sur un seul compte : absences du jour, justificatifs en ligne, notes publiées, solde des frais de scolarité et demandes de certificats.",
    icon: GraduationCap,
    kpis: [
      { label: "Enfants suivis", value: "2", hint: "3e A · CM2 B" },
      { label: "Assiduité", value: "98 %", hint: "0 absence non justifiée", tone: "accent" },
      { label: "Solde scolarité", value: "À jour", hint: "prochaine tranche : 15 janv." },
    ],
    actions: [
      "Consultation des bulletins, notes et emploi du temps sur smartphone",
      "Envoi de justificatifs d’absence et demande de rendez-vous ou d’attestation",
      "Suivi transparent des factures et reçus de paiement",
    ],
    permissions: ["Portail famille", "Justificatifs en ligne", "Reçus & factures", "Messagerie école"],
  },
  {
    id: "admin",
    label: "Rôles & Sécurité",
    badge: "Gouvernance",
    headline: "Chaque membre voit exactement ce que son poste exige.",
    summary:
      "Matrice fine par module et par action (Voir, Ajouter, Modifier, Archiver, Exporter, Valider), rôles personnalisés, codes d’invitation temporaires et journal d’audit complet.",
    icon: ShieldCheck,
    kpis: [
      { label: "Rôles prêts", value: "15", hint: "+ rôles personnalisés" },
      { label: "Permissions", value: "38", hint: "appliquées en base (RLS)" },
      { label: "Traçabilité", value: "100 %", hint: "journal d’audit horodaté", tone: "accent" },
    ],
    actions: [
      "Invitations par code GN-XXXX-XXXX partageables par WhatsApp en 1 clic",
      "Séparation stricte par établissement (multi-campus / groupe scolaire)",
      "Sauvegardes, exports CSV et réinitialisation contrôlée des données",
    ],
    permissions: ["Matrice des rôles", "Codes d’invitation", "Isolation RLS", "Audit & sauvegardes"],
  },
];

export function GnosisRolesPreview() {
  const [activeId, setActiveId] = useState(ROLES[0].id);
  const current = ROLES.find((r) => r.id === activeId) ?? ROLES[0];
  const Icon = current.icon;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div role="tablist" aria-label="Rôles GNOSIS" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible lg:pb-0">
        {ROLES.map((role) => {
          const RoleIcon = role.icon;
          const active = role.id === current.id;
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveId(role.id)}
              className={cn(
                "flex shrink-0 snap-start items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-300 sm:px-4 sm:py-3 lg:hover:translate-x-1",
                active
                  ? "border-primary bg-ink text-ink-foreground shadow-soft"
                  : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/50",
              )}
            >
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                  active ? "bg-highlight text-highlight-foreground" : "bg-accent text-accent-foreground",
                )}
              >
                <RoleIcon aria-hidden className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block whitespace-nowrap text-sm font-bold">{role.label}</span>
                <span className={cn("block whitespace-nowrap text-xs", active ? "text-ink-foreground/70" : "text-muted-foreground")}>
                  {role.badge}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" key={current.id} className="animate-scale-in overflow-hidden rounded-2xl border bg-card shadow-soft">
        <div className="border-b bg-muted/35 px-5 py-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-foreground">
              <Icon aria-hidden className="h-3.5 w-3.5" />
              {current.label} · {current.badge}
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Users aria-hidden className="h-3.5 w-3.5" /> Tableau de bord dédié
            </span>
          </div>
          <h3 className="mt-3 font-display text-2xl font-extrabold [font-stretch:106%] sm:text-[1.75rem]">
            {current.headline}
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {current.summary}
          </p>
        </div>

        {/* Bande d'indicateurs fidèle à l'ERP */}
        <dl className="grid border-b bg-background/60 sm:grid-cols-3">
          {current.kpis.map((kpi, idx) => (
            <div
              key={kpi.label}
              style={{ ["--i" as string]: idx + 1 }}
              className={cn("stagger flex items-baseline justify-between gap-3 px-5 py-3 sm:block sm:px-6 sm:py-4", idx > 0 && "border-t sm:border-l sm:border-t-0")}
            >
              <dt className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">{kpi.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground sm:hidden">{kpi.hint}</span>
              </dt>
              <dd
                className={cn(
                  "shrink-0 font-display text-xl font-extrabold tabular-nums tracking-tight sm:mt-1 sm:text-2xl",
                  kpi.tone === "accent" && "text-primary",
                  kpi.tone === "warn" && "text-destructive",
                )}
              >
                {kpi.value}
                <span className="mt-0.5 hidden font-sans text-xs font-normal tracking-normal text-muted-foreground sm:block">{kpi.hint}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-6 px-5 py-6 sm:grid-cols-[1.3fr_0.9fr] sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Opérations clés au quotidien</p>
            <ul className="mt-3 space-y-2.5">
              {current.actions.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border bg-muted/30 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Droits inclus par défaut</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {current.permissions.map((perm) => (
                <span
                  key={perm}
                  className="inline-flex items-center rounded-md border bg-card px-2.5 py-1 text-xs font-semibold text-foreground"
                >
                  {perm}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Personnalisable par établissement dans <span className="font-semibold text-foreground">Administration → Rôles et permissions</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
