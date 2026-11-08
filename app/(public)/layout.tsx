import { Menu } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getProfile } from "@/lib/auth";
import { SCHOOL } from "@/lib/school";
import { SITE } from "@/lib/site";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/formation", label: "La formation" },
  { href: "/programme", label: "Programme" },
  { href: "/institut", label: "L'Institut" },
  { href: "/contact", label: "Contact" },
];

const FOOTER = [
  {
    title: "Découvrir",
    links: [
      { href: "/formation", label: "La formation" },
      { href: "/programme", label: "Le programme" },
      { href: "/inscription", label: "Créer un compte" },
      { href: "/connexion", label: "Se connecter" },
    ],
  },
  {
    title: "Aide",
    links: [
      { href: "/institut", label: "L'Institut" },
      { href: "/contact", label: "Nous contacter" },
      { href: "/verification", label: "Vérifier une attestation" },
    ],
  },
  {
    title: "Informations légales",
    links: [
      { href: "/mentions-legales", label: "Mentions légales" },
      { href: "/conditions-utilisation", label: "Conditions d'utilisation" },
      { href: "/confidentialite", label: "Politique de confidentialité" },
      { href: "/credits", label: "Crédits et licences" },
    ],
  },
];

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-lg">
        <div className="container flex h-[4.25rem] items-center justify-between gap-3">
          <Brand className="min-w-0 text-base sm:text-lg" />
          <nav aria-label="Navigation principale" className="hidden shrink-0 items-center gap-0.5 lg:flex xl:gap-1">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.95rem] font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground xl:px-3">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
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
                  <Link href="/inscription">Créer un compte</Link>
                </Button>
              </>
            )}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Ouvrir le menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetTitle>Menu</SheetTitle>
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
                      <Link href="/inscription">Créer un compte</Link>
                    </Button>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="contenu" className="flex-1">{children}</main>

      <footer className="bg-ink text-ink-foreground">
        <div className="container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <Brand className="text-lg" />
            <p className="mt-4 max-w-xs text-ink-foreground/70">{SITE.tagline}</p>
            <address className="mt-4 max-w-xs text-sm not-italic text-ink-foreground/70">
              {SCHOOL.address.district}, {SCHOOL.address.city}
              <br />
              <a href={`tel:${SCHOOL.phones[0].replace(/\s/g, "")}`} className="hover:text-ink-foreground">{SCHOOL.phones[0]}</a>
            </address>
          </div>
          {FOOTER.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="font-display font-bold">{group.title}</p>
              <ul className="mt-3 space-y-2">
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-ink-foreground/70 transition-colors hover:text-ink-foreground">{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="border-t border-ink-foreground/10 px-4 py-5 text-center text-sm text-ink-foreground/60">
          Formation élaborée à partir du {SITE.sourceCredit}.
        </p>
      </footer>
    </div>
  );
}
