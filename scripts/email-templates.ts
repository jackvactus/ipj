import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Modèles des emails envoyés par Supabase. Ce fichier est la source : il génère
 * les pages de supabase/templates, et sert à les appliquer au projet.
 *
 *   npm run emails:build                     génère les fichiers HTML
 *   SUPABASE_ACCESS_TOKEN=… npm run emails:apply   les applique au projet Supabase, avec
 *   l'adresse du site (Site URL) et les adresses de retour autorisées, d'après NEXT_PUBLIC_SITE_URL :
 *   les liens de confirmation et de mot de passe ne renvoient plus vers localhost.
 */

import { MAILS, renderMail } from "../lib/email-templates";

function build() {
  const dir = join(process.cwd(), "supabase", "templates");
  mkdirSync(dir, { recursive: true });
  for (const mail of MAILS) {
    writeFileSync(join(dir, `${mail.key}.html`), renderMail(mail));
    console.log(`supabase/templates/${mail.key}.html`);
  }
}

/** Applique les modèles au projet, avec un jeton personnel Supabase. */
async function apply() {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const ref = url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  if (!token) throw new Error("Indiquez un jeton personnel dans SUPABASE_ACCESS_TOKEN (Account > Access Tokens).");
  if (!ref) throw new Error("NEXT_PUBLIC_SUPABASE_URL n'est pas une adresse de projet Supabase.");

  const body: Record<string, string> = {};
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  if (/^https:\/\/(?!localhost|127\.)/.test(site)) {
    body.site_url = site;
    body.uri_allow_list = [`${site}/**`, "https://*.vercel.app/**", "http://localhost:3000/**"].join(",");
    console.log(`Adresse du site : ${site}`);
  } else {
    console.warn("NEXT_PUBLIC_SITE_URL n'est pas une adresse https publique : Site URL inchangée (risque de liens vers localhost).");
  }
  for (const mail of MAILS) {
    body[`mailer_subjects_${mail.key}`] = mail.subject;
    body[`mailer_templates_${mail.key}_content`] = renderMail(mail);
  }
  const response = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Supabase a refusé la mise à jour (${response.status}) : ${await response.text()}`);
  console.log(body.site_url ? "Adresse du site, adresses de retour et modèles d'emails appliqués au projet." : "Les modèles d'emails ont été appliqués au projet.");
}

const action = process.argv[2];
(action === "apply" ? apply() : Promise.resolve(build())).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
