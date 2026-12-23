/** Libellés français des colonnes et des valeurs : un seul dictionnaire pour tout l'ERP. */

export const COLUMN_LABELS: Record<string, string> = {
  name: "Nom", label: "Libellé", title: "Titre", code: "Code", description: "Description", status: "Statut", kind: "Type", category: "Catégorie",
  position: "Ordre", notes: "Notes", note: "Note", reason: "Motif", motive: "Motif", details: "Détails", comment: "Commentaire",
  starts_on: "Début", ends_on: "Fin", starts_at: "Début", ends_at: "Fin", on_date: "Date", held_on: "Date", happened_on: "Date", happened_at: "Date et heure",
  due_on: "Échéance", issued_on: "Émise le", spent_on: "Date", granted_on: "Accordée le", evaluated_on: "Date", acquired_on: "Acquis le",
  amount: "Montant", total: "Total", paid: "Payé", balance: "Reste à payer", credited: "Avoir", planned: "Prévu", cost: "Coût", fee: "Participation",
  unit_cost: "Coût unitaire", base_salary: "Salaire de base", hourly_rate: "Taux horaire", monthly_fee: "Tarif mensuel", cost_per_meal: "Coût du repas",
  application_fee: "Frais de dossier", estimated_amount: "Montant estimé", penalty: "Pénalité", rate: "Taux (%)", tax_rate: "TVA (%)",
  student_record_id: "Étudiant", class_id: "Classe", subject_id: "Matière", teacher_id: "Enseignant", staff_id: "Membre du personnel", room_id: "Salle",
  person_id: "Personne", guardian_person_id: "Responsable", program_id: "Filière", level_id: "Niveau", cycle_id: "Cycle", campus_id: "Site",
  academic_year_id: "Année scolaire", term_id: "Période", department_id: "Département", grading_scheme_id: "Barème", homeroom_teacher_id: "Professeur principal",
  fee_type_id: "Type de frais", fee_plan_id: "Échéancier", invoice_id: "Facture", payment_id: "Paiement", supplier_id: "Fournisseur", cost_center_id: "Centre de coût",
  work_id: "Ouvrage", copy_id: "Exemplaire", vehicle_id: "Véhicule", route_id: "Ligne", stop_id: "Arrêt", dorm_room_id: "Chambre", stock_item_id: "Article",
  event_id: "Événement", club_id: "Club", company_id: "Entreprise", council_id: "Conseil", syllabus_unit_id: "Chapitre", slot_id: "Créneau", campaign_id: "Campagne",
  supervisor_id: "Responsable", holder_id: "Détenteur", parent_id: "Rattaché à", purchase_order_id: "Bon de commande", sheet_id: "Feuille d'appel", run_id: "Paie",
  timetable_entry_id: "Cours", substitute_id: "Remplaçant", target_class_id: "Classe d'accueil", enrollment_id: "Inscription", grade_item_id: "Évaluation",
  family_name: "Nom", given_names: "Prénoms", full_name: "Nom complet", sex: "Sexe", birth_date: "Date de naissance", birth_place: "Lieu de naissance",
  nationality: "Nationalité", phone: "Téléphone", email: "Email", address: "Adresse", city: "Ville", profession: "Profession", matricule: "Matricule",
  admitted_on: "Admis le", previous_school: "Établissement précédent", relationship: "Lien", is_primary: "Responsable principal", is_payer: "Payeur",
  can_pickup: "Peut récupérer l'étudiant", can_justify: "Peut justifier les absences", priority: "Priorité", staff_number: "Matricule", job_title: "Fonction",
  is_teacher: "Enseignant", hired_on: "Embauché le", weekly_hours_due: "Heures dues par semaine", capacity: "Capacité", building: "Bâtiment", floor: "Étage",
  beds: "Lits", gender: "Public", bed_number: "Lit", coefficient: "Coefficient", weekly_hours: "Heures par semaine", eliminatory_below: "Note éliminatoire",
  credits: "Crédits", teaching_unit: "Unité d'enseignement", color: "Couleur", weekday: "Jour", is_break: "Pause", credential: "Diplôme préparé",
  scale_max: "Note maximale", step: "Pas", pass_mark: "Moyenne de passage", missing_exam_policy: "Composition manquée", retake_policy: "Rattrapage", rank_mode: "Classement",
  weight: "Poids", raw_value: "Note", objectives: "Objectifs", competencies: "Compétences", planned_hours: "Heures prévues", hours: "Heures", content: "Contenu",
  homework: "Travail à faire", homework_due_on: "Pour le", resource_url: "Ressource", meeting_url: "Lien de visioconférence", chair: "Président", minutes: "Compte rendu",
  decision: "Décision", distinction: "Distinction", general_average: "Moyenne générale", rank: "Rang", class_size: "Effectif", mention: "Mention", version: "Version",
  published_at: "Publié le", number: "Numéro", method: "Moyen", provider: "Opérateur", provider_ref: "Référence opérateur", payer_name: "Payeur", payer_phone: "Téléphone du payeur",
  confirmed_at: "Confirmé le", failure_reason: "Motif d'échec", sponsor_name: "Financeur", revenue_account: "Compte de produit", account_code: "Compte", journal: "Journal",
  entry_date: "Date", debit: "Débit", credit: "Crédit", contact_name: "Contact", tax_id: "NIF", ordered_on: "Commandé le", expected_on: "Livraison prévue",
  grade: "Catégorie", echelon: "Échelon", days: "Jours", review_note: "Réponse", arrived_at: "Arrivée", left_at: "Départ", mark: "Pointage", extra_hours: "Heures supplémentaires",
  score: "Note", strengths: "Points forts", improvements: "Axes de progrès", skills: "Compétences visées", period: "Période", gross_total: "Brut", net_total: "Net",
  employer_total: "Charges patronales", gross: "Brut", net: "Net", deductions: "Retenues", employer_charges: "Charges patronales", ceiling: "Plafond", applies_from: "Depuis le",
  points: "Points", measure: "Mesure", visible_to_family: "Visible par la famille", meets_at: "Date et heure", place: "Lieu", outcome: "Issue", author_name: "Auteur",
  received_on: "Reçue le", answer: "Réponse", blood_group: "Groupe sanguin", allergies: "Allergies", history: "Antécédents", treatments: "Traitements",
  doctor_name: "Médecin", doctor_phone: "Téléphone du médecin", emergency_consent: "Accord pour les soins d'urgence", staff_alert: "Signaler au personnel",
  visited_at: "Passage", complaint: "Motif", care: "Soins", medication: "Médicament", is_accident: "Accident", vaccine: "Vaccin", given_on: "Fait le", next_due_on: "Rappel le",
  batch: "Lot", restrictions: "Restrictions", authors: "Auteurs", publisher: "Éditeur", published_year: "Année", isbn: "ISBN", language: "Langue", shelf: "Rayon",
  summary: "Résumé", digital_url: "Version numérique", barcode: "Code-barres", condition: "État", loaned_on: "Prêté le", returned_on: "Rendu le", plate: "Immatriculation",
  model: "Modèle", seats: "Places", driver_name: "Chauffeur", driver_phone: "Téléphone du chauffeur", attendant_name: "Accompagnateur", insurance_until: "Assurance jusqu'au",
  inspection_until: "Visite technique jusqu'au", departure: "Départ", return_at: "Retour", pickup_at: "Passage", odometer: "Compteur", quantity: "Quantité",
  escort_name: "Accompagné par", leaves_at: "Sortie", returns_at: "Retour", main: "Plat", starter: "Entrée", dessert: "Dessert", allergens: "Allergènes", service: "Service",
  formula: "Formule", diet: "Régime", unit: "Unité", alert_below: "Seuil d'alerte", storage: "Lieu de stockage", direction: "Sens", recipient: "Destinataire", reference: "Référence",
  tag: "Étiquette", serial_number: "Numéro de série", lifetime_years: "Durée d'amortissement (ans)", needed_on: "Pour le", channel: "Canal", subject: "Objet", body: "Texte",
  audience: "Destinataires", expires_on: "Expire le", question: "Question", options: "Choix proposés", closes_on: "Clôture", wished_on: "Date souhaitée",
  scheduled_at: "Rendez-vous fixé", with_whom: "Avec", signed_name: "Signataire", issued_at: "Émis le", revoke_reason: "Motif d'annulation", document_date: "Date du document",
  retention_until: "Conservation jusqu'au", needs_consent: "Autorisation parentale", open_to_families: "Ouvert aux familles", budget: "Budget", schedule: "Horaire",
  graduation_year: "Promotion", employer: "Employeur", situation: "Situation", is_listed: "Visible dans l'annuaire", sector: "Secteur", partnership: "Partenariat",
  tutor_name: "Tuteur en entreprise", agreement_signed: "Convention signée", evaluation: "Évaluation", visiting: "Personne visitée", purpose: "Objet de la visite",
  badge_number: "Badge visiteur", company: "Société", severity: "Gravité", agent_name: "Agent", follow_up: "Suite donnée", gate: "Accès", granted: "Autorisé",
  opens_on: "Ouverture", closes_on_: "Clôture", seats_: "Places", instructions: "Consignes", required_documents: "Pièces demandées", tracking_code: "Code de suivi",
  guardian_name: "Responsable", guardian_relationship: "Lien", guardian_phone: "Téléphone du responsable", guardian_email: "Email du responsable", fee_paid: "Frais réglés",
  entrance_score: "Note au test", interview_on: "Entretien le", interview_notes: "Notes d'entretien", submitted_at: "Déposée le", decision_at: "Décision le",
  enrolled_on: "Inscrit le", left_on: "Sorti le", is_main: "Site principal", motto: "Devise", events: "Événements", url: "Adresse", file_path: "Fichier",
  late_minutes: "Minutes de retard", excused: "Excusé", source: "Source", period_label: "Séance", closed_at: "Clos le", opening_amount: "Fonds de caisse",
  expected_amount: "Attendu", counted_amount: "Compté", variance: "Écart", variance_reason: "Explication de l'écart", step_: "Étape", quantity_: "Quantité",
  unit_amount: "Prix unitaire", net_amount: "Net", exemption_amount: "Exonération", discount_amount: "Remise", scholarship_amount: "Bourse", choice: "Choix",
  remark: "Appréciation", created_at: "Créé le", updated_at: "Modifié le", visible_to_teachers: "Visible des enseignants", other_establishment: "Autre établissement",
  verify_token: "Code de vérification", content_hash: "Empreinte", prefix: "Préfixe", scopes: "Accès", last_used_at: "Dernière utilisation", template: "Modèle",
  client_name: "Destinataire", client_phone: "Téléphone du client", client_email: "Email du client", client_address: "Adresse du client", valid_until: "Valable jusqu'au", source_type: "Origine",
  sent_at: "Envoyé le", not_before: "Pas avant", attempts: "Essais", last_error: "Dernière erreur", read_at: "Lu le", trial_ends_on: "Fin d'essai",
};

/** Valeurs des listes fermées. Une valeur absente est affichée telle quelle, mise en forme. */
export const VALUE_LABELS: Record<string, string> = {
  active: "Actif", inactive: "Inactif", suspended: "Suspendu", draft: "Brouillon", open: "Ouvert", closed: "Clos", planned: "Prévu", current: "En cours",
  submitted: "Déposé", incomplete: "Incomplet", in_review: "En étude", waitlisted: "Liste d'attente", accepted: "Accepté", rejected: "Refusé", cancelled: "Annulé",
  enrolled: "Inscrit", pre_enrolled: "Pré-inscrit", transferred: "Transféré", withdrawn: "Retiré", excluded: "Exclu", completed: "Terminé", alumni: "Ancien étudiant", left: "Parti",
  issued: "Émise", partial: "Partiellement payée", paid: "Payée", pending: "En attente", confirmed: "Confirmé", failed: "Échoué", reversed: "Remboursé",
  approved: "Approuvé", ordered: "Commandé", received: "Reçu", sent: "Envoyé", validated: "Validé", published: "Publié", superseded: "Remplacé", void: "Annulé",
  in_progress: "En cours", done: "Fait", requested: "Demandé", declined: "Refusé", ready: "Prêt", fulfilled: "Servi", waiting: "En attente", available: "Disponible",
  loaned: "Prêté", lost: "Perdu", revoked: "Révoqué", ended: "Terminé", inside: "Sur place", expected: "Attendu", refused: "Refusé", out: "Sorti", returned: "Rentré",
  guardian_approved: "Accord des parents", maintenance: "En entretien", retired: "Réformé", paused: "En pause", queued: "En file", missing: "Manquante",
  recovered: "Récupérée", on_leave: "En congé", attended: "Présent", missed: "Absent", registered: "Inscrit", running: "En cours",
  F: "Fille / Femme", M: "Garçon / Homme", mother: "Mère", father: "Père", guardian: "Tuteur", other: "Autre",
  present: "Présent", late: "En retard", absent: "Absent", excused_: "Excusé",
  quiz: "Interrogation", homework: "Devoir", exam: "Composition", mock: "Examen blanc", resit: "Rattrapage",
  trimester: "Trimestre", semester: "Semestre", session: "Session", preschool: "Préscolaire", primary: "Primaire", lower_secondary: "Collège",
  upper_secondary: "Lycée", higher: "Supérieur", vocational: "Formation professionnelle",
  maternelle: "Maternelle", primaire: "Primaire", secondaire: "Secondaire", superieur: "Supérieur", professionnel: "Professionnel", groupe: "Groupe scolaire",
  classroom: "Salle de classe", lab: "Laboratoire", computer: "Salle informatique", gym: "Terrain de sport", library: "Bibliothèque",
  tuition: "Scolarité", registration: "Inscription", transport: "Transport", canteen: "Cantine", boarding: "Internat",
  scholarship: "Bourse", discount: "Remise", exemption: "Exonération", invoice: "Facture", credit_note: "Avoir", invoiced: "Facturé", manual: "Saisie manuelle",
  cash: "Espèces", bank: "Virement", cheque: "Chèque", mobile_money: "Mobile Money", card: "Carte",
  yas: "Yas (Togocom)", moov: "Moov Africa", orange: "Orange Money", wave: "Wave", mtn: "MTN MoMo", autre: "Autre",
  income: "Recette", expense: "Dépense", asset: "Actif", liability: "Passif", cdi: "CDI", cdd: "CDD", vacataire: "Vacataire", stage: "Stage", prestation: "Prestation",
  annual: "Congé annuel", sick: "Maladie", maternity: "Maternité", permission: "Permission", unpaid: "Sans solde", training: "Formation",
  earning: "Gain", deduction: "Retenue", employer: "Part patronale",
  observation: "Observation", incident: "Incident", avertissement: "Avertissement", sanction: "Sanction", exclusion_temporaire: "Exclusion temporaire",
  mediation: "Médiation", recompense: "Récompense", blame: "Blâme", mise_a_pied: "Mise à pied", felicitations: "Félicitations", encouragements: "Encouragements",
  tableau_honneur: "Tableau d'honneur", promote: "Passage", repeat: "Redoublement", orient: "Orientation", exclude: "Exclusion",
  parents: "Parents", conseil_discipline: "Conseil de discipline", retour_classe: "Retour en classe", repos: "Repos", famille: "Remis à la famille", hopital: "Hôpital",
  neuf: "Neuf", bon: "Bon", use: "Usé", abime: "Abîmé", a_reparer: "À réparer", reforme: "Réformé", hors_service: "Hors service", rendu: "Rendu", perdu: "Perdu",
  carburant: "Carburant", entretien: "Entretien", assurance: "Assurance", visite_technique: "Visite technique",
  petit_dejeuner: "Petit-déjeuner", dejeuner: "Déjeuner", diner: "Dîner", mensuel: "Mensuel", trimestriel: "Trimestriel", ticket: "Au ticket",
  standard: "Standard", sans_porc: "Sans porc", vegetarien: "Végétarien", sans_arachide: "Sans arachide", sans_lactose: "Sans lactose",
  fournitures: "Fournitures", bureau: "Bureau", informatique: "Informatique", pedagogique: "Pédagogique", laboratoire: "Laboratoire", sport: "Sport",
  alimentaire: "Alimentaire", mobilier: "Mobilier", vehicule: "Véhicule", batiment: "Bâtiment", entree: "Entrée", sortie: "Sortie", perte: "Perte", inventaire: "Inventaire",
  email: "Email", sms: "SMS", whatsapp: "WhatsApp", push: "Notification", portail: "Portail",
  annonce: "Annonce", circulaire: "Circulaire", newsletter: "Lettre d'information", note_service: "Note de service",
  tous: "Tout le monde", familles: "Familles", eleves: "Étudiants", personnel: "Personnel",
  certificat_scolarite: "Certificat de scolarité", attestation_inscription: "Attestation d'inscription", attestation_frequentation: "Attestation de fréquentation",
  attestation_reussite: "Attestation de réussite", certificat_transfert: "Certificat de transfert", carte_scolaire: "Carte scolaire", diplome: "Diplôme",
  attestation_travail: "Attestation de travail", carte_personnel: "Carte professionnelle",
  ceremonie: "Cérémonie", voyage: "Voyage", competition: "Compétition", reunion: "Réunion", culturel: "Culturel", activite: "Activité",
  membre: "Membre", president: "Président", emploi: "Emploi", etudes: "Études", entrepreneur: "Entrepreneur", recherche: "En recherche", inconnue: "Inconnue",
  prospect: "Prospect", partenaire: "Partenaire", inactif: "Inactif", alternance: "Alternance",
  visiteur: "Visiteur", prestataire: "Prestataire", livraison: "Livraison", faible: "Faible", moyenne: "Moyenne", haute: "Haute",
  qr: "QR code", rfid: "RFID", in: "Entrée", vert: "Vert", safran: "Safran", indigo: "Indigo", garance: "Garance",
  holiday: "Jour férié", vacation: "Vacances", meeting: "Réunion", event: "Événement", unit: "Chapitre", lesson: "Leçon", practical: "Travaux pratiques", project: "Projet",
  replaced: "Remplacé", moved: "Déplacé", identite: "Identité", administratif: "Administratif", scolaire: "Scolaire", autorisation: "Autorisation",
  admission: "Admission", reenrollment: "Réinscription", zero: "Compte zéro", best: "Meilleure note", cap: "Plafonnée", replace: "Remplace", dense: "Sans saut", text: "Texte",
  number: "Nombre", date: "Date", boolean: "Oui / non", choice: "Choix", student: "Étudiant", staff: "Personnel", application: "Candidature",
  VTE: "Ventes", CAI: "Caisse", BNQ: "Banque", ACH: "Achats", PAI: "Paie", OD: "Opérations diverses",
  ABS: "Absent", EJ: "Excusé", DISP: "Dispensé", NR: "Non rendu",
};

export const WEEKDAYS = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export function columnLabel(name: string) {
  return COLUMN_LABELS[name] ?? name.replace(/_id$/, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function valueLabel(value: string | null | undefined) {
  if (value == null || value === "") return "—";
  return VALUE_LABELS[value] ?? value.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

/** Ton visuel d'un statut : bon, attention, problème, neutre. */
export function statusTone(value: string | null | undefined): "good" | "warn" | "bad" | "info" | "muted" {
  if (!value) return "muted";
  if (["active", "paid", "confirmed", "accepted", "approved", "validated", "published", "done", "enrolled", "present", "available", "closed_ok", "attended", "returned", "fulfilled", "current", "issued_ok"].includes(value)) return "good";
  if (["partial", "pending", "submitted", "in_review", "incomplete", "waitlisted", "requested", "late", "waiting", "in_progress", "open", "draft", "maintenance", "guardian_approved", "loaned", "inside"].includes(value)) return "warn";
  if (["rejected", "failed", "cancelled", "void", "absent", "lost", "revoked", "excluded", "suspended", "refused", "missed", "declined", "reversed"].includes(value)) return "bad";
  if (["issued", "planned", "sent", "queued"].includes(value)) return "info";
  return "muted";
}
