import { BadgeCheck, Clock, GraduationCap, Mail, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { PageHero } from "@/components/ipj/page-hero";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { SCHOOL, telUrl, whatsappUrl } from "@/lib/school";
import { contentOf, getSiteSettings } from "@/lib/settings";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contacter l’Institut Polytechnique Jameson à Lomé : adresse à Hédzranawoé (face à l’OTR), téléphones, WhatsApp, e-mail et horaires d’ouverture.",
};

const SUBJECTS: Record<string, string> = {
  entreprise: "Partenariat entreprise",
  admission: "Demande d’admission",
  formation: "Renseignements sur une formation",
};

const SHORTCUTS = [
  { icon: GraduationCap, href: "/admissions", title: "Admissions", text: "Conditions, étapes et questions fréquentes." },
  { icon: BadgeCheck, href: "/verification", title: "Vérifier une attestation", text: "Saisissez le code inscrit sur le document." },
];

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string }> }) {
  const [{ sujet }, photos, settings] = await Promise.all([searchParams, getSitePhotos(), getSiteSettings()]);
  const content = contentOf(settings);
  const phones = (settings.phone || SCHOOL.phones.join(" · ")).split(/\s*[·/]\s*/).filter(Boolean);
  const email = settings.contact_email || SCHOOL.email;
  const whatsapp = content.social_whatsapp || SCHOOL.whatsapp;

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={<>Parlons de <span className="text-highlight">votre projet</span></>}
        text="Une question sur une formation, une admission, un partenariat ? L’équipe de l’IPJ vous répond par téléphone, par WhatsApp ou par écrit."
        crumbs={[{ href: "/contact", label: "Contact" }]}
        slot="institut"
        photos={photos}
      >
        <Button asChild variant="warm"><a href={whatsappUrl(whatsapp, "Bonjour, je souhaite des informations sur l'IPJ.")} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a></Button>
        <Button asChild variant="outline-light"><a href={telUrl(phones[0] ?? SCHOOL.phones[0])}><Phone className="h-4 w-4" /> Appeler</a></Button>
      </PageHero>

      <div className="container grid gap-10 py-14 lg:grid-cols-[1.2fr_0.8fr]">
        <Reveal>
          <h2 className="font-display text-2xl font-extrabold">Écrivez-nous</h2>
          <p className="mb-6 mt-2 text-muted-foreground">Nous vous répondons par e-mail dans les meilleurs délais, aux heures d’ouverture.</p>
          <div className="rounded-3xl border bg-card p-5 shadow-soft sm:p-7">
            <ContactForm defaultSubject={sujet ? SUBJECTS[sujet] : undefined} />
          </div>
        </Reveal>
        <aside className="space-y-4">
          <Reveal from="right" className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="font-display text-xl font-extrabold">{SCHOOL.name}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3"><MapPin aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span>{settings.address || `${SCHOOL.address.street}, ${SCHOOL.address.district}, ${SCHOOL.address.postal}`}</span></li>
              <li className="flex gap-3"><Phone aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span className="flex flex-col">{phones.map((p) => <a key={p} href={telUrl(p)} className="font-semibold hover:text-primary">{p}</a>)}</span></li>
              <li className="flex gap-3"><MessageCircle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-primary">WhatsApp : {whatsapp}</a></li>
              <li className="flex gap-3"><Mail aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><a href={`mailto:${email}`} className="break-all font-semibold hover:text-primary">{email}</a></li>
              {SCHOOL.hours.map((h) => <li key={h.days} className="flex gap-3"><Clock aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span><strong>{h.days}</strong> : {h.time}</span></li>)}
            </ul>
            <Button asChild className="mt-5 w-full"><a href={SCHOOL.mapUrl} target="_blank" rel="noopener noreferrer"><Navigation className="h-4 w-4" /> Itinéraire vers l’IPJ</a></Button>
            <p className="mt-3 text-xs text-muted-foreground">Repère : face à l’Office Togolais des Recettes (OTR), non loin du Voltic, à Hédzranawoé.</p>
          </Reveal>
          <ul className="space-y-2">
            {SHORTCUTS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="lift-card flex items-start gap-3 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><item.icon aria-hidden className="h-5 w-5" /></span>
                  <span><span className="block font-bold">{item.title}</span><span className="block text-sm text-muted-foreground">{item.text}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
