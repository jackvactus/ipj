import type { Metadata } from "next";
import { getSiteSettings, publisherOf } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mentions légales" };

export default async function LegalPage() {
  const publisher = publisherOf(await getSiteSettings());
  return (
    <article className="container max-w-3xl py-12">
      <div className="lesson-prose">
        <h1 className="font-display text-4xl font-extrabold">Mentions légales</h1>
        <h2>Éditeur du site</h2>
        <p>
          {publisher.name}
          <br />
          {publisher.address}
          <br />
          Téléphone : {publisher.phone}
          <br />
          Contact : {publisher.email}
        </p>
        <h2>Directeur de la publication</h2>
        <p>{publisher.director}</p>
        <h2>Hébergement</h2>
        <p>
          Application : {SITE.host}.
          <br />
          Base de données et fichiers : Supabase Inc.
        </p>
        <h2>Propriété intellectuelle</h2>
        <p>
          Les cours sont élaborés à partir du {SITE.sourceCredit}. Les ajouts et actualisations sont signalés comme tels
          dans chaque leçon. Toute reproduction sans autorisation est interdite.
        </p>
      </div>
    </article>
  );
}
