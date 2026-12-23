import { ArrowRight, ChevronDown, Clock, Facebook, Linkedin, LogIn, Mail, MapPin, Menu, UserPlus, MessageCircle, Phone, Youtube } from "lucide-react";
import Link from "next/link";
import { Kente } from "@/components/erp/kente";
import { Motto } from "@/components/motto";
import { InstallButton } from "@/components/pwa/install";
import { SiteLogo } from "@/components/site-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getProfile } from "@/lib/auth";
import { FAMILIES, formationsOf } from "@/lib/ipj";
import { SCHOOL, telUrl, whatsappUrl } from "@/lib/school";
import { contentOf, getSiteSettings, publisherOf } from "@/lib/settings";
import { SITE } from "@/lib/site";

type NavItem = { href: string; label: string; children?: { href: string; label: string; text?: string }[] };

const NAV: NavItem[] = [
  {
    href: "/institut", label: "L’Institut", children: [
      { href: "/institut", label: "Présentation", text: "Notre histoire, notre pédagogie, nos valeurs" },
      { href: "/galerie", label: "Galerie", text: "L’Institut en images" },
      { href: "/actualites", label: "Actualités", text: "Concours, rentrées, événements" },
    ],
  },
  {
    href: "/formations", label: "Formations", children: [
      { href: "/formations#licence", label: FAMILIES.licence.plural, text: "Bac + 3 · 5 spécialités" },
      { href: "/formations#bts", label: FAMILIES.bts.plural, text: "Bac + 2 · 4 spécialités" },
      { href: "/formations/certifications", label: "Certifications", text: "QHSE, SST, automatisme, mécatronique" },
      { href: "/formations#continue", label: "Formation continue", text: "Cours du soir, samedis, passerelle" },
    ],
  },
  { href: "/admissions", label: "Admissions" },
  { href: "/entreprises", label: "Entreprises" },
  { href: "/cours-en-ligne", label: "Cours en ligne" },
  { href: "/contact", label: "Contact" },
];

const FOOTER = [
  {
    title: "Formations",
    links: [
      ...formationsOf("licence").map((f) => ({ href: `/formations/${f.slug}`, label: `Licence ${f.short}` })),
      { href: "/formations#bts", label: "BTS (4 spécialités)" },
      { href: "/formations/certifications", label: "Certifications" },
      { href: "/formations/formation-continue", label: "Formation continue" },
    ],
  },
  {
    title: "L’Institut",
    links: [
      { href: "/institut", label: "Présentation" },
      { href: "/admissions", label: "Admissions" },
      { href: "/entreprises", label: "Entreprises et partenariats" },
      { href: "/cours-en-ligne", label: "Cours en ligne" },
      { href: "/galerie", label: "Galerie" },
      { href: "/actualites", label: "Actualités" },
    ],
  },
  {
    title: "Espace numérique",
    links: [
      { href: "/connexion", label: "Se connecter" },
      { href: "/inscription", label: "S’inscrire" },
      { href: "/demarrage", label: "Rejoindre avec un code" },
      { href: "/verification", label: "Vérifier une attestation" },
      { href: "/mentions-legales", label: "Mentions légales" },
      { href: "/confidentialite", label: "Confidentialité" },
      { href: "/credits", label: "Crédits et licences" },
    ],
  },
];

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [profile, settings] = await Promise.all([getProfile(), getSiteSettings()]);
  const publisher = publisherOf(settings);
  const content = contentOf(settings);
  const tones = { info: "bg-primary text-primary-foreground", success: "bg-success text-success-foreground", warning: "bg-warning text-warning-foreground", highlight: "bg-highlight text-highlight-foreground" } as const;
  const whatsapp = content.social_whatsapp || SCHOOL.whatsapp;
  const socials = [
    { href: content.social_facebook || SCHOOL.socials[0].href, label: "Facebook", icon: Facebook },
    { href: SCHOOL.socials[1].href, label: "YouTube", icon: Youtube },
    { href: content.social_linkedin || SCHOOL.socials[3].href, label: "LinkedIn", icon: Linkedin },
    { href: whatsappUrl(whatsapp), label: "WhatsApp", icon: MessageCircle },
  ];
  const phones = (settings.phone || SCHOOL.phones.join(" · ")).split(/\s*[·/]\s*/).filter(Boolean);
  const email = settings.contact_email || SCHOOL.email;

  return (
    <div className="flex min-h-dvh flex-col">
      {content.banner_active && content.banner_text && (
        <div className={`px-4 py-2 text-center text-sm font-semibold ${tones[content.banner_tone] ?? tones.info}`}>
          {content.banner_link ? (
            <Link href={content.banner_link} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">{content.banner_text} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          ) : content.banner_text}
        </div>
      )}

      {/* Barre d'information : contacts directs, masquée sur mobile où le menu les reprend. */}
      <div className="hidden border-b bg-ink text-ink-foreground/80 md:block">
        <div className="container flex h-9 items-center justify-between gap-4 text-xs font-semibold">
          <p className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="h-3.5 w-3.5 text-highlight" />Hédzranawoé, Lomé</span>
            <span className="hidden items-center gap-1.5 lg:inline-flex"><Clock aria-hidden className="h-3.5 w-3.5 text-highlight" />Lun – ven · 7 h 30 – 17 h</span>
          </p>
          <p className="flex items-center gap-4">
            <a href={telUrl(phones[0] ?? SCHOOL.phones[0])} className="inline-flex items-center gap-1.5 hover:text-ink-foreground"><Phone aria-hidden className="h-3.5 w-3.5 text-highlight" />{phones[0] ?? SCHOOL.phones[0]}</a>
            <a href={`mailto:${email}`} className="hidden items-center gap-1.5 hover:text-ink-foreground lg:inline-flex"><Mail aria-hidden className="h-3.5 w-3.5 text-highlight" />{email}</a>
            <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink-foreground"><MessageCircle aria-hidden className="h-3.5 w-3.5 text-highlight" />WhatsApp</a>
          </p>
        </div>
      </div>

      <header className="safe-area-top sticky top-0 z-40 border-b bg-background/90 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-2 min-[360px]:gap-3 sm:h-[4.5rem]">
          <Link href="/" aria-label="Institut Polytechnique Jameson, accueil" className="min-w-0 shrink text-[0.72rem] transition-opacity hover:opacity-90 min-[360px]:text-[0.8rem] sm:text-[0.95rem]">
            <SiteLogo path={settings.logo_path} name={settings.organization} />
          </Link>
          <nav aria-label="Navigation principale" className="hidden shrink-0 items-center gap-0.5 xl:flex">
            {NAV.map((item) => item.children ? (
              <div key={item.href} className="group relative">
                <Link href={item.href} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-[0.92rem] font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground group-focus-within:text-foreground">
                  {item.label}<ChevronDown aria-hidden className="h-4 w-4 transition-transform duration-200 group-hover:rotate-180" />
                </Link>
                <div className="invisible absolute left-0 top-full z-50 w-80 translate-y-2 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  <ul className="overflow-hidden rounded-2xl border bg-popover p-2 shadow-lift">
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-accent">
                          <span className="block text-sm font-bold">{c.label}</span>
                          {c.text && <span className="block text-xs text-muted-foreground">{c.text}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link key={item.href} href={item.href} className="link-underline whitespace-nowrap rounded-lg px-3 py-2 text-[0.92rem] font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <InstallButton variant="icon" />
            <ThemeToggle />
            {profile ? (
              <Button asChild className="hidden sm:inline-flex">
                <Link href="/tableau-de-bord">Mon espace</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" className="hidden md:inline-flex">
                  <Link href="/inscription"><UserPlus className="h-4 w-4" /> S’inscrire</Link>
                </Button>
                <Button asChild variant="warm" className="shine hidden sm:inline-flex">
                  <Link href="/connexion"><LogIn className="h-4 w-4" /> Se connecter</Link>
                </Button>
              </>
            )}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Ouvrir le menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="safe-area-sheet-top flex flex-col overflow-y-auto">
                <SheetTitle>Institut Polytechnique Jameson</SheetTitle>
                <nav aria-label="Navigation mobile" className="mt-4 flex flex-col gap-0.5">
                  <Link href="/" className="rounded-lg px-3 py-2.5 font-bold hover:bg-accent">Accueil</Link>
                  {NAV.map((item) => (
                    <div key={item.href}>
                      <Link href={item.href} className="block rounded-lg px-3 py-2.5 font-bold hover:bg-accent">{item.label}</Link>
                      {item.children && (
                        <ul className="mb-1 ml-3 border-l pl-2">
                          {item.children.filter((c) => c.href !== item.href).map((c) => (
                            <li key={c.href}><Link href={c.href} className="block rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground">{c.label}</Link></li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                  <Button asChild variant="warm" className="mt-3">
                    <Link href={profile ? "/tableau-de-bord" : "/connexion"}><LogIn className="h-4 w-4" /> {profile ? "Mon espace" : "Se connecter"}</Link>
                  </Button>
                  {!profile && (
                    <Button asChild variant="outline" className="mt-2">
                      <Link href="/inscription"><UserPlus className="h-4 w-4" /> S’inscrire</Link>
                    </Button>
                  )}
                  <Button asChild variant="outline" className="mt-2">
                    <a href={whatsappUrl(whatsapp, "Bonjour, je souhaite des informations sur les formations de l'IPJ.")} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> Écrire sur WhatsApp</a>
                  </Button>
                  <InstallButton className="mt-2" />
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="contenu" className="flex-1">
        {children}
      </main>

      {/* Bouton WhatsApp flottant : le canal le plus utilisé par les familles et les candidats. */}
      <a
        href={whatsappUrl(whatsapp, "Bonjour, je souhaite des informations sur les formations de l'IPJ.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Écrire à l’IPJ sur WhatsApp"
        className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lift transition-transform duration-300 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span aria-hidden className="absolute inset-0 animate-pulse-ring rounded-full bg-[#25D366]/60" />
        <MessageCircle aria-hidden className="relative h-7 w-7" />
      </a>

      <footer className="relative bg-ink text-ink-foreground">
        <Kente seed="pied-de-page" height={6} />
        <div className="container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" aria-label="Institut Polytechnique Jameson, accueil" className="inline-block text-base">
              <SiteLogo path={settings.logo_path} name={settings.organization} light />
            </Link>
            <Motto tone="clair" className="mt-5" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-foreground/75">{SITE.description}</p>
            <address className="mt-5 space-y-2 text-sm not-italic text-ink-foreground/75">
              <p className="flex gap-2"><MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-highlight" /><span>{publisher.address}</span></p>
              <p className="flex gap-2"><Phone aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-highlight" /><span className="flex flex-wrap gap-x-3">{phones.map((p) => <a key={p} href={telUrl(p)} className="tap-target hover:text-ink-foreground">{p}</a>)}</span></p>
              <p className="flex gap-2"><Mail aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-highlight" /><a href={`mailto:${email}`} className="tap-target break-all hover:text-ink-foreground">{email}</a></p>
              <p className="flex gap-2"><Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-highlight" /><span>Lundi – vendredi, 7 h 30 – 17 h</span></p>
            </address>
            <ul className="mt-5 flex gap-2">
              {socials.map(({ href, label, icon: Icon }) => (
                <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="tap-square grid h-10 w-10 place-items-center rounded-full border border-ink-foreground/20 text-ink-foreground/80 transition-colors hover:border-highlight hover:text-highlight"><Icon aria-hidden className="h-4 w-4" /></a></li>
              ))}
            </ul>
          </div>
          {FOOTER.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="font-display text-sm font-bold uppercase tracking-wider text-highlight">{group.title}</p>
              <ul className="tap-list mt-3.5 flex flex-col items-start gap-2.5 text-sm">
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="tap-target text-ink-foreground/75 transition-colors hover:text-ink-foreground">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="safe-area-bottom-spacious border-t border-ink-foreground/10 px-4 pt-5 text-center text-xs leading-relaxed text-ink-foreground/60">
          © {new Date().getFullYear()} {SCHOOL.name} ({SCHOOL.shortName}) — {SCHOOL.kind}, Lomé, Togo.
          {" "}Établissement privé d’enseignement supérieur agréé · {SCHOOL.accreditation.number}. {SITE.motto} · {SITE.mottoFr}.
        </div>
      </footer>
    </div>
  );
}
