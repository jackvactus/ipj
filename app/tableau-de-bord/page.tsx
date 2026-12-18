import { redirect } from "next/navigation";
import { homeFor, requireUser } from "@/lib/auth";
import { erpHome } from "@/lib/erp/context";

/**
 * Point d'entrée après connexion. Une personne rattachée à un établissement
 * va dans GNOSIS ; l'administrateur de la plateforme d'apprentissage garde son
 * espace ; un nouveau compte sans établissement passe par « Démarrage ».
 */
export default async function DashboardRedirect({ searchParams }: { searchParams: Promise<{ lms?: string }> }) {
  const profile = await requireUser();
  const { lms } = await searchParams;
  if (lms) redirect(homeFor(profile.role));
  const erp = await erpHome();
  if (erp) redirect(erp);
  redirect(profile.role === "admin" ? homeFor(profile.role) : "/demarrage");
}
