import { KeyRound, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/auth-forms";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage(props: { searchParams: Promise<{ next?: string; erreur?: string }> }) {
  const searchParams = await props.searchParams;
  return (
    <>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">Espace sécurisé</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold [font-stretch:106%]">Connexion</h1>
      <p className="mb-6 mt-2 text-sm leading-relaxed text-muted-foreground">
        Votre espace IPJ : cours en ligne, emploi du temps, notes et documents pour les étudiants ; gestion de l’Institut pour l’équipe.
      </p>
      {searchParams.erreur === "lien" && (
        <Alert variant="destructive" className="mb-5">
          <AlertDescription>Ce lien n’est plus valable. Demandez-en un nouveau ou connectez-vous.</AlertDescription>
        </Alert>
      )}
      <div className="rounded-2xl border bg-card p-6 shadow-soft">
        <LoginForm next={searchParams.next} />
      </div>

      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        <Link
          href="/inscription"
          className="flex items-center gap-2.5 rounded-xl border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
            <UserPlus aria-hidden className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-foreground">S’inscrire</span>
            <span className="block truncate text-[11px] text-muted-foreground">Compte étudiant</span>
          </span>
        </Link>
        <Link
          href="/demarrage"
          className="flex items-center gap-2.5 rounded-xl border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-highlight/20 text-foreground">
            <KeyRound aria-hidden className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-foreground">Entrer un code</span>
            <span className="block truncate text-[11px] text-muted-foreground">Personnel ou parent</span>
          </span>
        </Link>
      </div>
    </>
  );
}
