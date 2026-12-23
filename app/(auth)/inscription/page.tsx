import { CalendarClock, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/register-form";
import { Button } from "@/components/ui/button";
import { academicYear } from "@/lib/inscription";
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
      {settings.registrations_open ? (
        <RegisterForm defaultFiliere={filiereForSlug(filiere)} year={academicYear()} />
      ) : (
        <div className="rounded-3xl border bg-card p-6 shadow-soft">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-highlight/15 text-highlight-foreground dark:text-highlight">
            <CalendarClock aria-hidden className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold">Les inscriptions en ligne sont fermées</h1>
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
