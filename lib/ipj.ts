/**
 * Catalogue de l'Institut Polytechnique Jameson : formations, admission, débouchés,
 * partenariats, cours en ligne et emplacements photo du site.
 *
 * Une seule source pour le site vitrine, les tableaux de bord et les tests.
 * Ce qui n'a pas été confirmé publiquement par l'Institut n'est pas affirmé :
 * pas de tarif, pas de nom de partenaire, pas d'effectif inventé.
 */
import type { PhotoKey } from "@/lib/content/photos";

/** Textes d'origine de l'accueil : la plateforme les remplace (ERP → Site public → Page d'accueil). */
export const HOME_HERO = {
  eyebrow: "L’Université des Entreprises · Lomé",
  title: "Former les techniciens et les ingénieurs dont l’industrie a besoin.",
  text: "BTS, licences professionnelles et certifications en sciences de l’ingénieur : mécanique, électricité, électronique, automatisme et informatique industrielle, avec une large part de pratique sur des machines de production.",
  cta: "Se connecter",
};

// ─── Formations ────────────────────────────────────────────────────────

export type FormationFamily = "licence" | "bts" | "certification" | "continue";

export type Formation = {
  slug: string;
  family: FormationFamily;
  /** Intitulé complet. */
  title: string;
  /** Intitulé court, pour les cartes et les menus. */
  short: string;
  level: string;
  duration: string;
  summary: string;
  /** Ce que l'on apprend à faire. */
  skills: string[];
  /** Matières connues (emplois du temps du premier semestre 2026-2027). */
  subjects?: string[];
  careers: string[];
  photo: PhotoKey;
};

export const FAMILIES: Record<FormationFamily, { label: string; plural: string; text: string }> = {
  licence: {
    label: "Licence professionnelle",
    plural: "Licences professionnelles",
    text: "Trois ans dans le système LMD : un tronc commun scientifique et technique, puis la spécialisation, avec l'atelier et l'entreprise comme terrains d'apprentissage.",
  },
  bts: {
    label: "BTS",
    plural: "Brevets de Technicien Supérieur",
    text: "Deux ans pour devenir technicien supérieur, avec une part très large de travaux pratiques sur des équipements industriels.",
  },
  certification: {
    label: "Certification",
    plural: "Certifications professionnelles",
    text: "Des modules courts et ciblés, validés par une certification, pour être opérationnel rapidement sur un poste.",
  },
  continue: {
    label: "Formation continue",
    plural: "Formation continue et parcours courts",
    text: "Pour les salariés, les entreprises et les jeunes qui veulent changer de voie : cours du soir, sessions du samedi, passerelle et incubateur.",
  },
};

/** Tronc commun des licences, premier semestre 2026-2027. */
export const TRONC_COMMUN = [
  "Initiation à l'informatique",
  "Algorithme et structure de données",
  "Anglais : écouter et parler",
  "Français : écouter et parler",
  "Analyse de base",
  "Algèbre linéaire de base",
  "Géométrie descriptive de base",
  "Électrostatique",
] as const;

const GENIE_S1 = ["Statique appliquée", "Dessin technique", "Électrocinétique", "Communication écrite et orale"];
const INFO_S1 = ["Systèmes d'exploitation", "Calcul intégral", "Initiation à la programmation : langage C", "Architecture et technologie des ordinateurs"];

export const FORMATIONS: Formation[] = [
  {
    slug: "licence-genie-mecanique",
    family: "licence",
    title: "Licence professionnelle en Génie mécanique",
    short: "Génie mécanique",
    level: "Bac + 3",
    duration: "3 ans · 6 semestres",
    summary:
      "Concevoir, fabriquer et maintenir des systèmes mécaniques : dessin technique, résistance des matériaux, usinage conventionnel et à commande numérique, maintenance des machines.",
    skills: [
      "Lire et produire un dessin de définition",
      "Préparer et conduire un usinage, y compris sur machine à commande numérique",
      "Diagnostiquer et réparer un ensemble mécanique",
      "Organiser la maintenance préventive d'un parc machines",
    ],
    subjects: [...TRONC_COMMUN, ...GENIE_S1],
    careers: ["Technicien en mécanique industrielle", "Technicien de maintenance industrielle", "Agent des méthodes", "Chef d'atelier (avec expérience)"],
    photo: "ipj-tour-usinage",
  },
  {
    slug: "licence-genie-industriel",
    family: "licence",
    title: "Licence professionnelle en Génie industriel",
    short: "Génie industriel",
    level: "Bac + 3",
    duration: "3 ans · 6 semestres",
    summary:
      "Organiser et améliorer la production : méthodes, qualité, sécurité, maintenance et pilotage des flux, avec une vision d'ensemble de l'usine.",
    skills: [
      "Analyser un poste et un flux de production",
      "Mettre en place une démarche qualité, hygiène, sécurité et environnement",
      "Planifier la maintenance et suivre ses indicateurs",
      "Piloter une amélioration continue sur le terrain",
    ],
    subjects: [...TRONC_COMMUN, ...GENIE_S1],
    careers: ["Technicien des méthodes", "Assistant QHSE", "Animateur sécurité", "Responsable de maintenance (avec expérience)"],
    photo: "ipj-usine-automatisee",
  },
  {
    slug: "licence-genie-electrique",
    family: "licence",
    title: "Licence professionnelle en Génie électrique",
    short: "Génie électrique",
    level: "Bac + 3",
    duration: "3 ans · 6 semestres",
    summary:
      "Installer, câbler, protéger et dépanner les installations électriques industrielles, des armoires de commande aux machines et à la distribution d'énergie.",
    skills: [
      "Lire un schéma électrique et câbler une armoire",
      "Mettre en service et dépanner des moteurs et des variateurs",
      "Appliquer les règles de sécurité électrique",
      "Programmer un automate pour une commande simple",
    ],
    subjects: [...TRONC_COMMUN, ...GENIE_S1],
    careers: ["Électrotechnicien", "Automaticien", "Technicien de maintenance électrique", "Technicien d'installation"],
    photo: "ipj-armoire-electrique",
  },
  {
    slug: "licence-electronique",
    family: "licence",
    title: "Licence professionnelle en Électronique",
    short: "Électronique",
    level: "Bac + 3",
    duration: "3 ans · 6 semestres",
    summary:
      "Comprendre, tester et réparer les cartes et les systèmes électroniques, jusqu'aux équipements connectés et à l'électronique embarquée.",
    skills: [
      "Mesurer et interpréter un signal",
      "Diagnostiquer et réparer une carte électronique",
      "Mettre en œuvre un microcontrôleur et ses capteurs",
      "Assurer la maintenance d'équipements connectés",
    ],
    subjects: [...TRONC_COMMUN, ...GENIE_S1],
    careers: ["Technicien en électronique", "Technicien de maintenance des équipements connectés (IoT)", "Technicien de test et de mesure"],
    photo: "ipj-banc-electronique",
  },
  {
    slug: "licence-informatique-industrielle",
    family: "licence",
    title: "Licence professionnelle en Informatique industrielle",
    short: "Informatique industrielle",
    level: "Bac + 3",
    duration: "3 ans · 6 semestres",
    summary:
      "La programmation au service de l'usine : algorithmique, langage C, systèmes, automates et supervision, pour faire dialoguer machines et logiciels.",
    skills: [
      "Écrire un algorithme puis le programmer en C",
      "Configurer un système d'exploitation et un réseau simple",
      "Programmer un automate et une supervision",
      "Collecter et exploiter les données de production",
    ],
    subjects: [...TRONC_COMMUN, ...INFO_S1],
    careers: ["Technicien en informatique industrielle", "Automaticien", "Technicien supervision et réseaux industriels", "Développeur d'applications techniques"],
    photo: "ipj-pupitre-commande",
  },
  {
    slug: "bts-electromecanique",
    family: "bts",
    title: "BTS Électromécanique",
    short: "Électromécanique",
    level: "Bac + 2",
    duration: "2 ans",
    summary: "La double compétence mécanique et électrique pour installer, régler et maintenir les machines de production.",
    skills: ["Monter et régler un ensemble électromécanique", "Dépanner moteurs, transmissions et commandes", "Conduire une maintenance préventive"],
    careers: ["Technicien de maintenance industrielle", "Électromécanicien", "Technicien en mécatronique"],
    photo: "ipj-robots-industriels",
  },
  {
    slug: "bts-electrotechnique",
    family: "bts",
    title: "BTS Électrotechnique",
    short: "Électrotechnique",
    level: "Bac + 2",
    duration: "2 ans",
    summary: "Concevoir, réaliser et maintenir les installations électriques des bâtiments et de l'industrie, en toute sécurité.",
    skills: ["Câbler et tester une armoire électrique", "Dimensionner une protection", "Mettre en service une installation"],
    careers: ["Électrotechnicien", "Technicien d'installation électrique", "Technicien de maintenance électrique"],
    photo: "ipj-tableau-disjoncteurs",
  },
  {
    slug: "bts-electronique",
    family: "bts",
    title: "BTS Électronique",
    short: "Électronique",
    level: "Bac + 2",
    duration: "2 ans",
    summary: "Les bases solides de l'électronique analogique et numérique, du composant au système, avec de nombreux travaux pratiques de mesure et de réparation.",
    skills: ["Utiliser les appareils de mesure", "Réaliser et dépanner un montage", "Intervenir sur un équipement électronique"],
    careers: ["Technicien en électronique", "Technicien de maintenance d'équipements", "Technicien SAV"],
    photo: "ipj-banc-electronique",
  },
  {
    slug: "bts-informatique-industrielle",
    family: "bts",
    title: "BTS Informatique industrielle",
    short: "Informatique industrielle",
    level: "Bac + 2",
    duration: "2 ans",
    summary: "Programmer et maintenir les systèmes qui pilotent la production : automates, microcontrôleurs, réseaux et interfaces homme-machine.",
    skills: ["Programmer un automate et un microcontrôleur", "Mettre en réseau des équipements", "Maintenir une interface de supervision"],
    careers: ["Technicien en informatique industrielle", "Automaticien", "Technicien réseaux industriels"],
    photo: "ipj-pupitre-commande",
  },
  {
    slug: "certifications",
    family: "certification",
    title: "Certifications professionnelles : QHSE, SST, automatisme, mécatronique",
    short: "Certifications",
    level: "Tous niveaux",
    duration: "Modules courts",
    summary:
      "Des certifications ciblées pour compléter un diplôme ou valider une expérience : qualité, hygiène, sécurité et environnement (QHSE), sauvetage secourisme du travail (SST), automatisme et mécatronique.",
    skills: ["Appliquer les règles QHSE d'un site industriel", "Porter secours sur le lieu de travail", "Programmer et dépanner un système automatisé", "Intervenir sur un système mécatronique"],
    careers: ["Assistant QHSE", "Animateur sécurité", "Automaticien", "Technicien en mécatronique"],
    photo: "ipj-bras-robotique",
  },
  {
    slug: "formation-continue",
    family: "continue",
    title: "Formation continue, cours du soir et Samedis de l'IPJ",
    short: "Formation continue",
    level: "Salariés et entreprises",
    duration: "À la carte",
    summary:
      "Monter en compétences sans quitter son poste : cours du soir, sessions de 4 à 7 heures le samedi (bureautique, mécatronique, robotique, automates) et formations sur mesure pour les entreprises, y compris sur leurs propres équipements.",
    skills: ["Bureautique et outils numériques", "Automates programmables", "Robotique et mécatronique", "Maintenance des équipements industriels et connectés"],
    careers: ["Évolution de poste", "Reconversion vers l'industrie", "Polyvalence en maintenance"],
    photo: "ipj-decoupe-laser",
  },
  {
    slug: "passerelle-industrie",
    family: "continue",
    title: "Passerelle vers l'industrie",
    short: "Passerelle",
    level: "Sans prérequis technique",
    duration: "3 mois",
    summary:
      "Trois mois pour les jeunes motivés sans formation technique : découvrir les métiers, acquérir les bases de l'atelier et se préparer à entrer dans une formation de technicien.",
    skills: ["Sécurité à l'atelier", "Outillage et mesure", "Bases d'électricité et de mécanique", "Projet professionnel"],
    careers: ["Accès aux formations de technicien de l'IPJ"],
    photo: "ipj-tour-atelier",
  },
];

export const formationBySlug = (slug: string) => FORMATIONS.find((f) => f.slug === slug) ?? null;

export const formationsOf = (family: FormationFamily) => FORMATIONS.filter((f) => f.family === family);

// ─── Filières proposées à l'inscription ────────────────────────────────

export type FiliereOption = { value: string; short: string; slug: string; level: string; duration: string; photo: PhotoKey };

const filiereOption = (f: Formation, prefix: string): FiliereOption => ({
  value: prefix ? `${prefix} ${f.short}` : f.short,
  short: f.short,
  slug: f.slug,
  level: f.level,
  duration: f.duration,
  photo: f.photo,
});

export type FiliereGroup = {
  id: string;
  label: string;
  /** Onglet du formulaire d'inscription, et sa version courte pour les petits écrans. */
  tab: string;
  tabShort: string;
  hint: string;
  options: FiliereOption[];
};

/** Filières de l'inscription en ligne, par famille ; la valeur est enregistrée telle quelle dans le compte. */
export const FILIERE_GROUPS: FiliereGroup[] = [
  {
    id: "licences",
    label: "Licences professionnelles · Bac + 3",
    tab: "Licences",
    tabShort: "Licences",
    hint: "Bac + 3",
    options: formationsOf("licence").map((f) => filiereOption(f, "Licence")),
  },
  { id: "bts", label: "BTS · Bac + 2", tab: "BTS", tabShort: "BTS", hint: "Bac + 2", options: formationsOf("bts").map((f) => filiereOption(f, "BTS")) },
  {
    id: "courtes",
    label: "Certifications et formation continue",
    tab: "Certifications",
    tabShort: "Certif.",
    hint: "Courtes",
    options: FORMATIONS.filter((f) => f.family === "certification" || f.family === "continue").map((f) => filiereOption(f, "")),
  },
];

export const FILIERE_OPTIONS = FILIERE_GROUPS.flatMap((g) => g.options);

/** Filière correspondant à une formation du site (lien « S'inscrire » d'une page formation). */
export const filiereForSlug = (slug: string | undefined) => FILIERE_OPTIONS.find((o) => o.slug === slug)?.value ?? "";

export const isIpjFiliere = (value: string) => FILIERE_OPTIONS.some((o) => o.value === value);

// ─── Admission ─────────────────────────────────────────────────────────

export const ADMISSION = {
  baccalaureates: ["BAC C", "BAC D", "BAC E", "BAC F", "BAC TI"],
  steps: [
    { title: "Préinscription en ligne", text: "Remplissez le formulaire de préinscription et préparez votre relevé de notes du BAC." },
    { title: "Dépôt du dossier", text: "Le dossier se dépose en ligne ou à l'Institut. Des frais d'étude de dossier sont demandés (20 000 FCFA pour le concours 2026-2027)." },
    { title: "Concours d'entrée", text: "Les candidats sciences de l'ingénieur passent le concours d'entrée. Les places sont limitées." },
    { title: "Inscription et rentrée", text: "Les admis finalisent leur inscription. La rentrée a lieu en octobre." },
  ],
  documents: ["Relevé de notes du BAC (ou attestation)", "Pièce d'identité", "Photo d'identité récente", "Formulaire de préinscription rempli"],
  advantages: [
    { title: "Étudier à crédit", text: "Les frais de scolarité peuvent être différés jusqu'à la fin du cycle, selon les conditions de l'Institut." },
    { title: "Diplôme reconnu par l'État", text: "L'IPJ est un établissement privé d'enseignement supérieur agréé (N°050/2026/MD-ESRS/SG/DES)." },
    { title: "Une usine école bien équipée", text: "Les travaux pratiques se font sur de vraies machines de production, dont des machines à commande numérique." },
    { title: "Poursuivre ailleurs", text: "Les meilleurs étudiants peuvent poursuivre leurs études à Accra, au Maroc ou en Europe." },
  ],
} as const;

// ─── Débouchés ─────────────────────────────────────────────────────────

export const CAREERS = [
  { title: "Technicien de maintenance industrielle", text: "Il garde les machines en état de produire : maintenance préventive, diagnostic et réparation." },
  { title: "Automaticien", text: "Il programme et dépanne les automates et les systèmes de commande des lignes de production." },
  { title: "Technicien en mécatronique", text: "Il intervient sur les systèmes qui mêlent mécanique, électronique et informatique." },
  { title: "Électrotechnicien", text: "Il installe, câble et entretient les équipements électriques industriels." },
  { title: "Technicien en mécanique industrielle", text: "Il usine, monte et règle les ensembles mécaniques." },
  { title: "Assistant QHSE", text: "Il fait vivre la qualité, l'hygiène, la sécurité et l'environnement sur un site." },
  { title: "Animateur sécurité", text: "Il prévient les accidents, forme les équipes et veille au respect des consignes." },
  { title: "Technicien des équipements connectés", text: "Il installe et maintient capteurs, objets connectés et réseaux industriels (IoT)." },
] as const;

export const SECTORS = [
  "Industrie manufacturière et agroalimentaire",
  "Énergie et distribution électrique",
  "Mines, cimenteries et carrières",
  "Port, logistique et transport",
  "Bâtiment et génie climatique",
  "Télécoms et équipements connectés",
] as const;

// ─── Pédagogie ─────────────────────────────────────────────────────────

export const PEDAGOGY = [
  { title: "Apprendre en produisant", text: "Les travaux pratiques se déroulent sur des machines de production, dont des machines à commande numérique : on apprend le métier en le faisant." },
  { title: "L'entreprise comme salle de classe", text: "Jusqu'à 80 jours de formation en entreprise par an, et une formation complémentaire de deux semaines sur les équipements de l'entreprise qui recrute." },
  { title: "Des certifications en plus du diplôme", text: "QHSE, sauvetage secourisme du travail, automatisme, mécatronique : des atouts concrets sur un CV." },
  { title: "Un accompagnement personnel", text: "Formateurs issus de l'industrie, coachs et tuteurs, suivi régulier : chaque apprenant est accompagné jusqu'à l'emploi ou la création d'entreprise." },
  { title: "Le numérique au quotidien", text: "Cours en ligne, emplois du temps, notes et documents dans un espace personnel, sur ordinateur comme sur téléphone." },
  { title: "Entreprendre", text: "L'incubateur IPJ accompagne les projets de l'idée à la réalisation : numérique, industrie et micro-industrie." },
] as const;

// ─── Entreprises et partenariats ───────────────────────────────────────

export const PARTNERSHIPS = [
  { title: "Accueillir un stagiaire", text: "Proposez un lieu de stage : jusqu'à 80 jours de formation en entreprise par an, encadrés par l'Institut." },
  { title: "Devenir entreprise partenaire", text: "Partagez vos compétences et votre matériel, faites concevoir ou fabriquer des systèmes automatiques, confiez la maintenance de machines à des apprenants supervisés." },
  { title: "Former vos équipes", text: "Formation continue sur mesure, cours du soir et sessions du samedi, au besoin sur vos propres équipements." },
  { title: "Recruter nos diplômés", text: "Transmettez vos offres : l'Institut présélectionne les profils et organise une formation complémentaire sur vos équipements." },
  { title: "Devenir formateur, coach ou tuteur", text: "Professionnels de l'industrie : transmettez votre savoir-faire, ne serait-ce qu'une heure toutes les deux semaines." },
  { title: "Offrir une bourse", text: "ONG, fondations et entreprises : financez les études d'un jeune talent motivé." },
] as const;

export const INCUBATOR = {
  title: "L'incubateur IPJ",
  text: "De l'idée au projet, du projet à la réalisation : l'incubateur accompagne de façon individualisée les apprenants et les porteurs de projets dans trois domaines.",
  domains: [
    { title: "Numérique", text: "Applications, services en ligne et outils pour les entreprises." },
    { title: "Industrie", text: "Conception et fabrication de systèmes, prototypes et machines spéciales." },
    { title: "Micro-industrie", text: "Petites unités de transformation et de production locales." },
  ],
} as const;

// ─── Emploi du temps type ──────────────────────────────────────────────

/** Créneaux des emplois du temps 2026-2027, du lundi au samedi. */
export const BELL_SCHEDULE = [
  { start: "07:30", end: "08:25" },
  { start: "08:25", end: "09:20" },
  { start: "09:20", end: "09:40", pause: "Pause" },
  { start: "09:40", end: "10:35" },
  { start: "10:35", end: "11:30" },
  { start: "11:30", end: "13:00", pause: "Pause déjeuner" },
  { start: "13:00", end: "13:55" },
  { start: "13:55", end: "14:50" },
  { start: "14:50", end: "15:05", pause: "Pause" },
  { start: "15:05", end: "16:00" },
  { start: "16:00", end: "16:55" },
  { start: "16:55", end: "17:50" },
] as const;

// ─── Cours en ligne ────────────────────────────────────────────────────

export type OnlineCourse = {
  slug: string;
  code: string;
  title: string;
  url: string;
  summary: string;
  level: string;
  audience: string;
  lessons: number;
  modules: number;
  topics: string[];
};

/**
 * Cours en ligne de l'IPJ. La base (table online_courses) fait foi : cette liste
 * n'est qu'un secours si elle est injoignable, et un test vérifie qu'elles concordent.
 */
export const ONLINE_COURSES: OnlineCourse[] = [
  {
    slug: "algorithme-structures-donnees",
    code: "INF",
    title: "Algorithme et structure de données",
    url: "https://algorithme-tau.vercel.app/",
    summary:
      "De l'algorithme au programme C, puis des données aux bases relationnelles et au SQL : 64 leçons progressives, des exercices corrigés et une attestation vérifiable.",
    level: "Licence 1",
    audience: "Tronc commun des licences professionnelles (GM, GI, GE, EM, MI)",
    lessons: 64,
    modules: 16,
    topics: [
      "Histoire de l'informatique", "L'ordinateur : notions préliminaires", "Écrire un algorithme", "Du pseudo-code au langage C",
      "Données, opérateurs et instructions de base", "Structures conditionnelles", "Boucles", "Tableaux et chaînes de caractères",
      "Types personnalisés", "Bases de données et modèle relationnel", "Du langage courant au SQL", "SQL : SELECT",
      "Jointures", "Ensembles, agrégats et regroupements", "Concevoir une base de données", "Exercices de révision",
    ],
  },
  {
    slug: "initiation-informatique",
    code: "INF1120",
    title: "Initiation à l'informatique",
    url: "https://ic3-ivory.vercel.app/",
    summary:
      "Prendre en main l'ordinateur pas à pas : Windows, fichiers et dossiers, Internet, recherche, messagerie et traitement de texte. 50 leçons pour débuter sereinement.",
    level: "Débutant",
    audience: "Tronc commun · tous les étudiants de première année",
    lessons: 50,
    modules: 11,
    topics: [
      "Découvrir l'ordinateur", "La souris et le clavier", "Windows : le bureau et les fenêtres", "Dossiers, fichiers et logiciels",
      "Internet et le navigateur", "Rechercher avec Google", "La messagerie électronique", "Arborescence et téléchargements",
      "Le traitement de texte", "Organiser ses fichiers et utiliser une clé USB", "Exercices pratiques et révision",
    ],
  },
];

// ─── Photos du site ────────────────────────────────────────────────────

export type PhotoSlot = {
  slot: string;
  label: string;
  hint: string;
  /** Visuel affiché tant que l'emplacement est vide. */
  fallback: PhotoKey;
  /** Plusieurs photos (galerie) plutôt qu'une seule. */
  multiple?: boolean;
};

/**
 * Emplacements photo du site vitrine. L'administrateur y dépose les vraies photos
 * de l'Institut depuis la plateforme ; sinon le visuel d'origine reste affiché.
 */
export const PHOTO_SLOTS: PhotoSlot[] = [
  { slot: "accueil", label: "Accueil — grande image", hint: "La première image du site : l'atelier, le bâtiment ou une séance de travaux pratiques.", fallback: "ipj-atelier-cnc" },
  { slot: "accueil-atelier", label: "Accueil — l'usine école", hint: "Une machine, un poste de travail ou l'atelier en activité.", fallback: "ipj-usine-automatisee" },
  { slot: "institut", label: "L'Institut — bâtiment", hint: "La façade ou l'entrée de l'Institut à Hédzranawoé.", fallback: "ipj-pupitre-commande" },
  { slot: "fondateur", label: "L'Institut — le fondateur", hint: "Un portrait de Tettey Jameson, avec son accord.", fallback: "ipj-plans-pieces" },
  { slot: "atelier", label: "Atelier de mécanique", hint: "Tours, fraiseuses, machines à commande numérique.", fallback: "ipj-tour-atelier" },
  { slot: "laboratoire", label: "Laboratoire d'électricité et d'électronique", hint: "Bancs d'essai, armoires, appareils de mesure.", fallback: "ipj-banc-electronique" },
  { slot: "admissions", label: "Admissions", hint: "Une journée portes ouvertes, l'accueil ou une remise de diplômes.", fallback: "ipj-plans-dessin" },
  { slot: "entreprises", label: "Entreprises et partenariats", hint: "Un stage, une visite d'entreprise ou une intervention de professionnel.", fallback: "ipj-robots-industriels" },
  { slot: "incubateur", label: "Incubateur", hint: "Un prototype, un projet d'étudiant, une présentation.", fallback: "ipj-bras-robotique" },
  { slot: "cours-en-ligne", label: "Cours en ligne", hint: "Une salle informatique ou un étudiant devant son écran.", fallback: "salle-informatique" },
  { slot: "galerie", label: "Galerie (plusieurs photos)", hint: "Toutes les photos de la vie de l'Institut : cours, ateliers, cérémonies, sorties.", fallback: "ipj-decoupe-laser", multiple: true },
  ...FORMATIONS.map((f) => ({
    slot: `formation-${f.slug}`,
    label: `Formation — ${f.short}${f.family === "bts" ? " (BTS)" : f.family === "licence" ? " (Licence)" : ""}`,
    hint: `L'image de la page « ${f.title} ».`,
    fallback: f.photo,
  })),
];

export const photoSlot = (slot: string) => PHOTO_SLOTS.find((s) => s.slot === slot) ?? null;

// ─── Actualités ────────────────────────────────────────────────────────

export const NEWS = [
  {
    date: "2026-09-30",
    title: "Concours d'entrée 2026-2027 en sciences de l'ingénieur",
    text: "Le concours était ouvert aux titulaires des BAC C, D, E, F et TI. Dossier : relevé de notes du BAC, dépôt en ligne, 20 000 FCFA de frais d'étude. Clôture des dépôts le 30 septembre, rentrée en octobre 2026.",
    image: "/ipj/affiches/concours-2026-2027.jpg",
    alt: "Affiche du concours d'entrée 2026-2027 de l'Institut Polytechnique Jameson",
  },
  {
    date: "2026-09-01",
    title: "Préinscriptions 2026-2027 : étudier à crédit",
    text: "Frais de scolarité différés jusqu'à la fin du cycle, diplôme reconnu par l'État, usine bien équipée pour les travaux pratiques et poursuite d'études possible à Accra, au Maroc ou en Europe. Places limitées.",
    image: "/ipj/affiches/preinscriptions-2026-2027.jpg",
    alt: "Affiche des préinscriptions 2026-2027 de l'Institut Polytechnique Jameson",
  },
] as const;
