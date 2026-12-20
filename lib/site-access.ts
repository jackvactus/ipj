import "server-only";
import { getProfile } from "@/lib/auth";
import { getErpContext } from "@/lib/erp/context";

/**
 * Peut modifier le site vitrine : l'administrateur de la plateforme GNOSIS
 * (platform_admins) ou le profil « admin ». Même règle que la fonction SQL
 * can_edit_site(), qui protège réellement les données.
 */
export async function canEditSite(): Promise<boolean> {
  const profile = await getProfile();
  if (!profile?.is_active) return false;
  if (profile.role === "admin") return true;
  try {
    return (await getErpContext()).platform_admin;
  } catch {
    return false;
  }
}

export const SITE_DENIED = "Réservé à l’administrateur de la plateforme GNOSIS.";
