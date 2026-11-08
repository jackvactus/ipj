import { ArrowRight, Award, BookOpen, Check, ClipboardCheck, Clock, Code2, FileText, GraduationCap, RefreshCw, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { formatDuration, plural } from "@/lib/format";
import { getPublicProgram, programStats } from "@/lib/public-program";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "La formation",
  description: "Objectifs, public, méthode, évaluations et attestation de la formation Algorithmique et bases de données.",
};

const OBJECTIVES = [
  "Comprendre le fonctionnement d'un ordinateur et l'histoire de l'informatique",
  "Analyser un problème et écrire un algorithme en pseudo-code ou en organigramme",
  "Programmer en C : types, conditions, boucles, tableaux, chaînes et structures",
  "Concevoir une base de données relationnelle, du modèle conceptuel aux tables",
  "Interroger une base en SQL : sélections, jointures, regroupements et sous-requêtes",
];

const LESSON_PARTS = [
  { icon: Target, title: "Les objectifs", text: "Ce que vous saurez faire à la fin de la leçon." },
  { icon: BookOpen, title: "Le cours", text: "Le contenu des supports d'origine, avec des schémas animés, du code commenté et des traces pas à pas." },
  { icon: FileText, title: "L'essentiel", text: "Les définitions, un exemple concret et les erreurs courantes." },
  { icon: Code2, title: "La pratique", text: "Des exercices corrigés, et chaque requête SQL exécutable dans votre navigateur." },
  { icon: ClipboardCheck, title: "La vérification", text: "Quelques questions de compréhension, sans aucun enjeu." },
];

const ASSESSMENTS = [
  { title: "Questions de compréhension", text: "À la fin de chaque leçon, pour vérifier que tout est clair. Elles ne comptent pas dans vos résultats." },
  { title: "QCM d'entraînement", text: "Un par module, libre et sans limite de tentatives, avec une correction détaillée." },
  { title: "Évaluation de module", text: "Chronométrée, avec une note à atteindre pour valider le module." },
  { title: "Évaluation intermédiaire", text: "Un point d'étape après la partie algorithmique et langage C (modules 1 à 9)." },
  { title: "Examen final", text: "Des questions tirées au sort dans tous les modules, qui donnent droit à l'attestation." },
];

export default async function FormationPage() {
  const program = await getPublicProgram();
  const stats = program ? programStats(program) : null;

  return (
    <>
      <section className="ink-texture bg-ink text-ink-foreground">
        <div className="container grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div className="animate-fade-up">
            <p className="eyebrow text-highlight">La formation</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">Algorithmique et bases de données</h1>
            <p className="mt-4 text-lg leading-relaxed text-ink-foreground/80">{program?.description}</p>
            {stats && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {[
                  { icon: GraduationCap, label: program?.level ?? "Licence 1" },
                  { icon: BookOpen, label: `${plural(stats.modules, "module")}, ${plural(stats.lessons, "leçon")}` },
                  { icon: Clock, label: `${formatDuration(stats.minutes)} de cours` },
                ].map((item) => (
                  <li key={item.label} className="inline-flex items-center gap-2 rounded-full bg-ink-foreground/10 px-4 py-2 font-bold">
                    <item.icon aria-hidden className="h-4 w-4" /> {item.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="relative aspect-[16/10] animate-scale-in overflow-hidden rounded-3xl bg-ink-soft shadow-lift ring-1 ring-ink-foreground/10">
            <Photo name="document-ecran" priority sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
        </div>
      </section>

      <section className="container grid gap-12 py-16 lg:grid-cols-2">
        <Reveal>
          <h2 className="text-3xl font-extrabold">Les objectifs</h2>
          <ul className="mt-5 space-y-3">
            {OBJECTIVES.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><Check aria-hidden className="h-4 w-4" /></span>
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="text-3xl font-extrabold">Public et prérequis</h2>
          <p className="mt-5">
            La formation s&apos;adresse aux étudiants de première année (licence, cycle ingénieur) qui découvrent l&apos;algorithmique, la programmation et les bases de données. <strong>Aucune connaissance en programmation n&apos;est nécessaire</strong> : il suffit de savoir utiliser un ordinateur et les mathématiques du lycée.
          </p>
          <p className="mt-3">
            Un ordinateur connecté à Internet suffit pour suivre les cours et exécuter les requêtes SQL, directement dans le navigateur. Pour compiler vos programmes C, installez un compilateur gratuit : Dev-C++ sous Windows, comme dans le support, ou gcc sous Linux.
          </p>
        </Reveal>
      </section>

      <section className="border-y bg-card/60 py-16">
        <div className="container">
          <Reveal className="max-w-2xl">
            <h2 className="text-3xl font-extrabold">Comment se déroule une leçon</h2>
            <p className="mt-3 text-lg text-muted-foreground">Toutes les leçons suivent la même organisation : vous savez toujours où vous en êtes.</p>
          </Reveal>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {LESSON_PARTS.map((part, i) => (
              <Reveal as="li" key={part.title} delay={i * 70} className="surface p-5">
                <part.icon aria-hidden className="h-6 w-6 text-primary" />
                <h3 className="mt-3 text-lg font-bold">{part.title}</h3>
                <p className="mt-1 text-[0.95rem] text-muted-foreground">{part.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="container grid items-start gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal>
          <h2 className="text-3xl font-extrabold">Les évaluations</h2>
          <ul className="mt-5 divide-y surface shadow-soft">
            {ASSESSMENTS.map((item) => (
              <li key={item.title} className="p-5">
                <p className="text-lg font-bold">{item.title}</p>
                <p className="text-muted-foreground">{item.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={100} className="surface overflow-hidden">
          <div className="bg-primary p-6 text-primary-foreground">
            <Award aria-hidden className="h-9 w-9" />
            <h2 className="mt-3 text-2xl font-bold">L&apos;attestation de réussite</h2>
          </div>
          <p className="p-6">
            Elle est délivrée automatiquement lorsque vous réussissez l&apos;examen final. Vous pouvez l&apos;imprimer ou l&apos;enregistrer en PDF. Son code unique permet à un employeur ou à un proche de{" "}
            <Link href="/verification" className="font-bold text-primary underline underline-offset-4">vérifier son authenticité</Link>.
          </p>
        </Reveal>
      </section>

      <section className="border-t bg-card/60 py-16">
        <div className="container grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <Reveal className="max-w-3xl">
            <h2 className="flex items-center gap-3 text-3xl font-extrabold"><RefreshCw aria-hidden className="h-7 w-7 text-highlight" /> Un contenu fidèle et actualisé</h2>
            <p className="mt-4">
              Les cours sont élaborés à partir du {SITE.sourceCredit}. Les pages d&apos;origine sont indiquées dans chaque leçon. Les compléments, les actualisations et les corrections d&apos;erreurs du support figurent dans des encadrés clairement signalés.
            </p>
          </Reveal>
          <Button asChild size="lg"><Link href="/inscription">Commencer <ArrowRight aria-hidden className="ml-2 h-5 w-5" /></Link></Button>
        </div>
      </section>
    </>
  );
}
