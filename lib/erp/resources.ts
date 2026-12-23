import schema from "./schema.json";

/**
 * Registre des écrans de gestion : chaque ressource relie une page de la carte
 * à une table. Les listes, fiches, formulaires et exports se construisent
 * d'après la description des tables ; la sécurité reste en base (RLS, déclencheurs).
 */
export type Column = { name: string; type: string; required: boolean; options?: string[]; ref?: string; max?: number };
export type Resource = {
  key: string;
  module: string;
  slug: string;
  table: string;
  title: string;
  singular: string;
  /** Colonnes de la liste, dans l'ordre. */
  list: string[];
  /** Colonnes cherchées par la zone de recherche. */
  search?: string[];
  /** Colonnes proposées en filtre (listes fermées et liens). */
  filters?: string[];
  order?: [string, boolean];
  /** Champs du formulaire ; par défaut toutes les colonnes modifiables. */
  form?: string[];
  /** Création réservée à un écran dédié, ou interdite. */
  create?: false | string;
  edit?: false;
  /** Filtre permanent (ex. impayés seulement). */
  where?: Record<string, string | number | boolean | null>;
  help?: string;
};

export const SCHEMA = schema as unknown as Record<string, Column[]>;
const SYSTEM = new Set(["id", "establishment_id", "created_at", "updated_at", "archived_at", "created_by"]);
/** Colonnes calculées par la base : jamais saisies. */
const COMPUTED: Record<string, string[]> = {
  persons: ["full_name", "profile_id"], student_records: ["full_name", "matricule", "person_id"], staff_records: ["full_name"],
  invoices: ["paid", "credited", "balance", "number", "status", "total", "kind", "credited_invoice_id"], payments: ["number", "status", "confirmed_at", "received_by", "cash_session_id", "verify_token", "idempotency_key"],
  quotes: ["*"], quote_lines: ["*"], report_cards: ["*"], issued_documents: ["*"], journal_entries: ["*"], journal_lines: ["*"], cash_sessions: ["*"], payroll_runs: ["*"], payslips: ["*"],
  stock_items: ["quantity"], copies: ["status"], applications: ["number", "tracking_code", "status", "submitted_at", "decision_at", "decision_by", "person_id"],
  grade_items: ["status"], attendance_sheets: ["*"], leave_requests: ["days", "reviewed_by", "status"], absence_justifications: ["reviewed_by", "reviewed_at", "status"],
  notification_jobs: ["*"], access_events: ["*"], loans: ["returned_on", "penalty", "outcome"], vehicles: ["last_latitude", "last_longitude", "last_seen_at"],
  outing_requests: ["guardian_approved_at", "left_at", "back_at"], payment_gateways: ["*"], api_keys: ["*"],
};

const R = (module: string, slug: string, table: string, title: string, singular: string, list: string[], extra: Partial<Resource> = {}): Resource => ({
  key: `${module}/${slug}`, module, slug, table, title, singular, list, search: extra.search ?? list.filter((c) => ["name", "title", "label", "full_name", "number", "code", "matricule", "family_name", "plate", "barcode"].includes(c)), ...extra,
});

export const RESOURCES: Resource[] = [
  R("admissions", "candidatures", "applications", "Candidatures", "candidature", ["number", "family_name", "given_names", "campaign_id", "status", "guardian_phone", "submitted_at"], { search: ["number", "family_name", "given_names", "guardian_phone"], filters: ["status", "campaign_id"], order: ["submitted_at", false], create: "/preinscription" }),
  R("admissions", "campagnes", "admission_campaigns", "Campagnes d'admission", "campagne", ["name", "level_id", "opens_on", "closes_on", "seats", "application_fee", "status"], { filters: ["status"] }),
  R("scolarite", "eleves", "student_records", "Étudiants", "étudiant", ["matricule", "full_name", "admitted_on", "previous_school", "status"], { search: ["full_name", "matricule"], filters: ["status"], order: ["full_name", true], create: "/erp/scolarite/eleves/nouveau", form: ["previous_school", "status", "admitted_on"] }),
  R("scolarite", "classes", "classes", "Classes", "classe", ["name", "level_id", "program_id", "homeroom_teacher_id", "room_id", "capacity"], { filters: ["level_id", "program_id"], order: ["name", true] }),
  R("scolarite", "inscriptions", "enrollments", "Inscriptions", "inscription", ["student_record_id", "class_id", "academic_year_id", "status", "enrolled_on"], { filters: ["class_id", "status"], create: "/erp/scolarite/eleves/nouveau", edit: false }),
  R("scolarite", "familles", "guardian_links", "Responsables légaux", "lien familial", ["guardian_person_id", "student_record_id", "relationship", "is_primary", "is_payer", "can_justify"], { filters: ["relationship"] }),
  R("scolarite", "urgence", "emergency_contacts", "Contacts d'urgence", "contact", ["student_record_id", "name", "phone", "relationship", "can_pickup"]),
  R("scolarite", "besoins", "student_needs", "Besoins particuliers", "besoin", ["student_record_id", "title", "visible_to_teachers"]),
  R("scolarite", "matieres", "subjects", "Matières", "matière", ["code", "name", "color"], { order: ["name", true] }),
  R("scolarite", "filieres", "programs", "Filières", "filière", ["code", "name", "cycle_id", "credential", "grading_scheme_id"]),
  R("scolarite", "coefficients", "program_subjects", "Matières par filière", "ligne", ["program_id", "level_id", "subject_id", "coefficient", "weekly_hours", "eliminatory_below"], { filters: ["program_id"] }),
  R("scolarite", "affectations", "teaching_assignments", "Affectations des enseignants", "affectation", ["class_id", "subject_id", "teacher_id", "weekly_hours"], { filters: ["class_id", "teacher_id"] }),
  R("scolarite", "niveaux", "levels", "Niveaux", "niveau", ["name", "cycle_id", "position"], { order: ["position", true] }),
  R("scolarite", "cycles", "cycles", "Cycles", "cycle", ["name", "kind", "position"], { order: ["position", true] }),
  R("scolarite", "annees", "academic_years", "Années scolaires", "année", ["label", "starts_on", "ends_on", "status"], { search: ["label"] }),
  R("scolarite", "periodes", "terms", "Trimestres et semestres", "période", ["name", "academic_year_id", "kind", "starts_on", "ends_on"], { order: ["starts_on", true] }),
  R("scolarite", "salles", "rooms", "Salles", "salle", ["name", "building", "kind", "capacity", "campus_id"], { filters: ["kind"] }),
  R("scolarite", "sites", "campuses", "Sites", "site", ["name", "address", "phone", "is_main"]),
  R("scolarite", "departements", "departments", "Départements", "département", ["name", "code", "parent_id"]),
  R("scolarite", "calendrier", "calendar_days", "Calendrier scolaire", "date", ["title", "kind", "starts_on", "ends_on"], { order: ["starts_on", true], filters: ["kind"] }),
  R("pedagogie", "cahier", "lesson_logs", "Cahier de textes", "séance", ["on_date", "class_id", "subject_id", "title", "homework", "homework_due_on"], { order: ["on_date", false], filters: ["class_id", "subject_id"] }),
  R("pedagogie", "progressions", "syllabus_units", "Progressions", "chapitre", ["position", "title", "program_id", "level_id", "subject_id", "planned_hours"], { order: ["position", true], filters: ["subject_id"] }),
  R("pedagogie", "conseils", "class_councils", "Conseils de classe", "conseil", ["class_id", "term_id", "held_on", "chair"], { order: ["held_on", false] }),
  R("pedagogie", "decisions", "council_decisions", "Décisions des conseils", "décision", ["council_id", "student_record_id", "decision", "distinction", "note"], { filters: ["decision", "distinction"] }),
  R("emplois-du-temps", "creneaux", "bell_slots", "Créneaux horaires", "créneau", ["position", "label", "starts_at", "ends_at", "is_break"], { order: ["position", true] }),
  R("emplois-du-temps", "indisponibilites", "teacher_unavailabilities", "Indisponibilités des enseignants", "indisponibilité", ["teacher_id", "weekday", "slot_id", "reason"]),
  R("emplois-du-temps", "remplacements", "substitutions", "Remplacements", "remplacement", ["on_date", "timetable_entry_id", "kind", "substitute_id", "reason"], { order: ["on_date", false] }),
  R("emplois-du-temps", "reservations", "room_bookings", "Réservations de salles", "réservation", ["room_id", "title", "starts_at", "ends_at", "status"], { order: ["starts_at", false] }),
  R("presences", "", "attendance_sheets", "Feuilles d'appel", "feuille", ["on_date", "class_id", "period_label", "subject_id", "status", "closed_at"], { order: ["on_date", false], filters: ["class_id", "status"], create: "/erp/presences/appel", edit: false }),
  R("presences", "justificatifs", "absence_justifications", "Justificatifs d'absence", "justificatif", ["student_record_id", "reason", "status", "created_at", "review_note"], { filters: ["status"], order: ["created_at", false], create: false }),
  R("notes", "", "grade_items", "Évaluations", "évaluation", ["held_on", "title", "class_id", "subject_id", "kind", "weight", "status"], { order: ["held_on", false], filters: ["class_id", "subject_id", "status"], create: "/erp/notes/nouvelle" }),
  R("notes", "bulletins", "report_cards", "Bulletins publiés", "bulletin", ["number", "student_record_id", "class_id", "term_id", "general_average", "rank", "mention", "version", "status"], { filters: ["class_id", "term_id", "status"], order: ["published_at", false], create: false, edit: false }),
  R("notes", "appreciations", "subject_remarks", "Appréciations", "appréciation", ["student_record_id", "class_id", "term_id", "subject_id", "remark"], { filters: ["class_id"] }),
  R("notes", "baremes", "grading_schemes", "Barèmes", "barème", ["code", "name", "scale_max", "pass_mark", "rank_mode", "missing_exam_policy"]),
  R("finances", "factures", "invoices", "Factures", "facture", ["number", "student_record_id", "label", "due_on", "total", "paid", "balance", "status"], { search: ["number", "label"], filters: ["status", "kind"], order: ["due_on", false], create: "/erp/finances/factures/nouvelle", edit: false }),
  R("finances", "devis", "quotes", "Devis", "devis", ["number", "client_name", "label", "issued_on", "valid_until", "total", "status"], { search: ["number", "client_name", "label"], filters: ["status"], order: ["issued_on", false], create: "/erp/finances/devis/nouveau", edit: false, help: "Un devis accepté devient une facture en un clic, sans ressaisie." }),
  R("finances", "ecritures", "journal_entries", "Écritures comptables", "écriture", ["entry_date", "number", "journal", "label", "source_type"], { search: ["number", "label"], filters: ["journal"], order: ["entry_date", false], create: "/erp/finances/ecritures/nouvelle", edit: false, help: "Chaque facture, règlement et avoir passe ici automatiquement. Les opérations diverses se saisissent à la main, équilibrées." }),
  R("finances", "paiements", "payments", "Paiements", "paiement", ["number", "student_record_id", "amount", "method", "provider", "status", "confirmed_at"], { search: ["number", "provider_ref", "payer_name"], filters: ["status", "method"], order: ["created_at", false], create: "/erp/finances/encaisser", edit: false }),
  R("finances", "relances", "invoices", "Impayés échus", "facture", ["number", "student_record_id", "label", "due_on", "balance", "status"], { search: ["number"], order: ["due_on", true], create: false, edit: false, where: { overdue: true } }),
  R("finances", "frais", "fee_types", "Types de frais", "type de frais", ["code", "name", "category", "revenue_account"]),
  R("finances", "echeanciers", "fee_plans", "Échéanciers", "échéancier", ["name", "academic_year_id", "program_id", "level_id"]),
  R("finances", "tranches", "fee_plan_lines", "Tranches des échéanciers", "tranche", ["fee_plan_id", "fee_type_id", "label", "amount", "due_on"], { order: ["due_on", true], filters: ["fee_plan_id"] }),
  R("finances", "bourses", "scholarships", "Bourses et remises", "bourse", ["student_record_id", "kind", "sponsor_name", "rate", "fee_type_id", "status"], { filters: ["kind", "status"] }),
  R("finances", "depenses", "expenses", "Dépenses", "dépense", ["spent_on", "label", "supplier_id", "account_code", "amount", "method", "status"], { order: ["spent_on", false], filters: ["status"], form: ["label", "supplier_id", "cost_center_id", "account_code", "reference", "spent_on", "due_on", "amount", "method", "status"] }),
  R("finances", "budgets", "budgets", "Budgets", "ligne budgétaire", ["label", "kind", "account_code", "planned", "academic_year_id"]),
  R("finances", "comptes", "ledger_accounts", "Plan comptable", "compte", ["code", "name", "kind"], { order: ["code", true] }),
  R("finances", "centres", "cost_centers", "Centres de coût", "centre", ["code", "name"]),
  R("finances", "remboursements", "refunds", "Remboursements", "remboursement", ["created_at", "payment_id", "amount", "reason"], { create: false, edit: false }),
  R("rh", "personnel", "staff_records", "Personnel", "membre du personnel", ["staff_number", "full_name", "job_title", "is_teacher", "hired_on", "status"], { search: ["full_name", "staff_number", "job_title"], filters: ["status", "is_teacher"], order: ["full_name", true], create: "/erp/rh/personnel/nouveau" }),
  R("rh", "contrats", "contracts", "Contrats", "contrat", ["staff_id", "kind", "category", "grade", "echelon", "base_salary", "starts_on", "ends_on", "status"], { filters: ["kind", "status"] }),
  R("rh", "conges", "leave_requests", "Congés et absences", "demande", ["staff_id", "kind", "starts_on", "ends_on", "days", "status"], { filters: ["status", "kind"], order: ["starts_on", false] }),
  R("rh", "pointage", "staff_attendance", "Pointage", "pointage", ["on_date", "staff_id", "arrived_at", "left_at", "mark", "extra_hours"], { order: ["on_date", false], filters: ["mark"] }),
  R("rh", "evaluations", "staff_evaluations", "Évaluations annuelles", "évaluation", ["evaluated_on", "staff_id", "title", "score"]),
  R("rh", "formations", "staff_trainings", "Formations", "formation", ["staff_id", "title", "provider", "starts_on", "status"]),
  R("rh", "sanctions", "staff_sanctions", "Sanctions", "sanction", ["on_date", "staff_id", "kind", "motive"]),
  R("paie", "bulletins", "payslips", "Bulletins de paie", "bulletin", ["number", "staff_id", "run_id", "gross", "deductions", "net"], { create: false, edit: false }),
  R("paie", "rubriques", "payroll_components", "Rubriques et taux", "rubrique", ["position", "code", "name", "kind", "rate", "amount", "ceiling"], { order: ["position", true], help: "Taux d'exemple : faites-les valider par votre comptable avant la première paie." }),
  R("paie", "elements", "staff_pay_items", "Primes et retenues", "élément", ["staff_id", "label", "kind", "amount", "starts_on", "ends_on"]),
  R("paie", "avances", "salary_advances", "Avances sur salaire", "avance", ["staff_id", "amount", "granted_on", "reason", "status"], { filters: ["status"] }),
  R("vie-scolaire", "incidents", "behavior_events", "Suivi du comportement", "fait", ["happened_on", "student_record_id", "kind", "title", "points", "status"], { order: ["happened_on", false], filters: ["kind", "status"] }),
  R("vie-scolaire", "convocations", "summons", "Convocations", "convocation", ["meets_at", "student_record_id", "title", "kind", "status"], { order: ["meets_at", false] }),
  R("vie-scolaire", "reclamations", "complaints", "Réclamations", "réclamation", ["received_on", "title", "author_name", "status"], { order: ["received_on", false] }),
  R("sante", "passages", "infirmary_visits", "Passages à l'infirmerie", "passage", ["visited_at", "student_record_id", "complaint", "care", "is_accident", "outcome"], { order: ["visited_at", false], filters: ["outcome"] }),
  R("sante", "dossiers", "medical_records", "Dossiers médicaux", "dossier", ["student_record_id", "blood_group", "allergies", "emergency_consent", "staff_alert"]),
  R("sante", "vaccinations", "vaccinations", "Vaccinations", "vaccination", ["student_record_id", "vaccine", "given_on", "next_due_on"]),
  R("sante", "certificats", "medical_certificates", "Certificats médicaux", "certificat", ["student_record_id", "label", "starts_on", "ends_on", "restrictions"]),
  R("bibliotheque", "ouvrages", "works", "Catalogue", "ouvrage", ["title", "authors", "category", "published_year", "shelf"], { search: ["title", "authors", "isbn"], order: ["title", true] }),
  R("bibliotheque", "exemplaires", "copies", "Exemplaires", "exemplaire", ["barcode", "work_id", "condition", "status"], { filters: ["status"] }),
  R("bibliotheque", "reservations", "holds", "Réservations", "réservation", ["work_id", "student_record_id", "status", "created_at"]),
  R("transport", "lignes", "transport_routes", "Lignes", "ligne", ["name", "vehicle_id", "departure", "return_at", "monthly_fee"]),
  R("transport", "arrets", "route_stops", "Arrêts", "arrêt", ["route_id", "position", "name", "pickup_at"], { order: ["position", true], filters: ["route_id"] }),
  R("transport", "affectations", "route_students", "Étudiants transportés", "affectation", ["student_record_id", "route_id", "stop_id", "status"], { filters: ["route_id", "status"] }),
  R("transport", "vehicules", "vehicles", "Véhicules", "véhicule", ["plate", "model", "seats", "driver_name", "insurance_until", "inspection_until", "status"]),
  R("transport", "journal", "vehicle_logs", "Carnet de bord", "entrée", ["on_date", "vehicle_id", "kind", "odometer", "quantity", "amount"], { order: ["on_date", false] }),
  R("internat", "chambres", "dorm_rooms", "Chambres", "chambre", ["building", "name", "floor", "gender", "beds", "condition"]),
  R("internat", "lits", "bed_assignments", "Attribution des lits", "attribution", ["dorm_room_id", "bed_number", "student_record_id", "starts_on", "status"], { filters: ["dorm_room_id", "status"] }),
  R("internat", "sorties", "outing_requests", "Sorties", "sortie", ["student_record_id", "reason", "leaves_at", "returns_at", "status"], { filters: ["status"], order: ["leaves_at", false] }),
  R("cantine", "menus", "menus", "Menus", "menu", ["on_date", "service", "starter", "main", "dessert", "allergens", "cost_per_meal"], { order: ["on_date", true] }),
  R("cantine", "abonnements", "meal_subscriptions", "Abonnements", "abonnement", ["student_record_id", "formula", "diet", "starts_on", "status"], { filters: ["diet", "status"] }),
  R("cantine", "repas", "meal_servings", "Repas servis", "repas", ["on_date", "student_record_id", "service"], { order: ["on_date", false] }),
  R("patrimoine", "stocks", "stock_items", "Articles en stock", "article", ["code", "name", "category", "quantity", "alert_below", "unit", "unit_cost"], { filters: ["category"] }),
  R("patrimoine", "mouvements", "stock_moves", "Mouvements de stock", "mouvement", ["on_date", "stock_item_id", "direction", "quantity", "recipient", "reference"], { order: ["on_date", false], filters: ["direction"] }),
  R("patrimoine", "demandes", "purchase_requests", "Demandes d'achat", "demande", ["title", "estimated_amount", "needed_on", "status"], { filters: ["status"] }),
  R("patrimoine", "commandes", "purchase_orders", "Bons de commande", "bon", ["number", "supplier_id", "label", "ordered_on", "amount", "status"]),
  R("patrimoine", "fournisseurs", "suppliers", "Fournisseurs", "fournisseur", ["name", "category", "contact_name", "phone", "email"]),
  R("patrimoine", "biens", "assets", "Inventaire des biens", "bien", ["tag", "name", "category", "acquired_on", "cost", "condition", "room_id"], { filters: ["category", "condition"] }),
  R("communication", "circulaires", "circulars", "Circulaires et annonces", "circulaire", ["number", "title", "kind", "audience", "published_at", "status"], { order: ["created_at", false], filters: ["kind", "status"] }),
  R("communication", "sondages", "polls", "Sondages", "sondage", ["question", "audience", "closes_on", "status"]),
  R("communication", "rendez-vous", "appointments", "Rendez-vous", "rendez-vous", ["person_id", "student_record_id", "subject", "wished_on", "scheduled_at", "status"], { filters: ["status"] }),
  R("communication", "notifications", "notification_jobs", "Messages envoyés", "message", ["created_at", "person_id", "channel", "subject", "status"], { order: ["created_at", false], filters: ["channel", "status"], create: false, edit: false }),
  R("communication", "modeles", "message_templates", "Modèles de messages", "modèle", ["code", "name", "channel", "subject"]),
  R("documents", "emis", "issued_documents", "Documents émis", "document", ["number", "kind", "student_record_id", "staff_id", "issued_at", "status"], { search: ["number"], filters: ["kind", "status"], order: ["issued_at", false], create: false, edit: false }),
  R("documents", "demandes", "document_requests", "Demandes des familles", "demande", ["created_at", "student_record_id", "kind", "motive", "status"], { filters: ["status"], create: false }),
  R("documents", "archives", "archive_files", "Archives", "archive", ["title", "category", "reference", "document_date", "retention_until"]),
  R("evenements", "evenements", "events", "Événements", "événement", ["starts_at", "title", "kind", "place", "seats", "fee", "status"], { order: ["starts_at", false] }),
  R("evenements", "inscriptions", "event_registrations", "Inscriptions aux événements", "inscription", ["event_id", "student_record_id", "consent_at", "status"]),
  R("evenements", "clubs", "clubs", "Clubs", "club", ["name", "supervisor_id", "schedule", "seats"]),
  R("evenements", "membres", "club_members", "Membres des clubs", "membre", ["club_id", "student_record_id", "role"]),
  R("anciens", "anciens", "alumni_profiles", "Anciens étudiants", "ancien", ["name", "graduation_year", "program", "situation", "employer", "city"]),
  R("anciens", "entreprises", "companies", "Entreprises partenaires", "entreprise", ["name", "sector", "city", "contact_name", "partnership"]),
  R("anciens", "stages", "internships", "Stages", "stage", ["student_record_id", "company_id", "title", "starts_on", "ends_on", "status"]),
  R("anciens", "offres", "job_offers", "Offres", "offre", ["title", "company_id", "kind", "city", "closes_on", "status"]),
  R("securite", "visiteurs", "visitors", "Visiteurs", "visiteur", ["arrived_at", "name", "kind", "purpose", "visiting", "status", "left_at"], { order: ["arrived_at", false], filters: ["status"] }),
  R("securite", "badges", "badges", "Badges", "badge", ["code", "person_id", "kind", "expires_on", "status"], { filters: ["status"] }),
  R("securite", "passages", "access_events", "Journal des passages", "passage", ["happened_at", "person_id", "direction", "gate", "granted", "reason"], { order: ["happened_at", false], create: false, edit: false }),
  R("securite", "incidents", "security_incidents", "Incidents de sécurité", "incident", ["happened_at", "title", "place", "severity", "status"], { order: ["happened_at", false] }),
  R("parametres", "audit", "audit_logs", "Journal d'audit", "entrée", ["created_at", "actor_id", "action", "entity", "entity_id"], { order: ["created_at", false], create: false, edit: false, search: ["entity", "action"] }),
  R("parametres", "champs", "custom_fields", "Champs personnalisés", "champ", ["entity", "label", "kind", "required", "position"]),
];

export const resourceFor = (module: string, slug: string) => RESOURCES.find((r) => r.module === module && r.slug === slug);

export function columnsOf(table: string): Column[] {
  return SCHEMA[table] ?? [];
}

export function columnOf(table: string, name: string) {
  return columnsOf(table).find((c) => c.name === name);
}

/** Champs saisissables d'une ressource. */
export function formColumns(r: Resource): Column[] {
  const computed = COMPUTED[r.table] ?? [];
  if (computed.includes("*") && !r.form) return [];
  const all = columnsOf(r.table).filter((c) => !SYSTEM.has(c.name) && !computed.includes(c.name) && c.type !== "jsonb");
  return r.form ? r.form.map((n) => columnsOf(r.table).find((c) => c.name === n)).filter((c): c is Column => !!c) : all;
}

/** Colonne affichée pour désigner une ligne d'une table liée. */
export const DISPLAY: Record<string, string> = {
  student_records: "full_name", staff_records: "full_name", persons: "full_name", classes: "name", subjects: "name", rooms: "name", levels: "name",
  cycles: "name", programs: "name", academic_years: "label", terms: "name", campuses: "name", departments: "name", grading_schemes: "name",
  admission_campaigns: "name", fee_types: "name", fee_plans: "name", invoices: "number", payments: "number", suppliers: "name", cost_centers: "name",
  works: "title", copies: "barcode", vehicles: "plate", transport_routes: "name", route_stops: "name", dorm_rooms: "name", stock_items: "name",
  events: "title", clubs: "name", companies: "name", class_councils: "held_on", syllabus_units: "title", bell_slots: "label", timetable_entries: "weekday",
  enrollments: "status", purchase_orders: "number", payroll_runs: "period", grade_items: "title", attendance_sheets: "on_date", profiles: "full_name",
  establishments: "name",
};

export function displayOf(table: string) {
  if (DISPLAY[table]) return DISPLAY[table];
  const names = columnsOf(table).map((c) => c.name);
  return ["name", "title", "label", "full_name", "number", "code"].find((n) => names.includes(n)) ?? "id";
}

/** Tables qui pointent vers celle-ci, et qui ont un écran : la fiche les montre. */
export function childrenOf(table: string) {
  return RESOURCES.filter((r) => r.table !== table && !r.where).flatMap((r) =>
    columnsOf(r.table).filter((c) => c.ref === table).map((c) => ({ resource: r, column: c.name })),
  ).filter((x, i, all) => all.findIndex((y) => y.resource.table === x.resource.table && y.column === x.column) === i).slice(0, 8);
}
