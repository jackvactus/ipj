import { BadgeCheck, LockKeyhole, Smartphone } from "lucide-react";
import Link from "next/link";
import { Kente } from "@/components/erp/kente";
import { Logo, LogoMark } from "@/components/erp/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const PROMISES = [
  { icon: BadgeCheck, text: "Scolarité, notes, présences et finances au même endroit" },
  { icon: LockKeyhole, text: "Chaque rôle ne voit que ce qui le concerne, tout est tracé" },
  { icon: Smartphone, text: "Parents et élèves suivent tout depuis leur téléphone" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-ink-foreground lg:flex">
        <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 w-[34rem] -translate-y-1/2 opacity-[0.07]"><LogoMark tone="clair" className="h-auto w-full" /></div>
        <Link href="/" className="relative text-xl" aria-label="GNOSIS, accueil"><Logo tone="clair" /></Link>
        <div className="relative">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-highlight">Learn · Manage · Excel</p>
          <p className="mt-3 max-w-lg font-display text-4xl font-extrabold leading-tight [font-stretch:110%]">L’école tenue d’une seule main, de l’inscription au bulletin.</p>
          <ul className="mt-8 space-y-3">
            {PROMISES.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-ink-foreground/90">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-foreground/10"><p.icon aria-hidden className="h-[18px] w-[18px] text-highlight" /></span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-foreground/60">GNOSIS · Smart School ERP · INOV AFRIK, Lomé</p>
        <Kente seed="connexion" height={8} className="absolute inset-x-0 bottom-0" />
      </aside>
      <main id="contenu" className="flex flex-col bg-background">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link href="/" className="text-base lg:invisible" aria-label="GNOSIS, accueil"><Logo /></Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 animate-fade-up flex-col justify-center px-4 pb-12">{children}</div>
      </main>
    </div>
  );
}
