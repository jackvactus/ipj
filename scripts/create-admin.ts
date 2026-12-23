import { randomBytes } from "node:crypto";
import { connect } from "./lib/db";

/**
 * Crée un compte administrateur confirmé, ou redonne ce rôle à un compte existant.
 * Le mot de passe est généré ici, affiché une seule fois, et n'est écrit nulle part.
 * Pour imposer un mot de passe choisi (8 à 72 caractères), le passer dans la variable
 * d'environnement ADMIN_PASSWORD : il n'est alors pas affiché.
 *
 * Usage : npm run db:create-admin -- personne@exemple.fr "Prénom Nom"
 * Avec --reset-password, un compte existant reçoit un nouveau mot de passe.
 */

/** Mot de passe imposé par ADMIN_PASSWORD, sinon null. */
function chosenPassword() {
  const value = process.env.ADMIN_PASSWORD;
  if (value === undefined || value === "") return null;
  if (value.length < 8 || value.length > 72) throw new Error("ADMIN_PASSWORD doit contenir de 8 à 72 caractères.");
  return value;
}

function generatePassword() {
  // Sans caractères ambigus (0, O, l, 1), pour pouvoir le recopier sans erreur.
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(20);
  const body = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10, 15)}-${body.slice(15)}!`;
}

async function main() {
  const args = process.argv.slice(2);
  const resetPassword = args.includes("--reset-password");
  const [rawEmail, rawName] = args.filter((arg) => !arg.startsWith("--"));
  const email = rawEmail?.trim().toLowerCase();
  const fullName = rawName?.trim() || "Administrateur";
  const chosen = chosenPassword();
  if (!email || !email.includes("@")) {
    throw new Error('Usage : npm run db:create-admin -- personne@exemple.fr "Prénom Nom"');
  }

  const client = await connect();
  try {
    await client.query("begin");
    const { rows: existing } = await client.query<{ id: string }>(`select id from auth.users where lower(email) = $1`, [email]);

    if (existing.length > 0) {
      await client.query(`update public.profiles set role = 'admin', is_active = true where id = $1`, [existing[0].id]);
      const newPassword = chosen ?? (resetPassword ? generatePassword() : null);
      if (newPassword) {
        await client.query(
          `update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')), updated_at = now() where id = $1`,
          [existing[0].id, newPassword],
        );
      }
      await client.query("commit");
      console.log(`\n${email} existe déjà : ce compte est maintenant administrateur.`);
      if (chosen) {
        console.log("Son mot de passe est maintenant celui de ADMIN_PASSWORD.\n");
      } else if (newPassword) {
        console.log(`  Nouveau mot de passe : ${newPassword}`);
        console.log("\nNotez-le maintenant : il ne sera plus jamais affiché.\n");
      } else {
        console.log("Son mot de passe n'a pas changé. Utilisez --reset-password ou « Mot de passe oublié ? » si besoin.\n");
      }
      return;
    }

    const password = chosen ?? generatePassword();
    const { rows } = await client.query<{ id: string }>(
      `insert into auth.users (
         instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
         raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
         confirmation_token, recovery_token, email_change, email_change_token_new
       ) values (
         '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', $1,
         extensions.crypt($2, extensions.gen_salt('bf')), now(),
         '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', $3::text), now(), now(),
         '', '', '', ''
       ) returning id`,
      [email, password, fullName],
    );
    const id = rows[0].id;
    await client.query(
      `insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
       values ($1::text, $1::uuid, jsonb_build_object('sub', $1::text, 'email', $2::text, 'email_verified', true), 'email', now(), now(), now())`,
      [id, email],
    );
    await client.query(`update public.profiles set role = 'admin', is_active = true where id = $1`, [id]);
    await client.query("commit");

    console.log("\nCompte administrateur créé.");
    console.log(`  Adresse email : ${email}`);
    if (chosen) {
      console.log("  Mot de passe  : celui de ADMIN_PASSWORD\n");
    } else {
      console.log(`  Mot de passe  : ${password}`);
      console.log("\nNotez-le maintenant : il ne sera plus jamais affiché.\n");
    }
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
