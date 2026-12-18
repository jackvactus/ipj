import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Bus,
  Check,
  Code2,
  Database,
  GraduationCap,
  HeartPulse,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Kente } from "@/components/erp/kente";
import { LogoMark } from "@/components/erp/logo";
import { LazyHero3D } from "@/components/erp/three-lazy";
import { GnosisRolesPreview } from "@/components/marketing/gnosis-roles-preview";
import { Counter, Reveal } from "@/components/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { MODULES } from "@/lib/erp/modules";
import { plural } from "@/lib/format";
import { getPublicProgram, programStats } from "@/lib/public-program";

export const dynamic = "force-dynamic";

const PILLARS = [
  {
    group: "Scolarité",
    icon: GraduationCap,
    title: "Scolarité, classes et pédagogie",
    description: "Des admissions au bulletin publié : élèves, familles, emplois du temps automatiques, feuilles d’appel et conseils de classe.",
  },
  {
    group: "Gestion",
    icon: Banknote,
    title: "Finances FCFA, RH et paie",
    description: "Échéanciers, caisse du jour, reçus numérotés, relances d’impayés, comptabilité générale, contrats du personnel et campagnes de paie.",
  },
  {
    group: "Vie de l'école",
    icon: HeartPulse,
    title: "Vie scolaire, infirmerie et bibliothèque",
    description: "Suivi du comportement, convocations, passages à l’infirmerie, vaccinations et prêts d’ouvrages avec codes-barres.",
  },
  {
    group: "Services",
    icon: Bus,
    title: "Cantine, transport, internat et stocks",
    description: "Lignes de bus, menus et abonnements cantine, attribution des lits d’internat, inventaire des biens et bons de commande.",
  },
  {
    group: "Relations",
    icon: Smartphone,
    title: "Communication, documents et sécurité",
    description: "Circulaires, sondages, rendez-vous parents, attestations vérifiables, clubs, anciens élèves et contrôle des accès.",
  },
  {
    group: "Administration",
    icon: ShieldCheck,
    title: "Rôles, multi-campus et audit",
    description: "Matrice de permissions fine par module, invitations par code, isolation stricte des données et journal d’audit horodaté.",
  },
];

const FIELD_POINTS = [
  {
    title: "Pensé pour la zone UEMOA",
    text: "Montants en FCFA (XOF), cycles maternelle à supérieur, barèmes sur 20, trimestres ou semestres et suivi Mobile Money.",
  },
  {
    title: "Sécurité appliquée dans la base",
    text: "Chaque établissement est isolé par règles RLS PostgreSQL : aucune fuite entre campus, chaque action sensible est journalisée.",
  },
  {
    title: "Rapide sur mobile comme au bureau",
    text: "L’appel se fait depuis un smartphone en classe ; la comptabilité et les bulletins s’éditent confortablement sur grand écran.",
  },
  {
    title: "Données maîtrisées à 100 %",
    text: "Exports CSV instantanés, archivage sans perte et outil de réinitialisation contrôlée réservé à l’administrateur.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Créez votre établissement",
    text: "Choisissez votre cycle (primaire, collège, lycée ou supérieur), vos classes et vos frais de scolarité en trois écrans.",
  },
  {
    num: "02",
    title: "Invitez votre équipe par code",
    text: "Générez un code GN-XXXX-XXXX par rôle (comptable, surveillant, enseignant, parent) et envoyez-le sur WhatsApp.",
  },
  {
    num: "03",
    title: "Pilotez dès le premier jour",
    text: "Faites l’appel, encaissez la scolarité, générez les emplois du temps et suivez les indicateurs en temps réel.",
  },
];

const FAQ = [
  {
    q: "Quels types d’établissements peuvent utiliser GNOSIS ?",
    a: "GNOSIS s’adapte à la maternelle, au primaire, au collège, au lycée, aux centres de formation professionnelle et à l’enseignement supérieur. Les modules inutiles (internat, transport, cantine…) peuvent être activés ou désactivés à tout moment dans les paramètres.",
  },
  {
    q: "Peut-on gérer plusieurs sites ou plusieurs écoles sur un même compte ?",
    a: "Oui. GNOSIS est nativement multi-établissements et multi-sites : un fondateur ou un comptable peut basculer d’un établissement à l’autre en un clic, tout en gardant des bases strictement isolées.",
  },
  {
    q: "Comment les enseignants et les parents accèdent-ils à leur espace ?",
    a: "Depuis Administration → Comptes et invitations, vous générez un code unique (ex. GN-4821-9310) associé à un rôle ou à un enfant. La personne saisit ce code sur la page Démarrage et obtient immédiatement son accès sécurisé.",
  },
  {
    q: "Les paiements en FCFA et Mobile Money sont-ils pris en charge ?",
    a: "Oui. La caisse enregistre les règlements en espèces, Mobile Money (TMoney, Flooz…), virement bancaire, chèque ou carte, délivre un reçu numéroté et met à jour le solde de l’élève ainsi que le journal comptable.",
  },
  {
    q: "Que contient la plateforme de formation en ligne intégrée ?",
    a: "En complément de l’ERP, GNOSIS intègre un espace d’apprentissage interactif complet (cours d’algorithmique, langage C et SQL avec bac à sable exécutable et attestations vérifiables en ligne).",
  },
  {
    q: "Puis-je tester librement avant de déployer pour toute mon école ?",
    a: "Oui. Chaque nouvel établissement démarre avec 30 jours d’essai complets. Vous pouvez charger des données d’essai puis les purger proprement dans Paramètres → Données et réinitialisation avant la rentrée.",
  },
];

export default async function HomePage() {
  const program = await getPublicProgram();
  const stats = program ? programStats(program) : null;

  return (
    <>
      {/* Hero plein cadre avec scène 3D GNOSIS */}
      <section className="ink-texture relative isolate overflow-hidden bg-ink text-ink-foreground">
        <div className="container relative z-10 grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.08fr_0.92fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.22em] text-highlight">
              <Sparkles aria-hidden className="h-3.5 w-3.5" />
              INOV AFRIK · Smart School ERP · UEMOA
            </p>
            <h1 className="mt-5 font-display text-[2.45rem] font-extrabold leading-[1.03] [font-stretch:110%] sm:text-5xl lg:text-[3.75rem]">
              L’école tenue d’une seule main, de l’inscription au bulletin.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-foreground/80 sm:text-lg">
              GNOSIS réunit la scolarité, les présences, les notes, les finances en FCFA, les ressources humaines et les
              portails parents-élèves dans un outil conçu pour la réalité des établissements d’Afrique de l’Ouest.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" variant="warm">
                <Link href="/demarrage?choix=ecole">
                  Créer mon établissement <ArrowRight aria-hidden className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline-light">
                <Link href="/connexion">Se connecter</Link>
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-foreground/75">
              <Link href="/demarrage" className="inline-flex items-center gap-1.5 font-semibold text-highlight hover:underline">
                <KeyRound aria-hidden className="h-4 w-4" /> J’ai un code d’invitation
              </Link>
              <Link href="/#portails" className="inline-flex items-center gap-1.5 font-semibold hover:text-ink-foreground hover:underline">
                Explorer les tableaux de bord <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Scène 3D interactive : symbole GNOSIS extrudé + nappe kente */}
          <div className="relative h-[340px] sm:h-[420px] lg:h-[460px]">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 grid place-items-center opacity-15"
            >
              <LogoMark tone="clair" className="h-44 w-auto" />
            </div>
            <LazyHero3D className="relative h-full w-full" />
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-ink/75 px-4 py-2.5 text-xs backdrop-blur-md">
              <span className="font-mono uppercase tracking-wider text-highlight">Learn · Manage · Excel</span>
              <span className="text-ink-foreground/75">Bougez le curseur pour incliner l’emblème</span>
            </div>
          </div>
        </div>

        {/* Bandeau de chiffres clés */}
        <div className="border-t border-white/10 bg-ink-soft/45">
          <dl className="container grid grid-cols-2 gap-y-6 py-7 lg:grid-cols-4">
            {[
              { value: MODULES.length, suffix: "", label: "modules ERP intégrés" },
              { value: 12, suffix: "", label: "tableaux de bord par rôle" },
              { value: 100, suffix: " %", label: "isolé par établissement (RLS)" },
              { value: 30, suffix: " j", label: "d’essai gratuit sans carte" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col-reverse items-start border-l border-white/10 pl-4 first:border-l-0 first:pl-0 sm:pl-6">
                <dt className="text-xs font-medium text-ink-foreground/70 sm:text-sm">{item.label}</dt>
                <dd className="font-display text-3xl font-extrabold tabular-nums text-white sm:text-4xl">
                  <Counter value={item.value} />
                  <span className="text-highlight">{item.suffix}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <Kente seed="accueil-hero" height={8} />
      </section>

      {/* Ancrage terrain : photographies scolaires authentiques */}
      <section className="container py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
          <Reveal className="grid grid-cols-12 gap-4">
            <div className="relative col-span-12 aspect-[16/10] overflow-hidden rounded-2xl bg-muted shadow-lift">
              <Photo name="classe-table" priority sizes="(min-width: 1024px) 48vw, 100vw" />
            </div>
            <div className="relative col-span-7 aspect-[4/3] overflow-hidden rounded-2xl bg-muted shadow-soft">
              <Photo name="uniformes-sourire" sizes="(min-width: 1024px) 28vw, 58vw" />
            </div>
            <div className="relative col-span-5 aspect-[4/3] overflow-hidden rounded-2xl bg-muted shadow-soft">
              <Photo name="eleve-ordinateur" sizes="(min-width: 1024px) 20vw, 42vw" />
            </div>
          </Reveal>

          <Reveal delay={100}>
            <p className="eyebrow">Conçu pour le terrain</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
              Moins de cahiers dispersés, plus de temps pour les élèves.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Fini les feuilles de notes recopiées trois fois, les reçus papier égarés et les parents informés trop tard.
              GNOSIS relie chaque service de l’école autour d’une seule vérité, fiable et vérifiable.
            </p>
            <ul className="mt-7 space-y-4">
              {FIELD_POINTS.map((point) => (
                <li key={point.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                    <Check aria-hidden className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block font-bold text-foreground">{point.title}</span>
                    <span className="text-sm text-muted-foreground">{point.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Aperçu interactif des tableaux de bord par rôle */}
      <section id="portails" className="soft-texture scroll-mt-20 border-y bg-card/70 py-20 lg:py-24">
        <div className="container">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow">Tableaux de bord par rôle</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
                Un espace sur mesure pour chaque métier de l’école.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Direction, études, secrétariat, caisse, enseignants, infirmerie, bibliothèque, parents et élèves : chacun
                ouvre directement les écrans dont il a besoin.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/demarrage">
                Démarrer maintenant <ArrowRight aria-hidden className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </Reveal>

          <GnosisRolesPreview />
        </div>
      </section>

      {/* Catalogue des 22 modules regroupés par domaine */}
      <section id="domaines" className="container scroll-mt-20 py-20 lg:py-24">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">Couverture fonctionnelle</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
            {MODULES.length} modules actifs, activables à la carte.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Démarrez avec l’essentiel (scolarité, présences, notes, finances), puis activez la paie, la cantine, le
            transport ou l’internat au rythme de votre établissement.
          </p>
        </Reveal>

        <ul className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {PILLARS.map((pillar, i) => {
            const mods = MODULES.filter((m) => m.group === pillar.group);
            return (
              <Reveal as="li" key={pillar.group} delay={(i % 3) * 70} className="surface surface-hover flex flex-col p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <pillar.icon aria-hidden className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold">{pillar.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pillar.description}</p>
                <div className="mt-5 flex flex-wrap gap-1.5 border-t pt-4">
                  {mods.map((mod) => (
                    <span
                      key={mod.code}
                      className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-foreground/85"
                    >
                      {mod.label}
                    </span>
                  ))}
                </div>
              </Reveal>
            );
          })}
        </ul>
      </section>

      {/* Mise en route en 3 étapes */}
      <section className="ink-texture bg-ink py-20 text-ink-foreground">
        <div className="container">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="eyebrow text-highlight">Mise en route rapide</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
                Opérationnel avant la fin de la journée.
              </h2>
            </div>
            <Button asChild size="lg" variant="warm">
              <Link href="/demarrage?choix=ecole">
                Ouvrir mon établissement <ArrowRight aria-hidden className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </Reveal>

          <ol className="mt-12 grid gap-6 lg:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal
                as="li"
                key={step.num}
                delay={i * 80}
                className="rounded-2xl border border-white/10 bg-ink-soft/65 p-7"
              >
                <span className="font-mono text-sm font-bold text-highlight">{step.num}</span>
                <h3 className="mt-3 font-display text-xl font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-foreground/75">{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Passerelle vers la formation en ligne intégrée (LMS) */}
      <section className="container py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow">Formation en ligne intégrée</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
              L’apprentissage numérique directement dans GNOSIS.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Au-delà de la gestion administrative, GNOSIS embarque un véritable environnement de cours interactifs :
              algorithmique, langage C, bases de données et bac à sable SQL exécutable dans le navigateur, suivi des
              progrès et attestations vérifiables.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl border bg-card p-4">
                <Code2 aria-hidden className="h-5 w-5 text-primary" />
                <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                  {stats ? stats.modules : 15}
                </p>
                <p className="text-xs text-muted-foreground">modules de cours</p>
              </div>
              <div className="rounded-xl border bg-card p-4">
                <Database aria-hidden className="h-5 w-5 text-primary" />
                <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                  {stats ? stats.lessons : "120+"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stats ? plural(stats.lessons, "leçon").replace(/^\d+\s*/, "") : "requêtes SQL"}
                </p>
              </div>
              <div className="rounded-xl border bg-card p-4">
                <BadgeCheck aria-hidden className="h-5 w-5 text-highlight" />
                <p className="mt-2 font-display text-2xl font-extrabold">QR</p>
                <p className="text-xs text-muted-foreground">attestations vérifiées</p>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/formation">Découvrir la formation</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/programme">
                  Voir le programme <ArrowRight aria-hidden className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={100} className="grid grid-cols-12 gap-4">
            <div className="relative col-span-7 aspect-[4/5] overflow-hidden rounded-2xl bg-muted shadow-lift">
              <Photo name="laboratoire-sciences" sizes="(min-width: 1024px) 28vw, 58vw" />
            </div>
            <div className="col-span-5 flex flex-col gap-4">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted shadow-soft">
                <Photo name="bureau-direction" sizes="(min-width: 1024px) 20vw, 42vw" />
              </div>
              <div className="flex flex-1 flex-col justify-between rounded-2xl bg-ink p-5 text-ink-foreground shadow-soft">
                <LockKeyhole aria-hidden className="h-6 w-6 text-highlight" />
                <div>
                  <p className="font-display text-base font-bold">Un seul compte sécurisé</p>
                  <p className="mt-1 text-xs text-ink-foreground/70">
                    Connectez-vous une fois pour accéder à l’ERP de votre école et aux parcours en ligne.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Questions fréquentes */}
      <section className="border-t bg-card/60 py-20">
        <div className="container max-w-3xl">
          <Reveal className="text-center">
            <p className="eyebrow">Questions fréquentes</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:106%] sm:text-4xl">
              Les réponses avant de démarrer
            </h2>
          </Reveal>
          <Accordion type="single" collapsible className="surface mt-10 px-5 sm:px-7">
            {FAQ.map((item) => (
              <AccordionItem key={item.q} value={item.q} className="last:border-b-0">
                <AccordionTrigger className="text-left text-base font-bold hover:no-underline sm:text-lg">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Appel final */}
      <section className="container py-20">
        <Reveal className="relative overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-lift">
          <div className="absolute inset-0 opacity-30">
            <Photo name="cahier-regle" alt="" sizes="100vw" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/92 to-ink/45" />
          <div className="relative max-w-2xl px-6 py-14 sm:px-12 sm:py-16">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-highlight">
              GNOSIS · INOV AFRIK
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold [font-stretch:108%] sm:text-5xl">
              Prêt à moderniser votre établissement ?
            </h2>
            <p className="mt-4 text-base text-ink-foreground/80 sm:text-lg">
              Créez votre école en quelques minutes ou connectez-vous directement avec votre compte ou votre code
              d’invitation.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="warm">
                <Link href="/demarrage?choix=ecole">
                  Créer mon établissement <ArrowRight aria-hidden className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline-light">
                <Link href="/connexion">Se connecter</Link>
              </Button>
            </div>
          </div>
          <Kente seed="appel-final" height={7} className="relative" />
        </Reveal>
      </section>
    </>
  );
}
