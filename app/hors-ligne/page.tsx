import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Kente } from "@/components/erp/kente";
import { LogoMark } from "@/components/erp/logo";
import { RetryButton } from "@/components/pwa/retry-button";

export const metadata: Metadata = { title: "Hors connexion", robots: { index: false } };
export const dynamic = "force-static";

/** Affichée par le service worker quand une page ne peut pas être chargée faute de réseau. */
export default function OfflinePage() {
  return (
    <main id="contenu" className="ink-texture relative grid min-h-dvh place-items-center overflow-hidden bg-ink px-6 py-16 text-ink-foreground">
      <div className="relative z-10 mx-auto max-w-md text-center">
        <LogoMark tone="clair" className="mx-auto h-20 w-auto" />
        <span className="mx-auto mt-8 grid h-12 w-12 place-items-center rounded-full bg-ink-foreground/10">
          <WifiOff aria-hidden className="h-6 w-6 text-highlight" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold [font-stretch:108%]">Pas de connexion</h1>
        <p className="mt-3 text-ink-foreground/80">
          L’espace IPJ n’arrive pas à joindre le serveur. Vérifiez le Wi-Fi ou les données mobiles : la page se recharge
          d’elle-même dès que le réseau revient.
        </p>
        <RetryButton />
      </div>
      <Kente seed="hors-ligne" height={8} className="absolute inset-x-0 bottom-0" />
    </main>
  );
}
