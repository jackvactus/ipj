import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/auth-forms";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage(props: { searchParams: Promise<{ next?: string; erreur?: string }> }) {
  const searchParams = await props.searchParams;
  return (
    <>
      <h1 className="text-3xl font-bold">Connexion</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Accédez à votre établissement : tableau de bord, classes, finances, suivi des enfants.</p>
      {searchParams.erreur === "lien" && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>Ce lien n&apos;est plus valable. Demandez-en un nouveau ou connectez-vous.</AlertDescription>
        </Alert>
      )}
      <LoginForm next={searchParams.next} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore d&apos;accès ?{" "}
        <Link href="/demarrage" className="font-bold text-primary underline-offset-4 hover:underline">
          Créer une école ou entrer un code
        </Link>
      </p>
    </>
  );
}
