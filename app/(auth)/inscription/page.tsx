import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Inscription" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Créez votre compte</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Il suffit d&apos;une adresse email pour commencer.</p>
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className="font-bold text-primary underline-offset-4 hover:underline">
          Connectez-vous
        </Link>
      </p>
    </>
  );
}
