import { Compass } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div className="max-w-md">
        <Compass aria-hidden className="mx-auto h-10 w-10 text-primary" />
        <h1 className="mt-4 text-3xl font-bold">Page introuvable</h1>
        <p className="mt-2 text-muted-foreground">Cette page n&apos;existe pas ou n&apos;est plus disponible.</p>
        <Button asChild className="mt-6"><Link href="/">Retour à l&apos;accueil</Link></Button>
      </div>
    </main>
  );
}
