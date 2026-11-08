import { ArrowRight, ExternalLink, Mail, MapPin, Phone, Quote } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CircuitLines } from "@/components/circuit-lines";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = {
  title: "L'Institut",
  description: `${SCHOOL.name} : université d'entreprises et centre de formation aux métiers de l'industrie, à Lomé.`,
};

export default function SchoolPage() {
  return (
    <>
      <section className="ink-texture relative isolate overflow-hidden bg-ink text-ink-foreground">
        <CircuitLines className="absolute inset-0 -z-10 h-full w-full text-sky-300/25" />
        <div className="container grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="animate-fade-up">
            <p className="eyebrow text-highlight">{SCHOOL.kind}</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">{SCHOOL.name}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-foreground/80">{SCHOOL.presentation}</p>
            <p className="mt-5 font-display text-xl font-bold text-highlight">{SCHOOL.promise}</p>
          </div>
          <Image src="/ipj/logo-blanc.png" alt={`Logo de l'${SCHOOL.name} : ${SCHOOL.motto}`} width={279} height={260} priority className="mx-auto h-auto w-56 animate-scale-in" />
        </div>
      </section>

      <section className="container py-16">
        <Reveal className="surface relative mx-auto max-w-3xl p-7 sm:p-9">
          <Quote aria-hidden className="h-8 w-8 text-highlight" />
          <h2 className="mt-3 text-2xl font-extrabold">Le mot du fondateur</h2>
          <blockquote className="mt-3 text-lg leading-relaxed">{SCHOOL.founderWords}</blockquote>
          <p className="mt-4 font-bold">{SCHOOL.founder}</p>
        </Reveal>
      </section>

      <section className="soft-texture border-y bg-card/60 py-16">
        <div className="container">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Nos formations</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Former aux métiers de l&apos;industrie</h2>
            <p className="mt-3 text-muted-foreground">Une large part de pratique, et un accompagnement vers l&apos;emploi et l&apos;entrepreneuriat.</p>
          </Reveal>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SCHOOL.programmes.map((programme, index) => (
              <Reveal as="li" key={programme.code} delay={(index % 3) * 80} className="surface surface-hover p-6">
                <span className="inline-block rounded-lg bg-accent px-2.5 py-1 text-sm font-bold text-accent-foreground">{programme.code}</span>
                <h3 className="mt-3 text-xl font-bold">{programme.title}</h3>
                <p className="mt-1 text-muted-foreground">{programme.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="container grid gap-8 py-16 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Nous trouver</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Venir à l&apos;Institut</h2>
          <ul className="mt-6 space-y-4">
            <li className="flex gap-3">
              <MapPin aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" />
              <span>
                {SCHOOL.address.street}<br />{SCHOOL.address.district}<br />{SCHOOL.address.city}<br />
                <span className="text-muted-foreground">Adresse postale : {SCHOOL.address.postal}</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Phone aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" />
              <span>{SCHOOL.phones.map((phone) => <a key={phone} href={`tel:${phone.replace(/\s/g, "")}`} className="block hover:underline">{phone}</a>)}</span>
            </li>
            <li className="flex gap-3">
              <Mail aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" />
              <a href={`mailto:${SCHOOL.email}`} className="break-all hover:underline">{SCHOOL.email}</a>
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href={SCHOOL.mapUrl} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden className="mr-2 h-4 w-4" /> Voir sur la carte</a></Button>
            {SCHOOL.socials.map((social) => (
              <Button key={social.href} asChild variant="outline"><a href={social.href} target="_blank" rel="noopener noreferrer">{social.label} <ExternalLink aria-hidden className="ml-2 h-4 w-4" /></a></Button>
            ))}
          </div>
        </Reveal>
        <Reveal delay={100} className="ink-texture flex flex-col justify-center rounded-3xl bg-ink p-8 text-ink-foreground shadow-lift">
          <h2 className="text-3xl font-extrabold">Commencez par les bases de l&apos;informatique</h2>
          <p className="mt-3 text-lg text-ink-foreground/80">Cette plateforme de l&apos;Institut vous forme à l&apos;algorithmique, à la programmation en C et aux bases de données, à votre rythme.</p>
          <Button asChild size="lg" variant="warm" className="mt-6 w-fit"><Link href="/formation">Découvrir la formation <ArrowRight aria-hidden className="ml-2 h-5 w-5" /></Link></Button>
        </Reveal>
      </section>
    </>
  );
}
