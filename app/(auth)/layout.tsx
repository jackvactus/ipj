import { BadgeCheck, BookOpen, Clock } from "lucide-react";
import Image from "next/image";
import { Brand } from "@/components/brand";
import { CircuitLines } from "@/components/circuit-lines";
import { ThemeToggle } from "@/components/theme-toggle";
import { Photo } from "@/components/ui/photo";
import { SITE } from "@/lib/site";

const PROMISES = [
  { icon: BookOpen, text: "Des leçons claires, illustrées et progressives" },
  { icon: Clock, text: "Votre lecture reprend là où vous l'aviez laissée" },
  { icon: BadgeCheck, text: "Une attestation à la fin du parcours" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink text-ink-foreground lg:block">
        <Photo name="reseau-lumineux" alt="" priority sizes="55vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
        <CircuitLines className="absolute inset-0 h-full w-full text-sky-300/40" />
        <div className="absolute left-12 top-12">
          <Image src="/ipj/logo-blanc.png" alt={`Logo de l'${SITE.organization}`} width={150} height={140} priority className="h-auto w-36" />
          <p className="mt-3 font-display text-lg font-bold">{SITE.organization}</p>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="max-w-lg font-display text-4xl font-extrabold leading-tight">{SITE.tagline}</p>
          <ul className="mt-6 space-y-3">
            {PROMISES.map((p) => (
              <li key={p.text} className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-foreground/15 backdrop-blur"><p.icon aria-hidden className="h-[18px] w-[18px]" /></span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main id="contenu" className="soft-texture flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Brand className="text-base sm:text-lg" />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 animate-fade-up flex-col justify-center px-4 pb-12">{children}</div>
      </main>
    </div>
  );
}
