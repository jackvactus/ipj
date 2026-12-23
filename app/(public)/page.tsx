/* eslint-disable @next/next/no-img-element -- photos du stockage public et affiches : tailles connues, déjà compressées */
import {
  ArrowRight, ArrowUpRight, Award, BadgeCheck, Bot, Briefcase, Building2, CircuitBoard, Cog, Factory, GraduationCap, HardHat, Handshake,
  Laptop, Lightbulb, MapPin, MessageCircle, Phone, Plane, Quote, Rocket, ShieldCheck, Users, Wallet, Wrench, Zap,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CircuitLines } from "@/components/circuit-lines";
import { Kente } from "@/components/erp/kente";
import { SectionTitle } from "@/components/ipj/page-hero";
import { RotatingWords } from "@/components/ipj/rotating-words";
import { SiteVisual, visualCaption } from "@/components/ipj/site-visual";
import { Counter, Reveal } from "@/components/motion";
import { Motto } from "@/components/motto";
import { OnlineCourseCard } from "@/components/online-courses";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { ADMISSION, CAREERS, FAMILIES, FORMATIONS, HOME_HERO as HERO, NEWS, PEDAGOGY, SECTORS, formationsOf } from "@/lib/ipj";
import { SCHOOL, telUrl, whatsappUrl } from "@/lib/school";
import { contentOf, getSiteSettings } from "@/lib/settings";
import { getOnlineCourses, getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: { absolute: "IPJ | Institut Polytechnique Jameson, l'Université des Entreprises à Lomé" },
  alternates: { canonical: "/" },
};

const ADVANTAGE_ICONS = [Wallet, BadgeCheck, Factory, Plane];
const PEDAGOGY_ICONS = [Wrench, Building2, Award, Users, Laptop, Rocket];
const CAREER_ICONS = [Cog, Bot, CircuitBoard, Zap, Wrench, ShieldCheck, HardHat, Lightbulb];
/** Accroche de l'accueil : les métiers auxquels mènent les formations, sans genre grammatical. */
const HOOK_JOBS = ["la maintenance industrielle", "l’automatisme", "l’électrotechnique", "la mécatronique", "l’usinage numérique", "la qualité et la sécurité"];
const GALLERY_FALLBACK = ["ipj-atelier-cnc", "ipj-armoire-electrique", "ipj-robots-industriels", "ipj-banc-electronique", "ipj-tour-atelier", "ipj-plans-pieces"] as const;

export default async function HomePage() {
  const [settings, photos, courses] = await Promise.all([getSiteSettings(), getSitePhotos(), getOnlineCourses()]);
  const content = contentOf(settings);
  const hero = {
    eyebrow: content.hero_eyebrow || HERO.eyebrow,
    title: content.hero_title || HERO.title,
    text: content.hero_text || HERO.text,
    cta: content.hero_cta || HERO.cta,
  };
  const words = hero.title.trim().split(/\s+/);
  const lessons = courses.reduce((s, c) => s + c.lessons, 0);
  const gallery = photos.galerie ?? [];
  const licences = formationsOf("licence");
  const bts = formationsOf("bts");
  const others = FORMATIONS.filter((f) => f.family === "certification" || f.family === "continue");
  const whatsapp = content.social_whatsapp || SCHOOL.whatsapp;

  return (
    <>
      {/* ── Accueil ───────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
        <div className="absolute inset-0 -z-20">
          <div className="hero-slide ken-burns absolute inset-0"><SiteVisual slot="accueil" photos={photos} decorative priority sizes="100vw" /></div>
          <div className="hero-slide ken-burns absolute inset-0"><Photo name="ipj-robots-industriels" alt="" sizes="100vw" /></div>
          <div className="hero-slide ken-burns absolute inset-0"><Photo name="ipj-tour-usinage" alt="" sizes="100vw" /></div>
        </div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/90 to-ink/40" />
        <div aria-hidden className="blueprint absolute inset-0 -z-10 opacity-40" />
        <span aria-hidden className="aurora -left-24 top-10 h-96 w-96 bg-primary/45" />
        <img aria-hidden src="/ipj/embleme-blanc.png" alt="" width={279} height={214} className="gear-spin pointer-events-none absolute -right-24 -top-20 -z-10 hidden w-[30rem] opacity-[0.07] lg:block" />
        <CircuitLines className="absolute -left-16 bottom-6 -z-10 hidden h-72 w-[36rem] text-highlight md:block" />
        <div className="container relative grid min-h-[calc(100svh-7rem)] items-center gap-10 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-highlight/40 bg-highlight/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-highlight">
              <GraduationCap aria-hidden className="h-3.5 w-3.5" />{hero.eyebrow}
            </p>
            <h1 className="mt-5 max-w-3xl font-display text-[2.4rem] font-extrabold leading-[1.02] [font-stretch:110%] min-[400px]:text-5xl sm:text-6xl lg:text-[4.1rem]">
              {words.map((w, i) => (
                <span key={`${w}-${i}`} className={`inline-block animate-word-up ${i === words.length - 1 ? "text-highlight" : ""}`} style={{ animationDelay: `${120 + i * 70}ms` }}>
                  {w}{i < words.length - 1 ? "\u00a0" : ""}
                </span>
              ))}
            </h1>
            <p className="mt-5 animate-fade-up font-display text-xl font-bold [animation-delay:420ms] sm:text-2xl">
              <span className="text-ink-foreground/70">Demain, votre métier : </span>
              <RotatingWords words={HOOK_JOBS} className="text-highlight" wordClassName="underline decoration-highlight/70 decoration-2 underline-offset-[0.3em]" />
            </p>
            <p className="mt-5 max-w-2xl animate-fade-up text-lg leading-relaxed text-ink-foreground/85 [animation-delay:500ms] sm:text-xl">{hero.text}</p>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:650ms]">
              <Button asChild size="lg" variant="warm" className="shine">
                <Link href="/connexion">{hero.cta} <ArrowRight className="ml-1 h-5 w-5" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline-light">
                <Link href="/formations">Découvrir les formations</Link>
              </Button>
            </div>
            <ul className="mt-9 flex animate-fade-up flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink-foreground/80 [animation-delay:800ms]">
              <li className="inline-flex items-center gap-2"><BadgeCheck aria-hidden className="h-4 w-4 text-highlight" />Agréé par l’État togolais</li>
              <li className="inline-flex items-center gap-2"><Factory aria-hidden className="h-4 w-4 text-highlight" />Usine école équipée</li>
              <li className="inline-flex items-center gap-2"><Wallet aria-hidden className="h-4 w-4 text-highlight" />Frais différables</li>
            </ul>
          </div>
          <div className="relative hidden lg:block">
            <div className="float-y relative ml-auto aspect-[4/5] w-full max-w-md">
              <div aria-hidden className="absolute -inset-4 rotate-3 rounded-[2.2rem] border-2 border-highlight/40" />
              <div className="frame-lift relative h-full">
                <SiteVisual slot="accueil-atelier" photos={photos} alt="L’usine école de l’Institut Polytechnique Jameson" sizes="28rem" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
                <p className="absolute inset-x-5 bottom-5 text-sm font-semibold text-white">{visualCaption("accueil-atelier", photos) ?? "Apprendre le métier sur de vraies machines de production."}</p>
              </div>
              <div className="absolute -left-12 -top-5 rounded-2xl border border-white/10 bg-ink/90 p-4 shadow-lift backdrop-blur">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-highlight">Agrément de l’État</p>
                <p className="text-sm font-bold">{SCHOOL.accreditation.number}</p>
              </div>
              <div className="float-y absolute -right-10 top-[44%] flex items-center gap-3 rounded-2xl bg-highlight p-4 text-highlight-foreground shadow-lift [animation-delay:-3s]">
                <span className="text-[10px] font-bold uppercase leading-tight tracking-wider">jusqu’à</span>
                <span className="font-display text-3xl font-extrabold leading-none">80</span>
                <span className="text-xs font-bold leading-tight">jours en entreprise<br />chaque année</span>
              </div>
            </div>
          </div>
        </div>
        <a href="#chiffres" aria-label="Découvrir la suite" className="scroll-cue absolute bottom-6 left-1/2 hidden h-9 w-6 -translate-x-1/2 rounded-full border-2 border-ink-foreground/50 text-highlight transition-colors hover:border-highlight lg:block" />
        <Kente seed="accueil-ipj" height={8} />
      </section>

      {/* ── Chiffres clés ─────────────────────────────────────────── */}
      <section id="chiffres" aria-label="L’IPJ en chiffres" className="scroll-mt-24 border-b bg-card/80 backdrop-blur">
        <div className="container grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-5 md:gap-0 md:divide-x md:divide-border md:[&>*]:px-6 md:[&>*:first-child]:pl-0">
          {[
            { value: licences.length, label: "licences professionnelles", sub: "Bac + 3" },
            { value: bts.length, label: "BTS", sub: "Bac + 2" },
            { value: 4, label: "certifications", sub: "QHSE, SST, automatisme, mécatronique" },
            { value: 80, label: "jours en entreprise", sub: "au plus, chaque année" },
            { value: lessons, label: "leçons en ligne", sub: `${courses.length} cours du tronc commun` },
          ].map((k, i) => (
            <Reveal key={k.label} delay={i * 80} className="text-center md:text-left">
              <p className="font-display text-4xl font-extrabold tabular-nums text-primary sm:text-5xl"><Counter value={k.value} /></p>
              <p className="mt-1 font-bold leading-tight">{k.label}</p>
              <p className="text-xs text-muted-foreground">{k.sub}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Bandeau des métiers ───────────────────────────────────── */}
      <div aria-hidden className="overflow-hidden border-b bg-primary py-3 text-primary-foreground">
        <div className="marquee gap-10 whitespace-nowrap font-display text-sm font-bold uppercase tracking-[0.18em]">
          {[...CAREERS.map((c) => c.title), ...SECTORS, ...CAREERS.map((c) => c.title), ...SECTORS].map((t, i) => (
            <span key={`${t}-${i}`} className="inline-flex items-center gap-10">{t}<Cog className="h-4 w-4 text-highlight" /></span>
          ))}
        </div>
      </div>

      {/* ── Pourquoi l'IPJ ────────────────────────────────────────── */}
      <section className="container grid items-center gap-12 py-20 lg:grid-cols-2">
        <Reveal from="left" className="relative">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[2rem] shadow-lift">
            <SiteVisual slot="atelier" photos={photos} alt="L’atelier de mécanique de l’IPJ" sizes="(min-width: 1024px) 45vw, 100vw" className="photo-zoom" />
          </div>
          <div className="absolute -bottom-8 right-6 max-w-xs rounded-2xl border bg-card p-5 shadow-lift">
            <Motto />
          </div>
        </Reveal>
        <div>
          <SectionTitle eyebrow="Pourquoi l’IPJ" title={<>Plus qu’un diplôme : <span className="text-primary">un métier.</span></>}
            text={SCHOOL.presentation} />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {ADMISSION.advantages.map((a, i) => {
              const Icon = ADVANTAGE_ICONS[i];
              return (
                <Reveal as="li" key={a.title} delay={i * 90} className="lift-card p-5">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon aria-hidden className="h-5 w-5" /></span>
                  <h3 className="mt-3 font-bold">{a.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{a.text}</p>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── Accroche : l'atelier ──────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
        <div className="parallax-media absolute inset-0 -z-20"><Photo name="ipj-decoupe-laser" alt="" sizes="100vw" /></div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/50" />
        <div className="container py-24 sm:py-32">
          <Reveal>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-highlight">L’atelier, notre salle de classe</p>
            <p className="mt-4 max-w-4xl font-display text-[2.1rem] font-extrabold leading-[1.05] [font-stretch:108%] sm:text-5xl lg:text-6xl">
              Ici, on ne regarde pas les machines tourner. <span className="text-highlight">On les fait tourner.</span>
            </p>
          </Reveal>
          <ul className="mt-10 grid max-w-4xl gap-px overflow-hidden rounded-2xl border border-ink-foreground/15 bg-ink-foreground/15 sm:grid-cols-3">
            {[
              { k: "Jusqu’à 80 jours", v: "de formation en entreprise chaque année" },
              { k: "Commande numérique", v: "des machines de production pour les travaux pratiques" },
              { k: "Formateurs", v: "issus de l’industrie, coachs et tuteurs" },
            ].map((x, i) => (
              <Reveal as="li" key={x.k} delay={i * 110} className="bg-ink/80 p-5 backdrop-blur">
                <p className="font-display text-xl font-extrabold text-highlight">{x.k}</p>
                <p className="mt-1 text-sm text-ink-foreground/80">{x.v}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Formations ────────────────────────────────────────────── */}
      <section id="formations" className="blueprint-light border-y bg-muted/40 py-20">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionTitle eyebrow="Nos formations" title={<>Du BTS à la licence : <span className="text-primary">{licences.length + bts.length} parcours,</span> un même atelier.</>} text={FAMILIES.licence.text} />
            <Button asChild variant="outline"><Link href="/formations">Toutes les formations <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          </div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {licences.map((f, i) => (
              <Reveal as="li" key={f.slug} delay={(i % 3) * 90} className={i === 0 ? "lg:row-span-2" : ""}>
                <Link href={`/formations/${f.slug}`} className="group relative flex h-full min-h-[16rem] flex-col justify-end overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-soft transition-shadow duration-300 hover:shadow-lift">
                  <div className="photo-zoom absolute inset-0">
                    <SiteVisual slot={`formation-${f.slug}`} photos={photos} decorative sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
                  </div>
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
                  <div className="relative p-6">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-highlight">Licence professionnelle · {f.level}</p>
                    <h3 className="mt-1 font-display text-2xl font-extrabold">{f.short}</h3>
                    <p className="mt-2 line-clamp-3 text-sm text-ink-foreground/80">{f.summary}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-highlight">Voir la formation <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </ul>
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <Reveal className="rounded-3xl border bg-card p-6 shadow-soft">
              <h3 className="flex items-center gap-2 font-display text-xl font-extrabold"><GraduationCap aria-hidden className="h-5 w-5 text-primary" />{FAMILIES.bts.plural}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{FAMILIES.bts.text}</p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {bts.map((f) => (
                  <li key={f.slug}>
                    <Link href={`/formations/${f.slug}`} className="group flex items-center justify-between gap-2 rounded-xl border bg-background px-4 py-3 font-semibold transition-colors hover:border-primary/40 hover:text-primary">
                      BTS {f.short}<ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={120} className="grid gap-3">
              {others.map((f) => (
                <Link key={f.slug} href={`/formations/${f.slug}`} className="lift-card group flex items-center gap-4 p-4">
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl"><SiteVisual slot={`formation-${f.slug}`} photos={photos} decorative sizes="5rem" /></span>
                  <span className="min-w-0">
                    <span className="block font-bold">{f.short}</span>
                    <span className="line-clamp-2 block text-sm text-muted-foreground">{f.summary}</span>
                  </span>
                </Link>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Pédagogie ─────────────────────────────────────────────── */}
      <section className="container grid gap-12 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="self-start lg:sticky lg:top-28">
          <SectionTitle eyebrow="Notre pédagogie" title={<>On apprend le métier <span className="text-primary">en le faisant.</span></>}
            text="Une université d’entreprises : la pratique, l’entreprise et l’accompagnement personnel sont au cœur de chaque parcours." />
          <Reveal from="left" className="relative mt-8 hidden aspect-[4/5] overflow-hidden rounded-[2rem] shadow-lift lg:block">
            <div className="photo-zoom absolute inset-0"><Photo name="ipj-tableau-disjoncteurs" alt="Une armoire électrique en cours de câblage" sizes="36vw" /></div>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-transparent" />
            <p className="absolute inset-x-6 bottom-6 font-display text-lg font-bold text-white">Le câblage, la mesure, le dépannage : chaque geste s’apprend en vrai.</p>
          </Reveal>
        </div>
        <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[1.45rem] before:top-6 before:w-0.5 before:bg-gradient-to-b before:from-primary/50 before:via-highlight/50 before:to-primary/10">
          {PEDAGOGY.map((p, i) => {
            const Icon = PEDAGOGY_ICONS[i];
            return (
              <Reveal as="li" key={p.title} delay={i * 70} from="right"
                className="group relative flex gap-5 rounded-3xl p-3 transition-colors duration-300 hover:bg-card/80 sm:p-4">
                <span className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-extrabold text-highlight ring-4 ring-background transition-transform duration-300 group-hover:scale-110">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 pt-1">
                  <span className="flex items-center gap-2 font-display text-xl font-extrabold leading-snug">
                    {p.title}<Icon aria-hidden className="h-5 w-5 shrink-0 text-primary opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  </span>
                  <span className="mt-1.5 block leading-relaxed text-muted-foreground">{p.text}</span>
                </span>
              </Reveal>
            );
          })}
        </ol>
      </section>

      {/* ── Le mot du fondateur ───────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-ink py-20 text-ink-foreground">
        <div aria-hidden className="blueprint absolute inset-0 -z-10 opacity-50" />
        <span aria-hidden className="aurora right-0 top-0 h-80 w-80 bg-highlight/20" />
        <div className="container grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal from="left" className="relative mx-auto aspect-square w-full max-w-sm">
            <div aria-hidden className="absolute -inset-3 rounded-full border-2 border-dashed border-highlight/40 gear-spin" />
            <div className="relative h-full overflow-hidden rounded-full shadow-lift ring-4 ring-highlight/30">
              <SiteVisual slot="fondateur" photos={photos} alt={`${SCHOOL.founder}, fondateur de l’Institut Polytechnique Jameson`} sizes="24rem" />
            </div>
          </Reveal>
          <Reveal from="right">
            <Quote aria-hidden className="h-12 w-12 text-highlight" />
            <blockquote className="mt-4 font-display text-2xl font-bold leading-snug sm:text-3xl">{SCHOOL.founderWords}</blockquote>
            <p className="mt-6 font-bold text-highlight">{SCHOOL.founder}</p>
            <p className="text-sm text-ink-foreground/70">Fondateur de l’Institut Polytechnique Jameson</p>
            <Button asChild variant="outline-light" className="mt-8"><Link href="/institut">Découvrir l’Institut</Link></Button>
          </Reveal>
        </div>
      </section>

      {/* ── Cours en ligne ────────────────────────────────────────── */}
      {courses.length > 0 && (
        <section className="container py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionTitle eyebrow="Cours en ligne" title="Le tronc commun, aussi sur votre téléphone"
              text="Les cours d’algorithmique et d’initiation à l’informatique sont accessibles en ligne, à tout moment : leçons, exercices corrigés et suivi de progression." />
            <Button asChild variant="outline"><Link href="/cours-en-ligne">Tous les cours en ligne <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {courses.map((c, i) => <Reveal key={c.slug} delay={i * 100}><OnlineCourseCard course={c} index={i} /></Reveal>)}
          </div>
        </section>
      )}

      {/* ── Débouchés ─────────────────────────────────────────────── */}
      <section className="border-y bg-muted/40 py-20">
        <div className="container grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionTitle eyebrow="Débouchés" title={<>Là où les machines tournent, <span className="text-primary">on a besoin de vous.</span></>}
              text="Maintenance, automatisme, électricité, mécanique, qualité et sécurité : des métiers concrets, demandés dans l’industrie, l’énergie, les mines comme au port." />
            <ul className="mt-8 flex flex-wrap gap-2">
              {SECTORS.map((s) => <li key={s} className="rounded-full border bg-card px-3 py-1.5 text-sm font-semibold">{s}</li>)}
            </ul>
            <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-3xl shadow-soft">
              <SiteVisual slot="laboratoire" photos={photos} alt="Le laboratoire d’électricité et d’électronique de l’IPJ" sizes="(min-width: 1024px) 40vw, 100vw" />
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {CAREERS.map((c, i) => {
              const Icon = CAREER_ICONS[i];
              return (
                <Reveal as="li" key={c.title} delay={(i % 2) * 90} className="lift-card flex gap-4 p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-highlight/15 text-highlight-foreground dark:text-highlight"><Icon aria-hidden className="h-5 w-5" /></span>
                  <span>
                    <span className="block font-bold leading-snug">{c.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{c.text}</span>
                  </span>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── Entreprises ───────────────────────────────────────────── */}
      <section className="container py-20">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary to-ink p-8 text-primary-foreground shadow-lift sm:p-12">
          <div className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 md:block">
            <SiteVisual slot="entreprises" photos={photos} decorative sizes="50vw" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-primary via-primary/70 to-transparent" />
          </div>
          <div className="max-w-xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-highlight">Entreprises</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Formons ensemble vos futurs techniciens</h2>
            <p className="mt-4 text-primary-foreground/85">Accueillez un stagiaire, confiez un projet ou la maintenance d’une machine à nos apprenants supervisés, formez vos équipes, recrutez nos diplômés ou offrez une bourse.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="warm"><Link href="/entreprises"><Handshake className="h-4 w-4" /> Devenir partenaire</Link></Button>
              <Button asChild variant="outline-light"><Link href="/contact?sujet=entreprise">Nous écrire</Link></Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Galerie ───────────────────────────────────────────────── */}
      <section className="container pb-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle eyebrow="Galerie" title="L’Institut en images" text={gallery.length ? "Ateliers, cours, cérémonies : la vie de l’IPJ." : "Ateliers, laboratoires et machines : l’univers dans lequel nos apprenants se forment."} />
          <Button asChild variant="outline"><Link href="/galerie">Ouvrir la galerie <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
        </div>
        <ul className="mt-10 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:grid-cols-4">
          {(gallery.length ? gallery.slice(0, 6) : GALLERY_FALLBACK).map((item, i) => (
            <Reveal as="li" from="zoom" key={typeof item === "string" ? item : item.id} delay={i * 70}
              className={`group relative overflow-hidden rounded-2xl bg-muted shadow-soft ${i === 0 ? "col-span-2 row-span-2" : ""} ${i === 3 ? "md:col-span-2" : ""}`}>
              <div className="photo-zoom absolute inset-0">
                {typeof item === "string"
                  ? <Photo name={item} sizes="(min-width: 768px) 25vw, 50vw" />
                  : <img src={item.url} alt={item.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
              </div>
              {typeof item !== "string" && item.caption && (
                <p className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/80 to-transparent p-3 text-xs font-semibold text-white transition-transform duration-300 group-hover:translate-y-0">{item.caption}</p>
              )}
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ── Actualités ────────────────────────────────────────────── */}
      <section className="border-t bg-muted/40 py-20">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionTitle eyebrow="Actualités" title="La vie de l’Institut" />
            <Button asChild variant="outline"><Link href="/actualites">Toutes les actualités <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          </div>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {NEWS.map((n, i) => (
              <Reveal as="li" key={n.title} delay={i * 100} className="lift-card grid overflow-hidden sm:grid-cols-[0.8fr_1.2fr]">
                <div className="relative aspect-[4/5] bg-muted sm:aspect-auto">
                  <Image src={n.image} alt={n.alt} fill sizes="(min-width: 768px) 20vw, 100vw" className="object-cover object-top" />
                </div>
                <div className="p-6">
                  <time dateTime={n.date} className="font-mono text-xs font-bold uppercase tracking-wider text-primary">{new Date(n.date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</time>
                  <h3 className="mt-2 text-lg font-bold leading-snug">{n.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{n.text}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Admission et contact ──────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-ink py-20 text-ink-foreground">
        <div aria-hidden className="blueprint absolute inset-0 -z-10 opacity-50" />
        <span aria-hidden className="aurora -left-20 bottom-0 h-80 w-80 bg-primary/50" />
        <div className="container grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-highlight">Admission</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Rejoindre l’IPJ en quatre étapes</h2>
            <p className="mt-3 text-ink-foreground/80">Ouvert aux titulaires des {ADMISSION.baccalaureates.join(", ")}. Places limitées.</p>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {ADMISSION.steps.map((s, i) => (
                <Reveal as="li" key={s.title} delay={i * 90} className="rounded-2xl border border-ink-foreground/10 bg-ink-foreground/[0.05] p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-highlight font-display font-extrabold text-highlight-foreground">{i + 1}</span>
                  <h3 className="mt-3 font-bold">{s.title}</h3>
                  <p className="mt-1 text-sm text-ink-foreground/75">{s.text}</p>
                </Reveal>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="warm" className="shine"><Link href="/inscription">S’inscrire <ArrowRight className="ml-1 h-5 w-5" /></Link></Button>
              <Button asChild size="lg" variant="outline-light"><Link href="/connexion">Se connecter</Link></Button>
              <Button asChild size="lg" variant="ghost" className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"><Link href="/admissions">Conditions d’admission</Link></Button>
            </div>
          </div>
          <Reveal from="right" className="rounded-3xl border border-ink-foreground/10 bg-ink-foreground/[0.06] p-6 backdrop-blur sm:p-8">
            <h3 className="font-display text-2xl font-extrabold">Une question ?</h3>
            <p className="mt-2 text-sm text-ink-foreground/75">L’accueil vous répond du lundi au vendredi, de 7 h 30 à 17 h.</p>
            <ul className="mt-6 space-y-3">
              {SCHOOL.phones.map((p) => (
                <li key={p}><a href={telUrl(p)} className="flex items-center gap-3 rounded-xl border border-ink-foreground/10 p-3 font-semibold transition-colors hover:border-highlight/50"><Phone aria-hidden className="h-5 w-5 text-highlight" />{p}</a></li>
              ))}
              <li><a href={whatsappUrl(whatsapp, "Bonjour, je souhaite des informations sur les formations de l'IPJ.")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-ink-foreground/10 p-3 font-semibold transition-colors hover:border-highlight/50"><MessageCircle aria-hidden className="h-5 w-5 text-highlight" />WhatsApp<ArrowUpRight aria-hidden className="ml-auto h-4 w-4" /></a></li>
              <li><a href={SCHOOL.mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-ink-foreground/10 p-3 font-semibold transition-colors hover:border-highlight/50"><MapPin aria-hidden className="h-5 w-5 shrink-0 text-highlight" /><span>{SCHOOL.address.street}, {SCHOOL.address.district}</span><ArrowUpRight aria-hidden className="ml-auto h-4 w-4 shrink-0" /></a></li>
            </ul>
            <Button asChild variant="light" className="mt-6 w-full"><Link href="/contact"><Briefcase className="h-4 w-4" /> Formulaire de contact</Link></Button>
          </Reveal>
        </div>
      </section>
    </>
  );
}
