/**
 * Figures reprises telles quelles des deux supports de cours : elles sont affichées
 * entières, sans recadrage, avec leur provenance. Dans une leçon : ![Légende](figure:cle).
 */
export type CourseFigure = {
  file: string;
  alt: string;
  width: number;
  height: number;
  source: string;
};

const ASD1 = "Polycopié « Algorithmique et Structures de Données I », Dr H. Bouziane, USTO-MB";
const SQL = "Cours « Bases de données relationnelles et langage SQL »";

export const FIGURES = {
  "al-khwarizmi": {
    file: "/images/cours/al-khwarizmi.jpg",
    alt: "Portrait d'Al Khwarizmi, mathématicien du IXe siècle à qui l'on doit le mot algorithme",
    width: 143,
    height: 163,
    source: `${ASD1}, figure 1.2`,
  },
  "carte-mere": {
    file: "/images/cours/carte-mere.jpg",
    alt: "Une carte mère annotée : support du processeur, emplacements mémoire DDR3, chipset, ports SATA, USB, réseau, audio, VGA et DVI",
    width: 775,
    height: 588,
    source: `${ASD1}, figure 2.3`,
  },
  "recette-crepes": {
    file: "/images/cours/recette-crepes.jpg",
    alt: "Le matériel et les ingrédients, la recette (l'algorithme) et le résultat : une crêpe",
    width: 774,
    height: 330,
    source: `${ASD1}, figure 3.1`,
  },
  "db-browser-ouvrir": {
    file: "/images/cours/db-browser-ouvrir.jpg",
    alt: "Le menu Fichier de DB Browser for SQLite, avec la commande « Ouvrir une base de données »",
    width: 711,
    height: 303,
    source: `${SQL}, figure 17`,
  },
  "db-browser-structure": {
    file: "/images/cours/db-browser-structure.jpg",
    alt: "L'onglet Structure de DB Browser for SQLite : les six tables de festival.db, leurs colonnes et leurs types",
    width: 1259,
    height: 705,
    source: `${SQL}, figure 18`,
  },
  "db-browser-billet": {
    file: "/images/cours/db-browser-billet.jpg",
    alt: "La définition de la table Billet : clé primaire, clés étrangères et contraintes ON DELETE CASCADE",
    width: 1134,
    height: 228,
    source: `${SQL}, figure 19`,
  },
  "db-browser-donnees": {
    file: "/images/cours/db-browser-donnees.jpg",
    alt: "L'onglet Parcourir les données de DB Browser for SQLite, sur la table Artiste",
    width: 623,
    height: 466,
    source: `${SQL}, figure 20`,
  },
} as const satisfies Record<string, CourseFigure>;

export type FigureKey = keyof typeof FIGURES;

export const FIGURE_KEYS = Object.keys(FIGURES) as FigureKey[];

export const isFigureKey = (key: string | null | undefined): key is FigureKey => !!key && key in FIGURES;
