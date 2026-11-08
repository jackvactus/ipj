import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Vrai si la clé secrète est configurée (création de comptes par l'administrateur). */
export function hasServiceKey() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Client à privilèges complets : il contourne RLS. À n'utiliser que dans une
 * action serveur ayant d'abord vérifié le rôle de l'appelant.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY n'est pas configurée.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
