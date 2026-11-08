import { Keyboard, Mail, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/app/page-header";
import { PageBanner } from "@/components/student/page-banner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Aide" };

const QUESTIONS = [
  {
    question: "Ma progression est-elle enregistrée ?",
    answer: "Oui. Votre lecture, vos exercices et vos évaluations sont enregistrés sur votre compte. Vous reprenez votre lecture au même endroit, depuis n'importe quel appareil.",
  },
  {
    question: "Comment obtenir mon attestation ?",
    answer: "Terminez les modules, puis réussissez l'examen final. La note à atteindre est indiquée sur la page Évaluations. Votre attestation apparaît ensuite dans « Mon attestation ».",
  },
  {
    question: "À quoi servent les points et les niveaux ?",
    answer: "Ils montrent le chemin parcouru et vous encouragent. Ils sont calculés à partir de votre activité réelle : leçons, exercices et évaluations. Ils n'ont aucun effet sur vos notes ni sur votre attestation.",
  },
  {
    question: "Comment fonctionne la série de jours ?",
    answer: "Chaque jour où vous travaillez prolonge votre série. Si un jour passe sans aucune activité, elle repart de zéro, mais votre record reste enregistré.",
  },
  {
    question: "Où sont gardés mon carnet et mes objectifs ?",
    answer: "Sur l'appareil que vous utilisez, dans votre navigateur : ils ne vous suivent pas d'un appareil à l'autre. Utilisez le bouton « Exporter » du carnet pour conserver vos notes.",
  },
  {
    question: "Je n'ai pas réussi une évaluation, que faire ?",
    answer: "Consultez la correction dans « Mes résultats », relisez les leçons concernées, puis retentez si des essais restent disponibles. Le nombre d'essais est affiché sur chaque évaluation.",
  },
];

const SHORTCUTS = [
  { keys: ["Ctrl", "K"], label: "Ouvrir la recherche" },
  { keys: ["Échap"], label: "Fermer une fenêtre" },
  { keys: ["Tab"], label: "Passer à l'élément suivant" },
];

export default async function HelpPage() {
  await requireUser();
  return (
    <>
      <PageBanner
        eyebrow="Mes outils"
        title="Besoin d'aide ?"
        description="Les réponses aux questions les plus fréquentes, et comment nous joindre."
        photo="telephone-ecouteurs"
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Section title="Questions fréquentes">
          <Accordion type="single" collapsible>
            {QUESTIONS.map((item) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionTrigger className="text-left font-bold">{item.question}</AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Section>
        <div className="space-y-6">
          <Section title="Nous écrire" description="Une question sur la formation ou un souci technique ?">
            <Button asChild className="w-full"><Link href="/contact"><Mail aria-hidden className="mr-2 h-4 w-4" /> Contacter l&apos;équipe</Link></Button>
          </Section>
          <Section title="Mon compte" description="Votre nom, votre photo et votre mot de passe.">
            <Button asChild variant="outline" className="w-full"><Link href="/profil"><UserRound aria-hidden className="mr-2 h-4 w-4" /> Ouvrir mon profil</Link></Button>
          </Section>
          <Section title="Raccourcis clavier">
            <ul className="space-y-2.5">
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.label} className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-muted-foreground"><Keyboard aria-hidden className="h-4 w-4 shrink-0" /> {shortcut.label}</span>
                  <span className="flex shrink-0 gap-1">{shortcut.keys.map((key) => <kbd key={key} className="key-chip">{key}</kbd>)}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}
