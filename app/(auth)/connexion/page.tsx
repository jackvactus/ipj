import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/auth-forms";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage(props: { searchParams: Promise<{ next?: string; erreur?: string }> }) {
  const searchParams = await props.searchParams;
  return (
    <>
      <h1 className="text-3xl font-bold">Bon retour parmi nous</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Connectez-vous pour reprendre votre formation.</p>
      {searchParams.erreur === "lien" && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>Ce lien n&apos;est plus valable. Demandez-en un nouveau ou connectez-vous.</AlertDescription>
        </Alert>
      )}
      <LoginForm next={searchParams.next} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-bold text-primary underline-offset-4 hover:underline">
          Inscrivez-vous
        </Link>
      </p>
    </>
  );
}
