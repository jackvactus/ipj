"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/erp/logo";

/** URL de démarrage stable et publique du manifeste : renvoie toujours une page 200 avant d’ouvrir l’espace connecté. */
export default function PwaStartPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/tableau-de-bord?source=pwa");
  }, [router]);

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-5 py-10 text-center">
      <div className="max-w-sm">
        <Logo className="mx-auto text-xl" />
        <p className="mt-8 text-base font-bold">Ouverture de votre espace GNOSIS…</p>
        <p className="mt-2 text-sm text-muted-foreground">Si rien ne se passe, <a className="font-bold text-primary underline underline-offset-4" href="/tableau-de-bord?source=pwa">continuer vers le tableau de bord</a>.</p>
      </div>
    </main>
  );
}
