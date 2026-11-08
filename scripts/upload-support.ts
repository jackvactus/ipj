import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { connect } from "./lib/db";

/**
 * Dépose les deux supports de cours PDF dans le stockage privé et les déclare comme
 * supports officiels. Chaque leçon renvoie ensuite au bon PDF, ouvert à la bonne page.
 *
 * Authentification, au choix :
 *  - SUPABASE_SERVICE_ROLE_KEY (clé secrète du projet) ;
 *  - ou ADMIN_EMAIL et ADMIN_PASSWORD, ceux d'un compte administrateur de la plateforme.
 * Alternative sans script : les déposer depuis Administration, Ressources, en cochant
 * « Support officiel » (le nom du fichier doit contenir « asd1 » ou « sql »).
 */
const SUPPORTS = [
  {
    file: join("docs", "algorithme & bases de données.pdf"),
    storagePath: "support/asd1-algorithmique.pdf",
    title: "Polycopié « Algorithmique et Structures de Données I »",
    description:
      "Le support des modules 1 à 9 (132 pages), du Dr Hafida Bouziane, Faculté des Mathématiques et Informatique, Université des Sciences et de la Technologie d'Oran Mohamed Boudiaf (USTO-MB).",
  },
  {
    file: join("docs", "Cours - Bases de données relationnelles et langage SQL.pdf"),
    storagePath: "support/sql-bases-de-donnees.pdf",
    title: "Cours « Bases de données relationnelles et langage SQL »",
    description: "Le support des modules 10 à 15 (63 pages) : modèle relationnel, algèbre relationnelle, SQL, modèle conceptuel de données.",
  },
];

async function storageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL est requise.");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey) return createClient(url, serviceKey, { auth: { persistSession: false } });

  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!anonKey || !email || !password) {
    throw new Error("Renseignez SUPABASE_SERVICE_ROLE_KEY, ou ADMIN_EMAIL et ADMIN_PASSWORD (compte administrateur).");
  }
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Connexion administrateur impossible : ${error.message}`);
  return supabase;
}

async function main() {
  const supabase = await storageClient();
  const client = await connect();
  try {
    for (const support of SUPPORTS) {
      const file = join(process.cwd(), support.file);
      if (!existsSync(file)) {
        console.warn(`Fichier absent, ignoré : ${support.file}`);
        continue;
      }
      const { error } = await supabase.storage
        .from("resources")
        .upload(support.storagePath, readFileSync(file), { contentType: "application/pdf", upsert: true });
      if (error) throw new Error(`${support.file} : ${error.message}`);

      await client.query(
        `insert into public.resources (title, description, kind, storage_path, file_size, mime_type, is_official_support)
         values ($1, $2, 'pdf', $3, $4, 'application/pdf', true)
         on conflict (storage_path) do update
           set title = excluded.title, description = excluded.description,
               file_size = excluded.file_size, is_official_support = true`,
        [support.title, support.description, support.storagePath, statSync(file).size],
      );
      console.log(`Support déposé : ${support.title}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
