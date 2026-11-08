import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Lien temporaire vers une photo de profil : le dossier des photos reste privé. */
export async function avatarUrl(path: string | null) {
  if (!path) return null;
  const { data } = await (await createClient()).storage.from("avatars").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
