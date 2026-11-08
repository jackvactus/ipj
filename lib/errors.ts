/**
 * Lecture d'un résultat Supabase. En cas d'erreur, la page passe par sa limite
 * d'erreur (app/(app)/error.tsx) au lieu d'afficher un écran faussement vide.
 */
export function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(`Lecture impossible : ${error.message}`);
  return data;
}

/** Comme unwrap, pour une liste qui peut être absente. */
export function rows<T>(result: { data: unknown; error: { message: string } | null }): T[] {
  return (unwrap(result) ?? []) as T[];
}

/** Message affiché à l'utilisateur pour une erreur Postgres courante. */
export function friendlyError(error: { code?: string; message?: string } | null, fallback = "L'opération a échoué.") {
  if (!error) return fallback;
  if (error.code === "23505") return "Cet élément existe déjà.";
  if (error.code === "23503") return "Cet élément est utilisé ailleurs et ne peut pas être modifié.";
  if (error.code === "42501") return "Vous n'avez pas les droits nécessaires pour cette opération.";
  return fallback;
}

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
