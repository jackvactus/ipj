import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { Photo } from "@/components/ui/photo";
import { FIGURE_KEYS, FIGURES } from "@/lib/content/figures";
import { PHOTO_KEYS, PHOTOS } from "@/lib/content/photos";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Crédits et licences" };

export default function CreditsPage() {
  return (
    <div className="container py-12">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-extrabold">Crédits et licences</h1>
        <h2 className="mt-8 text-2xl font-bold">Contenu pédagogique</h2>
        <p className="mt-2 text-muted-foreground">
          Les cours sont élaborés à partir du {SITE.sourceCredit}. Les compléments, les actualisations et les corrections sont signalés dans chaque leçon.
        </p>
        <h2 className="mt-8 text-2xl font-bold">Figures des supports de cours</h2>
        <p className="mt-2 text-muted-foreground">Quelques figures sont reprises telles quelles des supports, avec leur provenance :</p>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-muted-foreground">
          {FIGURE_KEYS.map((key) => (
            <li key={key}>{FIGURES[key].alt} ({FIGURES[key].source}).</li>
          ))}
        </ul>
        <h2 className="mt-8 text-2xl font-bold">Logiciels</h2>
        <p className="mt-2 text-muted-foreground">
          Le bac à sable SQL utilise SQLite, compilé en WebAssembly par le projet sql.js (licence MIT). Les schémas et les entraînements interactifs ont été conçus pour cette plateforme.
        </p>
        <h2 className="mt-8 text-2xl font-bold">Polices de caractères</h2>
        <p className="mt-2 text-muted-foreground">
          Atkinson Hyperlegible (Braille Institute) et Bricolage Grotesque, sous licence SIL Open Font License.
        </p>
        <h2 className="mt-8 text-2xl font-bold">Photographies</h2>
        <p className="mt-2 text-muted-foreground">
          Les photographies proviennent d&apos;Unsplash et sont utilisées selon la{" "}
          <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline underline-offset-4">licence Unsplash</a>.
          Merci à leurs auteurs.
        </p>
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {PHOTO_KEYS.map((key) => {
          const photo = PHOTOS[key];
          return (
            <li key={key} className="surface overflow-hidden">
              <div className="relative aspect-[16/10] bg-muted">
                <Photo name={key} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" />
              </div>
              <div className="p-4">
                <p className="text-sm text-muted-foreground">{photo.alt}</p>
                <a
                  href={`https://unsplash.com/photos/${photo.page}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-bold text-primary underline-offset-4 hover:underline"
                >
                  {photo.author} <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                  <span className="sr-only">(ouvre Unsplash dans un nouvel onglet)</span>
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
