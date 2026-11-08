"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div className="max-w-md">
        <TriangleAlert aria-hidden className="mx-auto h-10 w-10 text-warning" />
        <h1 className="mt-4 text-3xl font-bold">Un problème est survenu</h1>
        <p className="mt-2 text-muted-foreground">Vérifiez votre connexion à Internet, puis réessayez.</p>
        <Button onClick={reset} className="mt-6">Réessayer</Button>
      </div>
    </main>
  );
}
