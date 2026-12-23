import { ArrowRight, BadgeCheck, CalendarDays, Factory, FileText, MessageCircle, Phone, Plane, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionTitle } from "@/components/ipj/page-hero";
import { SiteVisual } from "@/components/ipj/site-visual";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ADMISSION } from "@/lib/ipj";
import { SCHOOL, telUrl, whatsappUrl } from "@/lib/school";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Admissions",
  description: "Rejoindre l’IPJ : conditions d’admission (BAC C, D, E, F, TI), concours d’entrée, dossier, préinscription en ligne, frais de scolarité différés jusqu’à la fin du cycle.",
};

const ADVANTAGE_ICONS = [Wallet, BadgeCheck, Factory, Plane];

const FAQ = [
  { q: "Quels baccalauréats permettent d’entrer en sciences de l’ingénieur ?", a: `Le concours d’entrée est ouvert aux titulaires des ${ADMISSION.baccalaureates.join(", ")}.` },
  { q: "Comment se passe la préinscription ?", a: "Remplissez le formulaire de préinscription en ligne sur ce site, ou présentez-vous à l’accueil de l’Institut. Vous recevez un numéro de dossier et un code de suivi." },
  { q: "Y a-t-il des frais d’étude de dossier ?", a: "Oui. Pour le concours 2026-2027, les frais d’étude de dossier étaient de 20 000 FCFA. Le montant de la prochaine session est confirmé par l’accueil." },
  { q: "Peut-on payer la scolarité plus tard ?", a: "L’IPJ propose d’étudier à crédit : les frais de scolarité peuvent être différés jusqu’à la fin du cycle, selon les conditions de l’Institut. Renseignez-vous auprès de l’accueil." },
  { q: "Je n’ai pas de formation technique : puis-je intégrer l’IPJ ?", a: "Oui, par la Passerelle vers l’industrie : trois mois pour acquérir les bases et accéder ensuite aux formations de technicien." },
  { q: "Je suis salarié : existe-t-il des cours du soir ?", a: "Oui : cours du soir, Samedis de l’IPJ et formations sur mesure. Consultez la formation continue." },
  { q: "Quand a lieu la rentrée ?", a: "La rentrée a lieu en octobre. Les dates de la prochaine session sont annoncées sur ce site et sur la page Facebook de l’Institut." },
];

export default async function AdmissionsPage() {
  const photos = await getSitePhotos();
  return (
    <>
      <PageHero
        eyebrow="Admissions"
        title={<>Rejoindre l’IPJ, <span className="text-highlight">c’est simple</span></>}
        text={`Ouvert aux titulaires des ${ADMISSION.baccalaureates.join(", ")} pour les sciences de l’ingénieur, et à tous les profils motivés pour la formation continue et la Passerelle. Les places sont limitées.`}
        crumbs={[{ href: "/admissions", label: "Admissions" }]}
        slot="admissions"
        photos={photos}
      >
        <Button asChild variant="warm" className="shine"><Link href="/inscription">S’inscrire <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
        <Button asChild variant="outline-light"><Link href="/connexion">Se connecter</Link></Button>
        <Button asChild variant="outline-light"><a href={whatsappUrl(SCHOOL.whatsapp, "Bonjour, je souhaite m'inscrire à l'IPJ.")} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a></Button>
      </PageHero>

      <section className="container py-16">
        <SectionTitle center eyebrow="Les étapes" title="Quatre étapes jusqu’à la rentrée" />
        <ol className="relative mt-12 grid gap-6 md:grid-cols-4">
          <span aria-hidden className="absolute left-0 right-0 top-6 hidden h-0.5 bg-gradient-to-r from-primary/10 via-primary/40 to-primary/10 md:block" />
          {ADMISSION.steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 110} className="relative text-center">
              <span className="relative mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary font-display text-lg font-extrabold text-primary-foreground shadow-glow ring-8 ring-background">{i + 1}</span>
              <h3 className="mt-4 font-bold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="blueprint-light border-y bg-muted/40 py-16">
        <div className="container grid gap-10 lg:grid-cols-2">
          <div>
            <SectionTitle eyebrow="Le dossier" title="Les pièces à préparer" />
            <ul className="mt-6 space-y-3">
              {ADMISSION.documents.map((d, i) => (
                <Reveal as="li" key={d} delay={i * 70} className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft"><FileText aria-hidden className="h-5 w-5 shrink-0 text-primary" /><span className="font-semibold">{d}</span></Reveal>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">L’accueil vous confirme la liste exacte et le calendrier de la session en cours.</p>
          </div>
          <div>
            <SectionTitle eyebrow="Vos avantages" title="Étudier sereinement" />
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {ADMISSION.advantages.map((a, i) => {
                const Icon = ADVANTAGE_ICONS[i];
                return (
                  <Reveal as="li" key={a.title} delay={i * 80} className="lift-card p-5">
                    <Icon aria-hidden className="h-6 w-6 text-highlight" />
                    <h3 className="mt-3 font-bold">{a.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{a.text}</p>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <section className="container grid gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <SectionTitle eyebrow="Questions fréquentes" title="Vous vous demandez…" />
          <Accordion type="single" collapsible className="mt-6 rounded-2xl border bg-card px-5 shadow-soft">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={`q${i}`} className={i === FAQ.length - 1 ? "border-b-0" : ""}>
                <AccordionTrigger className="text-left font-bold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        <aside className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-soft">
            <SiteVisual slot="admissions" photos={photos} alt="Admissions à l’Institut Polytechnique Jameson" sizes="(min-width: 1024px) 35vw, 100vw" />
          </div>
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><CalendarDays aria-hidden className="h-5 w-5 text-primary" />Nous rencontrer</h2>
            <p className="mt-2 text-sm text-muted-foreground">L’accueil vous reçoit du lundi au vendredi, de 7 h 30 à 17 h, à Hédzranawoé.</p>
            <ul className="mt-4 space-y-2">
              {SCHOOL.phones.map((p) => <li key={p}><a href={telUrl(p)} className="flex items-center gap-2 font-semibold hover:text-primary"><Phone aria-hidden className="h-4 w-4 text-primary" />{p}</a></li>)}
            </ul>
            <Button asChild variant="outline" className="mt-5 w-full"><Link href="/contact">Écrire à l’Institut</Link></Button>
          </div>
        </aside>
      </section>
    </>
  );
}
