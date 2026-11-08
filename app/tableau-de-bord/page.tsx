import { redirect } from "next/navigation";
import { homeFor, requireUser } from "@/lib/auth";

/** Point d'entrée après connexion : oriente vers l'espace correspondant au rôle. */
export default async function DashboardRedirect() {
  const profile = await requireUser();
  redirect(homeFor(profile.role));
}
