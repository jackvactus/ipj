import { ArrowUpRight, BookOpenCheck, CheckCircle2, LogIn, Smartphone, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionTitle } from "@/components/ipj/page-hero";
import { Reveal } from "@/components/motion";
import { OnlineCourseCard, courseLink } from "@/components/online-courses";
import { Button } from "@/components/ui/button";
import { getOnlineCourses, getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Cours en ligne",
  description: "Les cours en ligne de l’IPJ : « Algorithme et structure de données » et « Initiation à l’informatique », accessibles à tout moment, sur ordinateur et téléphone.",
};

const STEPS = [
  { icon: UserPlus, title: "Créez votre compte", text: "Sur la plateforme du cours, avec votre adresse e-mail." },
  { icon: BookOpenCheck, title: "Suivez les leçons", text: "À votre rythme, module après module, avec des exercices corrigés." },
  { icon: Smartphone, title: "Partout, tout le temps", text: "Sur ordinateur comme sur téléphone, même avec une connexion modeste." },
  { icon: CheckCircle2, title: "Validez vos acquis", text: "Évaluations, progression et attestation vérifiable." },
];

export default async function CoursEnLignePage() {
  const [photos, courses] = await Promise.all([getSitePhotos(), getOnlineCourses()]);
  return (
    <>
      <PageHero
        eyebrow="Cours en ligne"
        title={<>Le tronc commun, <span className="text-highlight">accessible partout</span></>}
        text="Deux cours du premier semestre sont disponibles en ligne pour tous les étudiants de l’IPJ, et pour toute personne qui veut se former : leçons illustrées, exercices corrigés et suivi de progression."
        crumbs={[{ href: "/cours-en-ligne", label: "Cours en ligne" }]}
        slot="cours-en-ligne"
        photos={photos}
      >
        {courses[0] && <Button asChild variant="warm"><a href={courses[0].url} target="_blank" rel="noopener noreferrer">Commencer un cours <ArrowUpRight className="ml-1 h-4 w-4" /></a></Button>}
        <Button asChild variant="outline-light"><Link href="/connexion">Mon espace IPJ</Link></Button>
      </PageHero>

      <section className="container space-y-16 py-16">
        {courses.length === 0 && <p className="rounded-2xl border-2 border-dashed p-10 text-center text-muted-foreground">Les cours en ligne seront bientôt disponibles.</p>}
        {courses.map((c, i) => (
          <article key={c.slug} aria-labelledby={`cours-${c.slug}`} className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal from={i % 2 ? "right" : "left"}>
              <OnlineCourseCard course={c} index={i} />
            </Reveal>
            <Reveal from={i % 2 ? "left" : "right"} className="rounded-3xl border bg-card p-6 shadow-soft">
              <h2 id={`cours-${c.slug}`} className="font-display text-xl font-extrabold">Au programme : {c.modules} modules</h2>
              <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                {c.topics.map((t, k) => (
                  <li key={t} className="flex items-start gap-3 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{k + 1}</span>
                    <span className="font-semibold">{t}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline"><a href={courseLink(c, "inscription")} target="_blank" rel="noopener noreferrer"><UserPlus className="h-4 w-4" /> S’inscrire</a></Button>
                <Button asChild size="sm" variant="ghost"><a href={courseLink(c, "connexion")} target="_blank" rel="noopener noreferrer"><LogIn className="h-4 w-4" /> Se connecter</a></Button>
              </div>
            </Reveal>
          </article>
        ))}
      </section>

      <section className="blueprint-light border-t bg-muted/40 py-16">
        <div className="container">
          <SectionTitle center eyebrow="Comment ça marche" title="Apprendre en ligne, simplement" />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <Reveal as="li" key={title} delay={i * 90} className="lift-card p-6 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon aria-hidden className="h-6 w-6" /></span>
                <h3 className="mt-3 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
