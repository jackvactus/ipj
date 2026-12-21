import { ArrowRight, Facebook, Linkedin, Menu, MessageCircle } from "lucide-react";
import Link from "next/link";
import { Kente } from "@/components/erp/kente";
import { SiteLogo } from "@/components/site-logo";
import { Motto } from "@/components/motto";
import { InstallButton } from "@/components/pwa/install";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getProfile } from "@/lib/auth";
import { MODULES } from "@/lib/erp/modules";
import { contentOf, getSiteSettings, publisherOf } from "@/lib/settings";
import { SITE } from "@/lib/site";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/#domaines", label: "Modules" },
  { href: "/#portails", label: "Rôles" },
  { href: "/formation", label: "Formation en ligne" },
  { href: "/contact", label: "Contact" },
];

const FOOTER = [
  {
    title: "GNOSIS ERP",
    links: [
      { href: "/demarrage?choix=ecole", label: "Créer une école" },
      { href: "/demarrage", label: "Rejoindre avec un code" },
      { href: "/connexion", label: "Se connecter" },
      // Compté depuis le catalogue : le pied de page suit les ajouts de modules.
      { href: "/#domaines", label: `Les ${MODULES.length} modules` },
    ],
  },
  {
    title: "Formation & Institut",
    links: [
      { href: "/formation", label: "Formation Algo & SQL" },
      { href: "/programme", label: "Le programme" },
      { href: "/institut", label: "L’Institut partenaire" },
      { href: "/verification", label: "Vérifier une attestation" },
    ],
  },
  {
    title: "Informations légales",
    links: [
      { href: "/mentions-legales", label: "Mentions légales" },
      { href: "/conditions-utilisation", label: "Conditions d’utilisation" },
      { href: "/confidentialite", label: "Politique de confidentialité" },
      { href: "/credits", label: "Crédits et licences" },
    ],
  },
];

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [profile, settings] = await Promise.all([getProfile(), getSiteSettings()]);
  const publisher = publisherOf(settings);
  const content = contentOf(settings);
  const tones = { info: "bg-primary text-primary-foreground", success: "bg-success text-success-foreground", warning: "bg-warning text-warning-foreground", highlight: "bg-highlight text-highlight-foreground" } as const;
  const socials = [
    content.social_facebook && { href: content.social_facebook, label: "Facebook", icon: Facebook },
    content.social_linkedin && { href: content.social_linkedin, label: "LinkedIn", icon: Linkedin },
    content.social_whatsapp && { href: `https://wa.me/${content.social_whatsapp.replace(/[^0-9]/g, "")}`, label: "WhatsApp", icon: MessageCircle },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Facebook }[];
  return (
    <div className="flex min-h-dvh flex-col">
      {content.banner_active && content.banner_text && (
        <div className={`px-4 py-2 text-center text-sm font-semibold ${tones[content.banner_tone] ?? tones.info}`}>
          {content.banner_link ? (
            <Link href={content.banner_link} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">{content.banner_text} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          ) : content.banner_text}
        </div>
      )}
      <header className="safe-area-top sticky top-0 z-40 border-b bg-background/90 backdrop-blur-xl">
        {/* Sous 360 px (petits iPhone), le logo rétrécit un peu pour laisser place aux trois boutons. */}
        <div className="container flex h-16 items-center justify-between gap-2 min-[360px]:gap-3 sm:h-[4.5rem]">
          <Link href="/" aria-label="GNOSIS, accueil" className="shrink-0 text-[0.8rem] transition-opacity hover:opacity-90 min-[360px]:text-[0.95rem] sm:text-[1.05rem]">
            <SiteLogo path={settings.logo_path} name={settings.organization} />
          </Link>
          <nav aria-label="Navigation principale" className="hidden shrink-0 items-center gap-0.5 lg:flex xl:gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="link-underline whitespace-nowrap rounded-lg px-3 py-2 text-[0.94rem] font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {l.label}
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
                <Button asChild variant="ghost" className="hidden sm:inline-flex">
                  <Link href="/connexion">Se connecter</Link>
                </Button>
                <Button asChild className="hidden sm:inline-flex">
                  <Link href="/demarrage?choix=ecole">Créer une école</Link>
                </Button>
              </>
            )}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Ouvrir le menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="safe-area-sheet-top flex flex-col">
                <SheetTitle>Menu GNOSIS</SheetTitle>
                <nav aria-label="Navigation mobile" className="mt-6 flex flex-col gap-1">
                  {LINKS.map((l) => (
                    <Link key={l.href} href={l.href} className="rounded-lg px-3 py-3 font-bold hover:bg-accent">
                      {l.label}
                    </Link>
                  ))}
                  <Link href={profile ? "/tableau-de-bord" : "/connexion"} className="rounded-lg px-3 py-3 font-bold hover:bg-accent">
                    {profile ? "Mon espace" : "Se connecter"}
                  </Link>
                  {!profile && (
                    <Button asChild className="mt-3">
                      <Link href="/demarrage?choix=ecole">Créer une école</Link>
                    </Button>
                  )}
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

      <footer className="relative bg-ink text-ink-foreground">
        <Kente seed="pied-de-page" height={6} />
        <div className="container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.15fr]">
          <div>
            <Link href="/" aria-label="GNOSIS, accueil" className="inline-block text-lg">
              <SiteLogo path={settings.logo_path} name={settings.organization} light />
            </Link>
            <Motto tone="clair" className="mt-5" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-foreground/75">{SITE.description}</p>
            <address className="mt-4 max-w-xs text-sm not-italic text-ink-foreground/65">
              {publisher.name} · {publisher.address}
              <br />
              {publisher.phone && <a href={`tel:${publisher.phone.replace(/\s/g, "")}`} className="tap-target transition-colors hover:text-ink-foreground">{publisher.phone}</a>}
            </address>
            {socials.length > 0 && (
              <ul className="mt-4 flex gap-2">
                {socials.map(({ href, label, icon: Icon }) => (
                  <li key={label}><a href={href} target="_blank" rel="noreferrer" aria-label={label} className="tap-square grid h-9 w-9 place-items-center rounded-full border border-ink-foreground/20 text-ink-foreground/80 transition-colors hover:border-highlight hover:text-highlight"><Icon aria-hidden className="h-4 w-4" /></a></li>
                ))}
              </ul>
            )}
          </div>
          {FOOTER.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="font-display text-sm font-bold uppercase tracking-wider text-highlight">{group.title}</p>
              {/* Sur écran tactile ou étroit, chaque lien occupe 44 px de haut : l'espacement vient de la zone elle-même. */}
              <ul className="tap-list mt-3.5 flex flex-col items-start gap-2.5 text-sm">
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="tap-target text-ink-foreground/75 transition-colors hover:text-ink-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="safe-area-bottom-spacious border-t border-ink-foreground/10 px-4 pt-5 text-center text-xs text-ink-foreground/60">
          GNOSIS · Smart School ERP édité par INOV AFRIK — Lomé, Togo. <span lang="en">{SITE.motto}</span> · {SITE.mottoFr}.
        </div>
      </footer>
    </div>
  );
}
