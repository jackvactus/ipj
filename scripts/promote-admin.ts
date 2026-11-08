import { connect } from "./lib/db";

/**
 * Donne le rôle administrateur à un compte déjà inscrit.
 * Usage : npm run db:promote-admin -- personne@exemple.fr
 */
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new Error("Usage : npm run db:promote-admin -- personne@exemple.fr");
  }
  const client = await connect();
  try {
    const { rows } = await client.query<{ email: string }>(
      `update public.profiles set role = 'admin', is_active = true where lower(email) = $1 returning email`,
      [email],
    );
    if (rows.length === 0) {
      throw new Error(`Aucun compte pour ${email}. Inscrivez-vous d'abord sur le site.`);
    }
    console.log(`${rows[0].email} est maintenant administrateur.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
