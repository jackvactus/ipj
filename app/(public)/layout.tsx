import { Menu } from "lucide-react";
import Link from "next/link";
import { Kente } from "@/components/erp/kente";
import { Logo } from "@/components/erp/logo";
import { InstallButton } from "@/components/pwa/install";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getProfile } from "@/lib/auth";
import { SCHOOL } from "@/lib/school";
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
      { href: "/#domaines", label: "Les 22 modules" },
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
  const profile = await getProfile();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-3 sm:h-[4.5rem]">
          <Link href="/" aria-label="GNOSIS, accueil" className="shrink-0 text-[0.95rem] transition-opacity hover:opacity-90 sm:text-[1.05rem]">
            <Logo />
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
              <SheetContent side="right" className="flex flex-col pt-[calc(1.5rem+env(safe-area-inset-top))]">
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
              <Logo tone="clair" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-foreground/75">{SITE.tagline}</p>
            <address className="mt-4 max-w-xs text-sm not-italic text-ink-foreground/65">
              {SITE.organization} · {SCHOOL.address.city}
              <br />
              <a href={`tel:${SCHOOL.phones[0].replace(/\s/g, "")}`} className="transition-colors hover:text-ink-foreground">
                {SCHOOL.phones[0]}
              </a>
            </address>
          </div>
          {FOOTER.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="font-display text-sm font-bold uppercase tracking-wider text-highlight">{group.title}</p>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-ink-foreground/75 transition-colors hover:text-ink-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-ink-foreground/10 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 text-center text-xs text-ink-foreground/60">
          GNOSIS · Smart School ERP édité par INOV AFRIK — Lomé, Togo. Learn · Manage · Excel.
        </div>
      </footer>
    </div>
  );
}
