import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Choisissez un nouveau mot de passe</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Il doit contenir au moins 8 caractères.</p>
      <ResetPasswordForm />
    </>
  );
}
