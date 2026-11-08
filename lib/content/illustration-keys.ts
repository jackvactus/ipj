import { TRACE_KEYS } from "./traces";

/** Clés des schémas vectoriels animés disponibles (components/course/illus). */
export const ILLUSTRATION_KEYS = [
  // Histoire et architecture de l'ordinateur
  "generations",
  "frise-informatique",
  "algorithme-principe",
  "couches-ordinateur",
  "von-neumann",
  "bus-systeme",
  "memoire-mots",
  "cycle-instruction",
  "disque-dur",
  "systeme-exploitation",
  // Algorithmique et langage C
  "recette-algorithme",
  "riviere",
  "structure-algorithme",
  "identificateur",
  "types-instructions",
  "organigramme-symboles",
  "organigramme-moyenne",
  "qualites-algorithme",
  "chaine-compilation",
  "compilateur-interpreteur",
  "structure-programme-c",
  "variable-memoire",
  "types-c",
  "priorite-operateurs",
  "trace-memoire-ecran",
  "entrees-sorties",
  "si-alors",
  "si-sinon",
  "choix-multiple",
  "branchement",
  "tant-que",
  "faire-tant-que",
  "boucle-pour",
  "boucles-imbriquees",
  "break-continue",
  "tableau-1d",
  "matrice",
  "chaine-memoire",
  "decalage-insertion",
  "enumeration",
  "structure-champs",
  "struct-union",
  // Bases de données et SQL
  "sgbd-niveaux",
  "ram-disque",
  "arbre-playlists",
  "relationnel-playlists",
  "anatomie-table",
  "cles",
  "schema-festival",
  "langage-vers-sql",
  "selection-projection",
  "algebre-composition",
  "select-anatomie",
  "produit-cartesien",
  "jointure",
  "auto-jointure",
  "index-arbre",
  "ensembles",
  "group-by",
  "where-having",
  "mcd-festival",
  "cardinalites",
  "classes-associations",
  "table-liaison",
] as const;

export type IllustrationKey = (typeof ILLUSTRATION_KEYS)[number];

/**
 * Entraînements interactifs insérables dans une leçon : ![Titre](widget:cle).
 *  - sql, sql-playlists : bac à sable SQL sur la base d'exemple ;
 *  - sql-ordre-execution : les étapes d'exécution d'une requête avec GROUP BY et HAVING ;
 *  - hanoi : les tours de Hanoï ;
 *  - trace-… : la trace pas à pas d'un algorithme du cours (lib/content/traces.ts).
 */
export const WIDGET_KEYS: readonly string[] = ["sql", "sql-playlists", "sql-ordre-execution", "hanoi", ...TRACE_KEYS];

/** Types d'encadrés reconnus dans le Markdown des leçons. */
export const CALLOUT_KINDS: readonly string[] = ["attention", "info", "astuce", "miseajour", "complement", "correction"];
