import { BadgeCheck, LockKeyhole, Smartphone } from "lucide-react";
import Link from "next/link";
import { Kente } from "@/components/erp/kente";
import { Logo, LogoMark } from "@/components/erp/logo";
import { Motto } from "@/components/motto";
import { ThemeToggle } from "@/components/theme-toggle";
import { Photo } from "@/components/ui/photo";

const PROMISES = [
  { icon: BadgeCheck, text: "Emploi du temps, notes, présences et paiements au même endroit" },
  { icon: LockKeyhole, text: "Chaque profil ne voit que ce qui le concerne, tout est tracé" },
  { icon: Smartphone, text: "Étudiants et familles suivent tout depuis leur téléphone" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[1.06fr_1fr]">
      <aside className="ink-texture relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-ink-foreground lg:flex">
        <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 w-[34rem] -translate-y-1/2 opacity-[0.06]">
          <LogoMark tone="clair" className="h-auto w-full" />
        </div>
        <Link href="/" className="relative inline-block w-fit text-xl transition-opacity hover:opacity-90" aria-label="IPJ, accueil">
          <Logo tone="clair" />
        </Link>
        <div className="relative my-8 space-y-6">
          <div>
            <Motto tone="clair" />
            <p className="mt-4 max-w-lg font-display text-4xl font-extrabold leading-tight [font-stretch:110%]">
              Votre espace IPJ : cours, notes, emploi du temps et documents au même endroit.
            </p>
          </div>

          <div className="relative aspect-[16/9] max-w-md overflow-hidden rounded-2xl border border-white/10 shadow-lift">
            <Photo name="ipj-robots-industriels" sizes="448px" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
            <p className="absolute bottom-3 left-4 right-4 text-xs font-medium text-white/90">
              Ateliers, cours en ligne et suivi personnel · Hédzranawoé, Lomé
            </p>
          </div>

          <ul className="space-y-3">
            {PROMISES.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-sm text-ink-foreground/90">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-foreground/10">
                  <p.icon aria-hidden className="h-4 w-4 text-highlight" />
                </span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-foreground/60">Institut Polytechnique Jameson · L’Université des Entreprises · Lomé</p>
        <Kente seed="connexion" height={8} className="absolute inset-x-0 bottom-0" />
      </aside>
      <main id="contenu" className="flex min-w-0 flex-col bg-background">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link href="/" className="text-base lg:invisible" aria-label="IPJ, accueil">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="hidden text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground sm:inline">
              Retour à l’accueil
            </Link>
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 animate-fade-up flex-col justify-center px-5 pb-12">
          {children}
        </div>
      </main>
    </div>
  );
}
