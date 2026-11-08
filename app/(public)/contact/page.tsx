import { BadgeCheck, CircleHelp, KeyRound, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { Photo } from "@/components/ui/photo";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Contact" };

const SHORTCUTS = [
  { icon: CircleHelp, href: "/formation", title: "Découvrir la formation", text: "Le public, les évaluations et l'attestation." },
  { icon: KeyRound, href: "/mot-de-passe-oublie", title: "Mot de passe oublié", text: "Recevez un lien pour en choisir un nouveau." },
  { icon: BadgeCheck, href: "/verification", title: "Vérifier une attestation", text: "Saisissez le code inscrit sur le document." },
];

export default function ContactPage() {
  return (
    <div className="container grid gap-10 py-12 lg:grid-cols-[1.25fr_0.75fr]">
      <div>
        <h1 className="text-4xl font-extrabold">Contactez-nous</h1>
        <p className="mb-7 mt-3 text-lg text-muted-foreground">
          Une question sur la formation, un souci avec votre compte ? Écrivez-nous.
        </p>
        <div className="surface p-5 sm:p-7">
          <ContactForm />
        </div>
      </div>
      <aside className="space-y-4">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-muted shadow-soft">
          <Photo name="bureau-lumiere" alt="" sizes="(min-width: 1024px) 26rem, 100vw" />
        </div>
        <div className="surface p-5">
          <h2 className="text-xl font-bold">{SCHOOL.name}</h2>
          <p className="mt-2 flex gap-2"><MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{SCHOOL.address.street}, {SCHOOL.address.district}, {SCHOOL.address.city}</span></p>
          <p className="mt-2 flex gap-2"><Phone aria-hidden className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{SCHOOL.phones.map((phone) => <a key={phone} href={`tel:${phone.replace(/\s/g, "")}`} className="block hover:underline">{phone}</a>)}</span></p>
          <Link href="/institut" className="mt-3 inline-block font-bold text-primary underline-offset-4 hover:underline">Découvrir l&apos;Institut</Link>
        </div>
        <h2 className="pt-2 text-xl font-bold">Avant de nous écrire</h2>
        <ul className="space-y-2">
          {SHORTCUTS.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="surface surface-hover flex items-start gap-3 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><item.icon aria-hidden className="h-[18px] w-[18px]" /></span>
                <span>
                  <span className="block font-bold">{item.title}</span>
                  <span className="block text-sm text-muted-foreground">{item.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
