import { CalendarClock, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/auth-forms";
import { Button } from "@/components/ui/button";
import { filiereForSlug } from "@/lib/ipj";
import { SCHOOL, whatsappUrl } from "@/lib/school";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte étudiant à l’Institut Polytechnique Jameson : cours en ligne, emploi du temps, notes et documents.",
};

type Props = { searchParams: Promise<{ filiere?: string }> };

export default async function RegisterPage({ searchParams }: Props) {
  const [{ filiere }, settings] = await Promise.all([searchParams, getSiteSettings()]);

  return (
    <>
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Inscription · Espace étudiant IPJ</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight [font-stretch:105%] sm:text-[2.1rem]">Créez votre compte étudiant</h1>
      <p className="mb-6 mt-2 text-muted-foreground">
        Trois étapes, deux minutes : vos cours en ligne, votre emploi du temps et vos notes vous attendent.
      </p>

      {settings.registrations_open ? (
        <RegisterForm defaultFiliere={filiereForSlug(filiere)} />
      ) : (
        <div className="rounded-3xl border bg-card p-6 shadow-soft">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-highlight/15 text-highlight-foreground dark:text-highlight">
            <CalendarClock aria-hidden className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl font-extrabold">Les inscriptions en ligne sont fermées</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Elles rouvriront à la prochaine campagne. L’accueil de l’Institut répond à vos questions du lundi au vendredi, de 7 h 30 à 17 h.
          </p>
          <Button asChild variant="outline" className="mt-5 w-full">
            <a href={whatsappUrl(SCHOOL.whatsapp, "Bonjour, je souhaite m'inscrire à l'IPJ.")} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" /> Écrire sur WhatsApp
            </a>
          </Button>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="font-bold text-primary underline-offset-4 hover:underline">
          Se connecter
        </Link>
      </p>
    </>
  );
}
