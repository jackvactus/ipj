import "server-only";
import { cache } from "react";
import { filiereOf } from "@/lib/filiere";
import { createAdminClient, hasServiceKey } from "@/lib/supabase/admin";

const PER_PAGE = 1000;

/** Filière d'un seul compte : une requête ciblée, pour la fiche d'un utilisateur. */
export async function getUserFiliere(userId: string): Promise<string | null> {
  if (!hasServiceKey()) return null;
  const { data } = await createAdminClient().auth.admin.getUserById(userId);
  return filiereOf(data.user?.user_metadata);
}

/** Enregistre la filière d'un compte en conservant ses autres métadonnées. */
export async function saveUserFiliere(userId: string, filiere: string): Promise<boolean> {
  if (!hasServiceKey()) return false;
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user) return false;
  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    user_metadata: { ...data.user.user_metadata, filiere },
  });
  return !updateError;
}

/** Filière de chaque compte, lue avec la clé secrète (réservé aux pages d'administration). */
export const getFilieres = cache(async (): Promise<Map<string, string>> => {
  const result = new Map<string, string>();
  if (!hasServiceKey()) return result;
  const admin = createAdminClient();
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) break;
    for (const user of data.users) {
      const filiere = filiereOf(user.user_metadata);
      if (filiere) result.set(user.id, filiere);
    }
    if (data.users.length < PER_PAGE) break;
  }
  return result;
});
