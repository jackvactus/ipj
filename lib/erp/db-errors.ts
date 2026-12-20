/** Message clair pour une erreur de la base. Les messages métier (P0001) sont déjà rédigés en français. */
export function explain(error: { code?: string; message?: string; details?: string } | null): string {
  if (!error) return "L'opération a échoué.";
  if (error.code === "23505") return "Cet élément existe déjà (doublon).";
  if (error.code === "23503") return "Cet élément est lié à d'autres données et ne peut pas être modifié ainsi.";
  if (error.code === "23514") return "Une valeur n'est pas acceptée : vérifiez les champs.";
  if (error.code === "23502") return "Un champ obligatoire est vide.";
  if (error.code === "42501") return error.message?.includes("rôle") ? error.message : "Vous n'avez pas les droits nécessaires pour cette opération.";
  if (error.code === "P0001" || error.code === "P0002") return error.message ?? "Opération refusée.";
  if (error.code === "22P02" || error.code === "22007" || error.code === "22008") return "Une valeur n'a pas le bon format (date, nombre).";
  return error.message ? `L'opération a échoué : ${error.message}` : "L'opération a échoué.";
}
