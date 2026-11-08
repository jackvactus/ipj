import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Permission, Profile, Role } from "@/lib/types";

type ProfileRow = Omit<Profile, "permissions"> & { user_permissions: { permission_code: Permission }[] | null };

/** Profil de l'utilisateur connecté, lu une seule fois par requête. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  // La signature du jeton est vérifiée localement avec la clé publique du projet :
  // c'est aussi sûr que getUser(), sans l'appel réseau. RLS protège les données.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active, avatar_path, created_at, user_permissions (permission_code)")
    .eq("id", userId)
    .single();
  if (!data) return null;
  const { user_permissions: granted, ...profile } = data as unknown as ProfileRow;
  return { ...profile, permissions: (granted ?? []).map((p) => p.permission_code) };
});

export function homeFor(role: Role) {
  if (role === "admin") return "/admin";
  if (role === "teacher") return "/enseignant";
  return "/etudiant";
}

export async function requireUser(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/connexion");
  if (!profile.is_active) redirect("/compte-desactive");
  return profile;
}

export async function requireRole(...roles: Role[]): Promise<Profile> {
  const profile = await requireUser();
  if (!roles.includes(profile.role)) redirect(homeFor(profile.role));
  return profile;
}

/**
 * Même règle que la fonction SQL has_permission : l'administrateur a tous les
 * droits, l'enseignant ceux qui lui ont été accordés, l'étudiant aucun.
 * Ce contrôle guide l'interface ; c'est RLS qui protège réellement les données.
 */
export function hasPermission(profile: Profile, code: Permission) {
  if (!profile.is_active) return false;
  return profile.role === "admin" || (profile.role === "teacher" && profile.permissions.includes(code));
}

export async function requirePermission(code: Permission): Promise<Profile> {
  const profile = await requireUser();
  if (!hasPermission(profile, code)) redirect(homeFor(profile.role));
  return profile;
}

/** Vérifie une permission dans une action serveur, sans redirection. */
export async function allowed(code: Permission) {
  const profile = await getProfile();
  return !!profile && hasPermission(profile, code);
}
