/**
 * Carte de l'ERP : modules, écrans et droits qui les ouvrent. Le menu, la
 * recherche (Ctrl+K) et la matrice des rôles lisent tous cette même carte.
 */
export type ErpIcon =
  | "dashboard" | "admissions" | "students" | "pedagogy" | "timetable" | "attendance" | "grades" | "finance" | "hr" | "payroll" | "discipline"
  | "health" | "library" | "transport" | "boarding" | "canteen" | "inventory" | "communication" | "documents" | "events" | "alumni" | "security"
  | "analytics" | "integrations" | "settings" | "family" | "teacher" | "platform" | "media";

export type ErpPage = { slug: string; label: string; caps?: string[]; hint?: string };
export type ErpModule = { code: string; label: string; icon: ErpIcon; caps: string[]; group: string; pages: ErpPage[] };

export const MODULES: ErpModule[] = [
  { code: "admissions", label: "Admissions", icon: "admissions", group: "Scolarité", caps: ["admissions.manage"], pages: [
    { slug: "", label: "Suivi des candidatures", hint: "Dossiers par étape" }, { slug: "candidatures", label: "Toutes les candidatures" }, { slug: "campagnes", label: "Campagnes" }] },
  { code: "scolarite", label: "Étudiants et classes", icon: "students", group: "Scolarité", caps: ["students.manage", "academic.structure"], pages: [
    { slug: "eleves", label: "Étudiants", caps: ["students.manage"] }, { slug: "classes", label: "Classes" }, { slug: "inscriptions", label: "Inscriptions", caps: ["students.manage"] },
    { slug: "familles", label: "Responsables légaux", caps: ["students.manage"] }, { slug: "urgence", label: "Contacts d'urgence", caps: ["students.manage"] },
    { slug: "besoins", label: "Besoins particuliers", caps: ["students.manage"] },
    { slug: "matieres", label: "Matières", caps: ["academic.structure"] }, { slug: "filieres", label: "Filières", caps: ["academic.structure"] },
    { slug: "coefficients", label: "Matières par filière", caps: ["academic.structure"] }, { slug: "affectations", label: "Affectations des enseignants", caps: ["academic.structure"] },
    { slug: "niveaux", label: "Niveaux", caps: ["academic.structure"] }, { slug: "cycles", label: "Cycles", caps: ["academic.structure"] },
    { slug: "annees", label: "Années scolaires", caps: ["academic.structure"] }, { slug: "periodes", label: "Trimestres et semestres", caps: ["academic.structure"] },
    { slug: "salles", label: "Salles", caps: ["academic.structure"] }, { slug: "sites", label: "Sites", caps: ["academic.structure"] },
    { slug: "departements", label: "Départements", caps: ["academic.structure"] }, { slug: "calendrier", label: "Calendrier scolaire", caps: ["academic.structure"] }] },
  { code: "pedagogie", label: "Pédagogie", icon: "pedagogy", group: "Scolarité", caps: ["pedagogy.manage"], pages: [
    { slug: "cahier", label: "Cahier de textes" }, { slug: "progressions", label: "Progressions" }, { slug: "conseils", label: "Conseils de classe" }, { slug: "decisions", label: "Décisions des conseils" }] },
  { code: "emplois-du-temps", label: "Emplois du temps", icon: "timetable", group: "Scolarité", caps: ["timetable.manage", "attendance.take"], pages: [
    { slug: "", label: "Grille et générateur" }, { slug: "creneaux", label: "Créneaux horaires", caps: ["timetable.manage"] },
    { slug: "indisponibilites", label: "Indisponibilités", caps: ["timetable.manage"] }, { slug: "remplacements", label: "Remplacements", caps: ["timetable.manage"] },
    { slug: "reservations", label: "Réservations de salles", caps: ["timetable.manage"] }] },
  { code: "presences", label: "Présences", icon: "attendance", group: "Scolarité", caps: ["attendance.take", "attendance.correct"], pages: [
    { slug: "appel", label: "Faire l'appel" }, { slug: "", label: "Feuilles d'appel" }, { slug: "justificatifs", label: "Justificatifs", caps: ["attendance.correct"] }] },
  { code: "notes", label: "Notes et bulletins", icon: "grades", group: "Scolarité", caps: ["grades.enter", "grades.validate", "grades.publish"], pages: [
    { slug: "", label: "Évaluations" }, { slug: "bulletins", label: "Conseils et bulletins", caps: ["grades.validate", "grades.publish"] },
    { slug: "appreciations", label: "Appréciations", caps: ["grades.validate", "grades.publish"] }, { slug: "baremes", label: "Barèmes", caps: ["grades.validate"] }] },
  { code: "finances", label: "Finances", icon: "finance", group: "Gestion", caps: ["finance.collect", "finance.invoice", "finance.accounting", "finance.configure", "finance.refund"], pages: [
    { slug: "encaisser", label: "Encaisser", caps: ["finance.collect"] }, { slug: "caisse", label: "Caisse du jour", caps: ["finance.collect", "finance.accounting"] },
    { slug: "factures", label: "Factures", caps: ["finance.invoice", "finance.accounting", "finance.collect"] }, { slug: "devis", label: "Devis", caps: ["finance.invoice", "finance.accounting"], hint: "Propositions chiffrées, transformées en factures" }, { slug: "paiements", label: "Paiements", caps: ["finance.collect", "finance.accounting"] },
    { slug: "relances", label: "Impayés et relances", caps: ["finance.invoice", "finance.accounting"] }, { slug: "releves", label: "Relevés de compte", caps: ["finance.invoice", "finance.collect", "finance.accounting"], hint: "Factures, règlements et solde d’un étudiant" }, { slug: "frais", label: "Types de frais", caps: ["finance.configure"] },
    { slug: "echeanciers", label: "Échéanciers", caps: ["finance.configure"] }, { slug: "tranches", label: "Tranches des échéanciers", caps: ["finance.configure"] },
    { slug: "bourses", label: "Bourses et remises", caps: ["finance.configure"] }, { slug: "depenses", label: "Dépenses", caps: ["finance.accounting"] },
    { slug: "budgets", label: "Budgets", caps: ["finance.accounting"] }, { slug: "balance", label: "Balance et journal", caps: ["finance.accounting"] }, { slug: "ecritures", label: "Écritures comptables", caps: ["finance.accounting"], hint: "Pièces comptables et opérations diverses" },
    { slug: "comptes", label: "Plan comptable", caps: ["finance.accounting"] }, { slug: "centres", label: "Centres de coût", caps: ["finance.accounting"] },
    { slug: "remboursements", label: "Remboursements", caps: ["finance.refund", "finance.accounting"] }] },
  { code: "rh", label: "Ressources humaines", icon: "hr", group: "Gestion", caps: ["hr.manage"], pages: [
    { slug: "personnel", label: "Personnel" }, { slug: "contrats", label: "Contrats" }, { slug: "conges", label: "Congés et absences" }, { slug: "pointage", label: "Pointage" },
    { slug: "evaluations", label: "Évaluations annuelles" }, { slug: "formations", label: "Formations" }, { slug: "sanctions", label: "Sanctions" }] },
  { code: "paie", label: "Paie", icon: "payroll", group: "Gestion", caps: ["payroll.manage"], pages: [
    { slug: "", label: "Campagnes de paie" }, { slug: "bulletins", label: "Bulletins de paie" }, { slug: "rubriques", label: "Rubriques et taux" },
    { slug: "elements", label: "Primes et retenues" }, { slug: "avances", label: "Avances sur salaire" }] },
  { code: "vie-scolaire", label: "Vie scolaire", icon: "discipline", group: "Vie de l'école", caps: ["discipline.manage"], pages: [
    { slug: "incidents", label: "Suivi du comportement" }, { slug: "convocations", label: "Convocations" }, { slug: "reclamations", label: "Réclamations" }] },
  { code: "sante", label: "Infirmerie", icon: "health", group: "Vie de l'école", caps: ["health.access"], pages: [
    { slug: "passages", label: "Passages" }, { slug: "dossiers", label: "Dossiers médicaux" }, { slug: "vaccinations", label: "Vaccinations" }, { slug: "certificats", label: "Certificats" }] },
  { code: "bibliotheque", label: "Bibliothèque", icon: "library", group: "Vie de l'école", caps: ["library.manage"], pages: [
    { slug: "prets", label: "Prêts et retours" }, { slug: "ouvrages", label: "Catalogue" }, { slug: "exemplaires", label: "Exemplaires" }, { slug: "reservations", label: "Réservations" }] },
  { code: "transport", label: "Transport", icon: "transport", group: "Services", caps: ["transport.manage"], pages: [
    { slug: "lignes", label: "Lignes" }, { slug: "arrets", label: "Arrêts" }, { slug: "affectations", label: "Étudiants transportés" }, { slug: "vehicules", label: "Véhicules" }, { slug: "journal", label: "Carnet de bord" }] },
  { code: "internat", label: "Internat", icon: "boarding", group: "Services", caps: ["boarding.manage"], pages: [
    { slug: "chambres", label: "Chambres" }, { slug: "lits", label: "Attribution des lits" }, { slug: "sorties", label: "Sorties" }] },
  { code: "cantine", label: "Cantine", icon: "canteen", group: "Services", caps: ["canteen.manage"], pages: [
    { slug: "menus", label: "Menus" }, { slug: "abonnements", label: "Abonnements" }, { slug: "repas", label: "Repas servis" }] },
  { code: "patrimoine", label: "Stocks et achats", icon: "inventory", group: "Services", caps: ["inventory.manage"], pages: [
    { slug: "stocks", label: "Articles en stock" }, { slug: "mouvements", label: "Mouvements" }, { slug: "demandes", label: "Demandes d'achat" },
    { slug: "commandes", label: "Bons de commande" }, { slug: "fournisseurs", label: "Fournisseurs" }, { slug: "biens", label: "Inventaire des biens" }] },
  { code: "communication", label: "Communication", icon: "communication", group: "Relations", caps: ["communications.send"], pages: [
    { slug: "circulaires", label: "Circulaires et annonces" }, { slug: "sondages", label: "Sondages" }, { slug: "rendez-vous", label: "Rendez-vous" },
    { slug: "notifications", label: "Messages envoyés" }, { slug: "modeles", label: "Modèles de messages" }] },
  { code: "documents", label: "Documents", icon: "documents", group: "Relations", caps: ["documents.issue"], pages: [
    { slug: "emis", label: "Documents émis" }, { slug: "demandes", label: "Demandes des familles" }, { slug: "archives", label: "Archives" }] },
  { code: "mediatheque", label: "Médiathèque", icon: "media", group: "Relations", caps: ["media.manage", "communications.send", "attendance.take", "grades.enter"], pages: [
    { slug: "", label: "Photos, vidéos et documents", hint: "Dossiers, aperçus et liens de partage" }] },
  { code: "evenements", label: "Événements et clubs", icon: "events", group: "Relations", caps: ["events.manage"], pages: [
    { slug: "evenements", label: "Événements" }, { slug: "inscriptions", label: "Inscriptions" }, { slug: "clubs", label: "Clubs" }, { slug: "membres", label: "Membres des clubs" }] },
  { code: "anciens", label: "Anciens et stages", icon: "alumni", group: "Relations", caps: ["alumni.manage"], pages: [
    { slug: "anciens", label: "Anciens étudiants" }, { slug: "entreprises", label: "Entreprises" }, { slug: "stages", label: "Stages" }, { slug: "offres", label: "Offres" }] },
  { code: "securite", label: "Accès et sécurité", icon: "security", group: "Relations", caps: ["access.manage"], pages: [
    { slug: "scan", label: "Contrôle des entrées" }, { slug: "visiteurs", label: "Visiteurs" }, { slug: "badges", label: "Badges" },
    { slug: "passages", label: "Journal des passages" }, { slug: "incidents", label: "Incidents" }] },
  { code: "parametres", label: "Administration", icon: "settings", group: "Administration", caps: ["settings.manage", "establishment.manage", "audit.view", "integrations.manage"], pages: [
    { slug: "", label: "Vue d'ensemble", hint: "Réglages, état de la configuration, activité" },
    { slug: "apparence", label: "Apparence", caps: ["settings.manage"], hint: "Thème, palette et confort de lecture" },
    { slug: "documents", label: "Factures, devis et reçus", caps: ["establishment.manage"], hint: "Logo, mentions légales, banque" },
    { slug: "etablissement", label: "Établissement et modules", caps: ["establishment.manage"] }, { slug: "comptes", label: "Comptes et invitations", caps: ["settings.manage"] },
    { slug: "roles", label: "Rôles et permissions", caps: ["settings.manage"] }, { slug: "audit", label: "Journal d'audit", caps: ["audit.view"] },
    { slug: "integrations", label: "API et paiements en ligne", caps: ["integrations.manage"] }, { slug: "champs", label: "Champs personnalisés", caps: ["settings.manage"] },
    { slug: "importation", label: "Importation des données" }, { slug: "sauvegardes", label: "Sauvegardes", caps: ["establishment.manage"], hint: "Export .sql et .dump" },
    { slug: "diagnostic", label: "Diagnostic du système", caps: ["establishment.manage"], hint: "Base, migrations, stockage, sauvegardes" },
    { slug: "donnees", label: "Données et réinitialisation", caps: ["establishment.manage"] }] },
];

/** Code de module ERP correspondant à une entrée de la carte (pour les modules activables). */
export const MODULE_SWITCH: Record<string, string> = { parametres: "", "vie-scolaire": "vie-scolaire" };

export const ACTIONS = [
  { code: "voir", label: "Voir" }, { code: "ajouter", label: "Ajouter" }, { code: "modifier", label: "Modifier" },
  { code: "archiver", label: "Archiver" }, { code: "exporter", label: "Exporter" }, { code: "valider", label: "Valider" },
] as const;

export const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur", director: "Direction", director_of_studies: "Directeur des études", secretary: "Secrétariat", teacher: "Enseignant",
  accountant: "Comptable", cashier: "Caissier", hr: "Ressources humaines", payroll: "Gestionnaire de paie", librarian: "Bibliothécaire",
  nurse: "Infirmier", security_officer: "Agent de sécurité", service_staff: "Services", support: "Assistance technique", parent: "Parent", student: "Étudiant",
};

/** Tableaux de bord disponibles et droit nécessaire pour les ouvrir. */
export const DASHBOARDS: { role: string; label: string; cap: string | null }[] = [
  { role: "director", label: "Direction", cap: "analytics.view" },
  { role: "director_of_studies", label: "Études", cap: "pedagogy.manage" },
  { role: "secretary", label: "Secrétariat", cap: "admissions.manage" },
  { role: "teacher", label: "Enseignant", cap: null },
  { role: "accountant", label: "Comptabilité", cap: "finance.accounting" },
  { role: "cashier", label: "Caisse", cap: "finance.collect" },
  { role: "hr", label: "RH", cap: "hr.manage" },
  { role: "payroll", label: "Paie", cap: "payroll.manage" },
  { role: "librarian", label: "Bibliothèque", cap: "library.manage" },
  { role: "nurse", label: "Infirmerie", cap: "health.access" },
  { role: "security_officer", label: "Sécurité", cap: "access.manage" },
  { role: "service_staff", label: "Services", cap: "inventory.manage" },
];

/** Droits qui ouvrent la consultation de la médiathèque ; media.manage seul permet d'y déposer. */
export const MEDIA_READ_CAPS = ["media.manage", "communications.send", "attendance.take", "grades.enter"];

export const pageHref = (module: string, slug: string) => (slug ? `/erp/${module}/${slug}` : `/erp/${module}`);

/** Le module est-il ouvert à ces droits, et activé dans l'établissement ? */
export function moduleVisible(m: ErpModule, caps: string[], enabled: string[]) {
  const on = m.code === "parametres" || enabled.includes(m.code) || (m.code === "scolarite" && enabled.includes("scolarite"));
  return on && m.caps.some((c) => caps.includes(c));
}

export function pageVisible(p: ErpPage, m: ErpModule, caps: string[]) {
  return (p.caps ?? m.caps).some((c) => caps.includes(c));
}
