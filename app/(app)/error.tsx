"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Une lecture a échoué : on le dit clairement, sans afficher une page trompeuse. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[60dvh] place-items-center text-center">
      <div className="max-w-md">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-warning/15 text-warning">
          <TriangleAlert aria-hidden className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-3xl font-bold">Cette page n&apos;a pas pu s&apos;afficher</h1>
        <p className="mt-2 text-muted-foreground">Vérifiez votre connexion à Internet, puis réessayez. Vos données ne sont pas perdues.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={reset}><RefreshCw aria-hidden className="mr-2 h-4 w-4" /> Réessayer</Button>
          <Button asChild variant="outline"><Link href="/tableau-de-bord">Retour à l&apos;accueil</Link></Button>
        </div>
      </div>
    </div>
  );
}
