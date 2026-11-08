import {
  ArrowRight, Award, BadgeCheck, BookOpen, Braces, Check, ClipboardCheck, Code2, Compass, Cpu, Database, GitBranch, GraduationCap, Lightbulb,
  Network, Repeat, ShieldCheck, Sigma, Sparkles, Table2, UsersRound, Workflow,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CircuitLines } from "@/components/circuit-lines";
import { HomeDemo } from "@/components/marketing/home-demo";
import { ModuleCard } from "@/components/marketing/module-card";
import { Counter, Reveal } from "@/components/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { formatDuration, plural } from "@/lib/format";
import { getPublicProgram, programStats } from "@/lib/public-program";
import { SCHOOL } from "@/lib/school";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

const AUDIENCE = [
  "Vous êtes en première année de licence ou de cycle ingénieur, et l'algorithmique figure à votre programme.",
  "Vous voulez comprendre ce que fait un programme, pas seulement le recopier.",
  "Vous préparez un examen d'algorithmique, de langage C ou de bases de données.",
  "Vous enseignez ces matières et cherchez un parcours complet, corrigé et suivi.",
];

const SKILLS = [
  { icon: Cpu, title: "Comprendre la machine", text: "L'histoire de l'informatique, le modèle de von Neumann, la mémoire, le processeur et les logiciels." },
  { icon: Workflow, title: "Écrire un algorithme", text: "Les données, le résultat, la méthode ; le pseudo-code, les organigrammes et la trace." },
  { icon: Code2, title: "Programmer en C", text: "Le préprocesseur, les types, les opérateurs, scanf, printf, la compilation avec gcc." },
  { icon: GitBranch, title: "Choisir et répéter", text: "if, else, switch, while, do … while, for, break et continue ; PGCD, factorielle, nombres premiers." },
  { icon: Braces, title: "Structurer les données", text: "Tableaux, matrices, chaînes de caractères, énumérations, structures et unions." },
  { icon: Table2, title: "Le modèle relationnel", text: "Tables, attributs, clés primaires et étrangères, contraintes d'intégrité." },
  { icon: Sigma, title: "L'algèbre relationnelle", text: "Sélection, projection, jointure, union, intersection et différence." },
  { icon: Database, title: "Interroger en SQL", text: "SELECT, WHERE, ORDER BY, jointures, sous-requêtes, GROUP BY et HAVING." },
  { icon: Network, title: "Concevoir une base", text: "Le modèle entité-association, Merise, Chen, UML, et la traduction en tables." },
];

const JOURNEY = [
  { icon: BookOpen, title: "Découvrir", text: "Des leçons fidèles aux supports, illustrées de schémas animés." },
  { icon: Lightbulb, title: "Comprendre", text: "Des traces pas à pas, des définitions et les erreurs à éviter." },
  { icon: Code2, title: "Pratiquer", text: "Du code commenté, des exercices corrigés et un bac à sable SQL." },
  { icon: ClipboardCheck, title: "Vérifier", text: "Des questions de compréhension et des QCM d'entraînement illimités." },
  { icon: Award, title: "Valider", text: "Une évaluation par module, un examen final et votre attestation." },
];

const SPACES = [
  {
    icon: GraduationCap,
    title: "Espace étudiant",
    text: "Tout pour apprendre à votre rythme.",
    items: ["Reprise de la lecture là où vous étiez", "Progression par module", "Résultats et corrections détaillées", "Attestation à imprimer"],
  },
  {
    icon: UsersRound,
    title: "Espace enseignant",
    text: "Un suivi précis de chaque étudiant.",
    items: ["Étudiants en difficulté signalés", "Notions les moins bien comprises", "Résultats filtrables et exportables", "Fiche détaillée par étudiant"],
  },
  {
    icon: ShieldCheck,
    title: "Espace administrateur",
    text: "La maîtrise complète de la plateforme.",
    items: ["Comptes, rôles et permissions", "Édition des cours et des évaluations", "Bibliothèque de ressources", "Statistiques et journal d'opérations"],
  },
];

const PEDAGOGY = [
  { icon: BookOpen, title: "Deux supports repris en entier", text: "Le polycopié d'algorithmique et le cours de bases de données, section par section, avec leurs pages d'origine." },
  { icon: Sparkles, title: "Des erreurs corrigées, en toute transparence", text: "Chaque coquille du support est rectifiée dans un encadré « Correction », à côté du texte d'origine." },
  { icon: Repeat, title: "Tout se teste", text: "Plus de 120 requêtes SQL exécutables et 16 algorithmes à suivre pas à pas, vérifiés automatiquement." },
  { icon: Compass, title: "Lisible partout", text: "Une police conçue pour la lisibilité, un mode sombre, et des leçons qui s'adaptent au téléphone." },
];

export default async function HomePage() {
  const program = await getPublicProgram();
  const stats = program ? programStats(program) : null;

  const faq = [
    { q: "Faut-il déjà savoir programmer ?", a: "Non. La formation part de zéro : la notion d'algorithme, puis sa traduction en langage C. Il suffit de savoir utiliser un ordinateur et de maîtriser les mathématiques du lycée." },
    {
      q: "Combien de temps faut-il pour suivre la formation ?",
      a: stats
        ? `Comptez environ ${formatDuration(stats.minutes)} de lecture, auxquelles s'ajoute le temps de pratique. Vous avancez à votre rythme : il n'y a aucune échéance.`
        : "Vous avancez à votre rythme : il n'y a aucune échéance.",
    },
    { q: "De quoi ai-je besoin ?", a: "D'un navigateur et d'une adresse email pour créer votre compte. Les requêtes SQL s'exécutent directement dans la page, sans rien installer. Pour compiler vos programmes C, un compilateur gratuit suffit : Dev-C++ sous Windows ou gcc sous Linux." },
    { q: "Puis-je m'arrêter et reprendre plus tard ?", a: "Oui. Votre position dans chaque leçon est enregistrée automatiquement. Une leçon n'est marquée comme terminée que lorsque vous le décidez." },
    { q: "Comment se passent les évaluations ?", a: "Les QCM d'entraînement sont libres et illimités. Chaque module se termine par une évaluation chronométrée, et un examen final porte sur l'ensemble de la formation. La durée, la note requise et le nombre de tentatives sont indiqués avant de commencer." },
    { q: "Comment obtient-on l'attestation ?", a: "Elle est délivrée automatiquement lorsque vous réussissez l'examen final. Vous pouvez l'imprimer, et son code permet à n'importe qui de vérifier son authenticité sur ce site." },
    { q: "Sur quels supports la formation repose-t-elle ?", a: "Sur le polycopié « Algorithmique et Structures de Données I » du Dr Hafida Bouziane (USTO-MB) pour les modules 1 à 9, et sur le cours « Bases de données relationnelles et langage SQL » pour les modules 10 à 15. Les pages d'origine sont indiquées dans chaque leçon, et les supports PDF sont consultables depuis votre espace." },
    { q: "Comment fonctionne le bac à sable SQL ?", a: "Une vraie base SQLite, la base festival.db du cours, s'exécute dans votre navigateur. Chaque requête des leçons a un bouton « Exécuter », et vous pouvez écrire les vôtres. Vos essais ne modifient qu'une copie locale : un bouton rétablit les données d'origine." },
  ];

  return (
    <>
      {/* Accroche */}
      <section className="ink-texture relative isolate overflow-hidden bg-ink text-ink-foreground">
        <CircuitLines className="absolute inset-0 -z-10 h-full w-full text-sky-300/30" />
        <div className="container grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="eyebrow text-highlight">{SITE.organization} · Licence 1</p>
            <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1.05] sm:text-6xl lg:text-[4.1rem]">
              Pensez l&apos;algorithme, écrivez le C, interrogez la base.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-foreground/80 sm:text-xl">
              De la première notion d&apos;algorithme aux requêtes SQL avec jointures et regroupements : une formation complète, fidèle à vos supports de cours, où chaque programme se suit pas à pas et chaque requête s&apos;exécute.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="warm">
                <Link href="/inscription">Commencer la formation <ArrowRight aria-hidden className="ml-2 h-5 w-5" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline-light">
                <Link href="/connexion">Se connecter</Link>
              </Button>
            </div>
            <Link href="/programme" className="mt-6 inline-flex items-center gap-1.5 font-bold text-ink-foreground/80 underline-offset-4 transition-colors hover:text-ink-foreground hover:underline">
              Voir le programme détaillé <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative animate-scale-in [animation-delay:120ms]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink-soft shadow-lift ring-1 ring-ink-foreground/10">
              <Photo name="document-ecran" priority sizes="(min-width: 1024px) 46vw, 100vw" />
            </div>
            {stats && (
              <div className="anim-float absolute -bottom-5 left-3 flex items-center gap-3 rounded-2xl bg-card p-3 pr-5 text-card-foreground shadow-lift sm:-left-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground"><BookOpen aria-hidden className="h-5 w-5" /></span>
                <span><span className="block font-display text-lg font-extrabold leading-tight">{plural(stats.lessons, "leçon")}</span><span className="text-sm text-muted-foreground">algorithmique, C et SQL</span></span>
              </div>
            )}
            <div className="anim-float-slow absolute -top-4 right-3 flex items-center gap-3 rounded-2xl bg-card p-3 pr-5 text-card-foreground shadow-lift sm:-right-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-highlight/15 text-highlight"><BadgeCheck aria-hidden className="h-5 w-5" /></span>
              <span><span className="block font-display text-lg font-extrabold leading-tight">Attestation</span><span className="text-sm text-muted-foreground">vérifiable en ligne</span></span>
            </div>
          </div>
        </div>
      </section>

      {/* Chiffres réels, lus dans la base */}
      {stats && (
        <section aria-label="La formation en chiffres" className="border-b bg-card">
          <dl className="container grid grid-cols-2 gap-y-8 py-10 lg:grid-cols-4">
            {[
              { value: stats.modules, label: "modules progressifs" },
              { value: stats.lessons, label: "leçons interactives" },
              { value: stats.exercises, label: "exercices corrigés" },
              { value: stats.assessments, label: "QCM et évaluations" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col-reverse items-center text-center">
                <dt className="text-muted-foreground">{item.label}</dt>
                <dd className="font-display text-4xl font-extrabold text-primary sm:text-5xl"><Counter value={item.value} /></dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Public */}
      <section className="container grid items-center gap-12 py-20 lg:grid-cols-2">
        <Reveal className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted shadow-lift">
            <Photo name="bureau-livres" sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
          <div className="absolute -bottom-6 -right-2 hidden aspect-[4/3] w-48 overflow-hidden rounded-2xl border-4 border-background shadow-lift sm:block lg:-right-6">
            <Photo name="salle-serveurs" sizes="12rem" />
          </div>
        </Reveal>
        <Reveal delay={100}>
          <p className="eyebrow">Pour qui ?</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Pensée pour les étudiants qui débutent en programmation</h2>
          <p className="mt-4 text-lg text-muted-foreground">Chaque notion est définie, illustrée et appliquée : un algorithme se lit, se trace et se traduit en C ; une table se conçoit, s&apos;interroge et se vérifie.</p>
          <ul className="mt-6 space-y-3">
            {AUDIENCE.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><Check aria-hidden className="h-4 w-4" /></span>
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* Compétences */}
      <section className="soft-texture border-y bg-card/60 py-20">
        <div className="container">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Objectifs</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Ce que vous saurez faire à la fin</h2>
          </Reveal>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SKILLS.map((skill, i) => (
              <Reveal as="li" key={skill.title} delay={(i % 3) * 80} className="surface p-6">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-accent-foreground"><skill.icon aria-hidden className="h-6 w-6" /></span>
                <h3 className="mt-4 text-xl font-bold">{skill.title}</h3>
                <p className="mt-1 text-muted-foreground">{skill.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Parcours */}
      <section className="container py-20">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">Votre parcours</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Cinq étapes, répétées à chaque module</h2>
        </Reveal>
        <ol className="relative mt-12 grid gap-8 md:grid-cols-5 md:gap-5">
          <span aria-hidden className="absolute left-7 top-0 h-full w-px bg-border md:left-0 md:top-7 md:h-px md:w-full" />
          {JOURNEY.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 90} className="relative flex gap-4 md:block">
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-glow"><step.icon aria-hidden className="h-6 w-6" /></span>
              <div className="md:mt-5">
                <p className="text-sm font-bold text-highlight">Étape {i + 1}</p>
                <h3 className="text-xl font-bold">{step.title}</h3>
                <p className="mt-1 text-muted-foreground">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Modules */}
      {program && (
        <section className="border-y bg-card/60 py-20">
          <div className="container">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="eyebrow">Le programme</p>
                <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">{plural(program.modules.length, "module")}, de l&apos;algorithme au SQL</h2>
              </div>
              <Button asChild variant="outline"><Link href="/programme">Programme détaillé</Link></Button>
            </Reveal>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {program.modules.map((m, i) => (
                <Reveal as="li" key={m.slug} delay={(i % 3) * 80}>
                  <ModuleCard module={m} number={i + 1} />
                </Reveal>
              ))}
              <Reveal as="li" delay={160}>
                <Link href="/formation" className="ink-texture group flex h-full min-h-72 flex-col justify-between rounded-2xl bg-ink p-6 text-ink-foreground shadow-soft transition-transform duration-300 hover:-translate-y-1">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-highlight text-highlight-foreground"><Award aria-hidden className="h-6 w-6" /></span>
                  <span>
                    <span className="block font-display text-2xl font-bold">Et pour finir, votre attestation</span>
                    <span className="mt-2 block text-ink-foreground/75">Réussissez l&apos;examen final et obtenez une attestation vérifiable en ligne.</span>
                    <span className="mt-4 inline-flex items-center gap-1.5 font-bold">En savoir plus <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                  </span>
                </Link>
              </Reveal>
            </ul>
          </div>
        </section>
      )}

      {/* Essai interactif */}
      <section className="container grid items-center gap-10 py-20 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="eyebrow">Essayez tout de suite</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">On apprend en faisant</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Suivez l&apos;algorithme d&apos;Euclide instruction par instruction, interrogez la base du festival en SQL, ou résolvez les tours de Hanoï : sans compte et sans rien installer.
          </p>
          <p className="mt-3 flex items-center gap-2 font-bold"><Database aria-hidden className="h-5 w-5 text-primary" /> Dans le cours, chaque requête SQL a son bouton « Exécuter ».</p>
        </Reveal>
        <Reveal delay={100}><HomeDemo /></Reveal>
      </section>

      {/* Espaces */}
      <section className="ink-texture bg-ink py-20 text-ink-foreground">
        <div className="container">
          <Reveal className="max-w-2xl">
            <p className="eyebrow text-highlight">Une plateforme complète</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Un espace adapté à chacun</h2>
          </Reveal>
          <ul className="mt-10 grid gap-5 lg:grid-cols-3">
            {SPACES.map((space, i) => (
              <Reveal as="li" key={space.title} delay={i * 90} className="rounded-2xl border border-ink-foreground/10 bg-ink-soft/70 p-7">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground"><space.icon aria-hidden className="h-6 w-6" /></span>
                <h3 className="mt-4 text-2xl font-bold">{space.title}</h3>
                <p className="mt-1 text-ink-foreground/70">{space.text}</p>
                <ul className="mt-4 space-y-2">
                  {space.items.map((item) => (
                    <li key={item} className="flex items-start gap-2"><Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-highlight" /> {item}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Pédagogie */}
      <section className="container grid items-center gap-12 py-20 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Notre pédagogie</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Vos cours, rendus vivants et vérifiés</h2>
          <ul className="mt-6 space-y-5">
            {PEDAGOGY.map((item) => (
              <li key={item.title} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-highlight/15 text-highlight"><item.icon aria-hidden className="h-5 w-5" /></span>
                <span><span className="block text-lg font-bold">{item.title}</span><span className="text-muted-foreground">{item.text}</span></span>
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" className="mt-7"><Link href="/formation">Découvrir la formation</Link></Button>
        </Reveal>
        <Reveal delay={100} className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted shadow-lift">
            <Photo name="salle-informatique" sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
        </Reveal>
      </section>

      {/* L'Institut */}
      <section className="ink-texture relative isolate overflow-hidden bg-ink py-16 text-ink-foreground">
        <CircuitLines className="absolute inset-0 -z-10 h-full w-full text-sky-300/25" />
        <Reveal className="container grid items-center gap-8 md:grid-cols-[auto_1fr_auto]">
          <Image src="/ipj/logo-blanc.png" alt="" width={140} height={130} className="h-auto w-32" />
          <div>
            <p className="eyebrow text-highlight">{SCHOOL.kind}</p>
            <h2 className="mt-2 text-3xl font-extrabold">Une formation de l&apos;{SCHOOL.name}</h2>
            <p className="mt-2 max-w-2xl text-ink-foreground/80">Basé à Lomé, l&apos;Institut forme aux métiers de l&apos;industrie, avec une large part de pratique et un fort accompagnement vers l&apos;emploi.</p>
          </div>
          <Button asChild size="lg" variant="outline-light"><Link href="/institut">Découvrir l&apos;Institut</Link></Button>
        </Reveal>
      </section>

      {/* Questions fréquentes */}
      <section className="border-t bg-card/60 py-20">
        <div className="container max-w-3xl">
          <Reveal className="text-center">
            <p className="eyebrow">Questions fréquentes</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Tout ce que vous vous demandez</h2>
          </Reveal>
          <Accordion type="single" collapsible className="surface mt-10 px-5 sm:px-7">
            {faq.map((item) => (
              <AccordionItem key={item.q} value={item.q} className="last:border-b-0">
                <AccordionTrigger className="text-left text-lg font-bold hover:no-underline">{item.q}</AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Appel final */}
      <section className="container py-20">
        <Reveal className="relative overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-lift">
          <div className="absolute inset-0 opacity-40">
            <Photo name="vagues-numeriques" alt="" sizes="100vw" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/30" />
          <div className="relative max-w-2xl px-6 py-14 sm:px-12 sm:py-16">
            <h2 className="text-3xl font-extrabold sm:text-5xl">Prêt à vous lancer ?</h2>
            <p className="mt-4 text-lg text-ink-foreground/80">Il suffit d&apos;une adresse email. Votre premier algorithme vous attend.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="warm"><Link href="/inscription">Créer mon compte <ArrowRight aria-hidden className="ml-2 h-5 w-5" /></Link></Button>
              <Button asChild size="lg" variant="outline-light"><Link href="/connexion">Se connecter</Link></Button>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
