import type { Metadata } from "next";
import { getSiteSettings, publisherOf } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Politique de confidentialité" };

export default async function PrivacyPage() {
  const publisher = publisherOf(await getSiteSettings());
  return (
    <article className="container max-w-3xl py-12">
      <div className="lesson-prose">
        <h1 className="font-display text-4xl font-extrabold">Politique de confidentialité</h1>
        <h2>Responsable du traitement</h2>
        <p>
          {publisher.name}, joignable à l&apos;adresse {publisher.email}.
        </p>
        <h2>Données collectées</h2>
        <ul>
          <li>Votre nom et votre adresse email, à l&apos;inscription.</li>
          <li>Votre progression : leçons consultées et terminées, temps passé, position de lecture.</li>
          <li>Vos réponses et vos résultats aux évaluations.</li>
          <li>Le contenu des messages envoyés par le formulaire de contact.</li>
        </ul>
        <h2>Pourquoi ces données ?</h2>
        <p>
          Elles servent uniquement à vous donner accès à la formation, à sauvegarder votre progression, à calculer vos
          résultats et à délivrer votre attestation. Aucune donnée n&apos;est vendue ni utilisée à des fins publicitaires.
        </p>
        <h2>Qui y a accès ?</h2>
        <p>
          Vous-même, l&apos;enseignant qui vous est attribué et les administrateurs de la plateforme. Un autre étudiant
          n&apos;a jamais accès à vos données.
        </p>
        <h2>Cookies</h2>
        <p>
          Le site utilise uniquement les cookies nécessaires à votre connexion. Votre choix de thème clair ou sombre est
          conservé dans votre navigateur. Il n&apos;y a pas de cookie publicitaire ni de mesure d&apos;audience.
        </p>
        <h2>Durée de conservation</h2>
        <p>Vos données sont conservées tant que votre compte existe, puis supprimées à votre demande.</p>
        <h2>Vos droits</h2>
        <p>
          Conformément au RGPD, vous pouvez accéder à vos données, les rectifier, les supprimer ou vous opposer à leur
          traitement en écrivant à {publisher.email}. Vous pouvez aussi saisir la CNIL (www.cnil.fr).
        </p>
      </div>
    </article>
  );
}
