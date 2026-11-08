import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

export default function TermsPage() {
  return (
    <article className="container max-w-3xl py-12">
      <div className="lesson-prose">
        <h1 className="font-display text-4xl font-extrabold">Conditions d&apos;utilisation</h1>
        <p>
          Ces conditions s&apos;appliquent à toute personne qui utilise {SITE.name}. En créant un compte, vous les acceptez.
        </p>
        <h2>La plateforme</h2>
        <p>
          La plateforme propose une formation en ligne en algorithmique, en programmation C et en bases de données : des leçons, des exercices, des
          évaluations et une attestation de réussite.
        </p>
        <h2>Votre compte</h2>
        <ul>
          <li>Votre compte est personnel : ne le partagez pas et gardez votre mot de passe secret.</li>
          <li>Les informations que vous indiquez doivent être exactes, notamment le nom qui figurera sur votre attestation.</li>
          <li>Prévenez-nous si vous pensez que quelqu&apos;un d&apos;autre utilise votre compte.</li>
        </ul>
        <h2>Bon usage</h2>
        <p>Vous vous engagez à ne pas :</p>
        <ul>
          <li>tenter d&apos;accéder aux données d&apos;un autre utilisateur ou aux fonctions qui ne vous sont pas destinées ;</li>
          <li>perturber le fonctionnement de la plateforme ;</li>
          <li>passer une évaluation à la place d&apos;une autre personne.</li>
        </ul>
        <p>Un compte qui ne respecte pas ces règles peut être désactivé.</p>
        <h2>Évaluations et attestation</h2>
        <p>
          Les notes sont calculées automatiquement par le serveur. L&apos;attestation certifie la réussite à l&apos;examen final de
          la formation. Elle n&apos;a pas la valeur d&apos;un diplôme d&apos;État.
        </p>
        <h2>Contenus</h2>
        <p>
          Les cours sont élaborés à partir du {SITE.sourceCredit}. Ils sont destinés à votre usage personnel et ne peuvent pas être
          republiés sans autorisation. Les photographies sont créditées sur la page <Link href="/credits">Crédits et licences</Link>.
        </p>
        <h2>Disponibilité</h2>
        <p>
          Nous faisons de notre mieux pour que la plateforme reste accessible, mais elle peut être interrompue, notamment pour maintenance.
          Les conseils pratiques donnés dans les cours ne remplacent pas un avis professionnel, en particulier en matière de santé.
        </p>
        <h2>Vos données</h2>
        <p>
          Le traitement de vos données est décrit dans la <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
        <h2>Nous contacter</h2>
        <p>
          Pour toute question, utilisez le <Link href="/contact">formulaire de contact</Link>.
        </p>
      </div>
    </article>
  );
}
