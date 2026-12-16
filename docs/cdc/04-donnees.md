# 04 — Modèle de données

Les noms sont en anglais, au singulier de table déjà utilisé (`profiles`, `lessons`). Clé primaire `uuid` `gen_random_uuid()`, `created_at` et `updated_at` partout où la ligne se modifie, trigger `set_updated_at` déjà en place. Les montants sont `bigint` (francs XOF ou plus petite unité). Les notes calculées sont `numeric`, jamais `float`.

RLS activée sur chaque table nouvelle, sur le modèle des migrations existantes. Le détail des politiques sensibles est dans [12-securite.md](12-securite.md).

## Migration du socle

Le LMS n'est pas régénéré. Une migration additive :

1. crée le tenant « INOV AFRIK — démo » et l'établissement Institut Polytechnique Jameson à partir de `lib/school.ts` ;
2. ajoute `establishment_id` nullable aux tables déjà liées aux personnes ou aux contenus (`profiles` via appartenance, `formations`, `assessments`, `announcements`, `audit_logs`) ;
3. remplit cet établissement par défaut ;
4. pose alors `not null` là où la colonne est obligatoire ;
5. crée une `membership` `admin` pour chaque `profiles.role = admin`, `teacher` pour les enseignants, `student` pour les étudiants ;
6. crée une `person` par profil existant et la lie.

Les tentatives, la progression et les attestations restent attachées au compte. Rien n'est recalculé.

`formations` demeure le cours en ligne. Le cursus officiel est `programs`. Une formation peut être reliée à un `program_id` et à un `subject_id` facultatifs. Tant qu'ils sont vides, le LMS se comporte comme aujourd'hui.

## Vue d'ensemble

```mermaid
erDiagram
  tenants ||--o{ establishments : owns
  establishments ||--o{ academic_years : runs
  establishments ||--o{ persons : registers
  persons ||--o{ student_records : "may be"
  persons ||--o{ guardian_links : guards
  academic_years ||--o{ terms : splits
  academic_years ||--o{ classes : opens
  classes ||--o{ enrollments : contains
  student_records ||--o{ enrollments : joins
  classes ||--o{ teaching_assignments : staffed
  subjects ||--o{ grade_items : assessed
  grade_items ||--o{ grade_entries : scores
  enrollments ||--o{ grade_entries : receives
  report_cards ||--o{ report_card_subjects : freezes
  student_records ||--o{ invoices : billed
  invoices ||--o{ payments : settled_by
```

## Plateforme

### `tenants`

Client INOV AFRIK. `name`, `slug`, `status` (`active`, `suspended`), `plan`, `subscription_ends_on`.

### `establishments`

`tenant_id`, `name`, `code` unique dans le tenant, `timezone`, `currency` (défaut `XOF`), `locale`, adresse, contacts. Un établissement porte ses séquences (matricule, facture, reçu).

### `campuses`

`establishment_id`, `name`, adresse. Phase 2. Les salles pointent vers un campus nullable : vide = site principal.

### `memberships`

`profile_id`, `establishment_id`, `role`, `status` (`active`, `suspended`). Unique `(profile_id, establishment_id, role)`.

### `role_capabilities`

`role`, `capability`. Modifiable par établissement : surcharge `establishment_role_capabilities` qui remplace le paquet par défaut si elle existe.

### `platform_admins`

`profile_id`, `is_active`. Hors RLS métier.

### `support_sessions`

Assistance chronométrée : `platform_admin_id`, `tenant_id`, `reason`, `starts_at`, `ends_at`, `ended_at`.

### `feature_flags`

`establishment_id`, `module` (`finance`, `health`, `library`, …), `enabled`. La phase 1 active `academic`, `attendance`, `grades`, `finance`, `family`, `documents`. Les autres sont off par défaut.

## Personnes

### `persons`

Identité civile, sans login obligatoire. `establishment_id` de rattachement principal, `family_name`, `given_names`, `sex` nullable, `birth_date`, `birth_place`, `nationality`, `photo_path`, `status`. Pas de numéro de pièce d'identité en clair dans cette table.

### `person_identifiers`

`person_id`, `kind` (`national_id`, `passport`, `residence`), `value_encrypted`, `last4` pour l'affichage. L'accès à la valeur est une capacité explicite, journalisée.

### `profiles`

Table existante. Ajout de `person_id` unique nullable le temps de la migration, puis obligatoire pour les comptes humains.

### `guardian_links`

`guardian_person_id`, `student_person_id`, `relationship` (`mother`, `father`, `guardian`, `other`), `is_primary`, `is_payer`, `can_pickup`, `can_justify`, `lives_with`. Un élève a au moins un responsable principal avant que l'inscription passe `enrolled`, sauf élève majeur dont le paramètre de cycle dispense le tuteur.

### `emergency_contacts`

`person_id`, nom, téléphone, lien, priorité.

### `contact_channels`

`person_id`, `kind` (`email`, `phone`, `whatsapp`), `value`, `is_verified`, `allows_absences`, `allows_billing`, `allows_newsletter`.

## Structure scolaire

### `academic_years`

`establishment_id`, `label` (`2026-2027`), `starts_on`, `ends_on`, `status` (`planned`, `current`, `closed`). Une seule `current` par établissement.

### `terms`

`academic_year_id`, `cycle_id` nullable (null = tous les cycles), `name`, `kind` (`trimester`, `semester`, `session`), `starts_on`, `ends_on`, `position`. Interdiction de chevauchement pour le même cycle.

### `cycles`, `levels`

Cycle : `kind` (`preschool`, `primary`, `lower_secondary`, `upper_secondary`, `higher`, `vocational`). Niveau : `cycle_id`, `name` (`6e`, `L1`), `position`.

### `departments`

`establishment_id`, `name`, `parent_id` nullable (faculté → département).

### `programs`

Cursus. `establishment_id`, `department_id`, `cycle_id`, `code`, `name`, `grading_scheme_id`, `credential`. Les programmes IPJ (MEI, MELEC, CPI, Passerelle) y seront saisis. Ils ne sont pas les `formations` LMS.

### `classes`

`academic_year_id`, `program_id`, `level_id`, `campus_id` nullable, `name` (`6e A`), `capacity`. Unique `(academic_year_id, name)`.

### `rooms`

`establishment_id`, `campus_id`, `building`, `name`, `kind` (`classroom`, `lab`, `gym`, `other`), `capacity`.

### `subjects`

`establishment_id`, `name`, `code`.

### `program_subjects`

`program_id`, `subject_id`, `level_id` nullable, `coefficient`, `weekly_hours`, `eliminatory_below` nullable, `teaching_unit` nullable, `credits` nullable. C'est le coefficient de moyenne générale.

### `teaching_assignments`

`class_id`, `subject_id`, `teacher_person_id`, `weekly_hours`, `is_homeroom`. Unique `(class_id, subject_id, teacher_person_id)`.

## Admissions et élèves

### `admission_campaigns`

`establishment_id`, `academic_year_id`, `program_id`, `kind` (`admission`, `reenrollment`), `opens_on`, `closes_on`, `application_fee_cents` (en unité de devise ; pour XOF le franc), `status`.

### `applications`

`campaign_id`, `person_id` nullable tant que le brouillon n'a pas de personne, identité saisie (`family_name`, `given_names`, `birth_date`), `status` selon [03-regles.md](03-regles.md), `submitted_at`, `decision_at`, `decision_by`, `motive`.

### `application_documents`

`application_id`, `label`, `required`, `file_path`, `status` (`missing`, `received`, `rejected`, `accepted`), `reviewed_by`.

### `application_events`

Historique d'état. On ne reconstitue pas le passé en lisant seulement la colonne `status`.

### `student_records`

`person_id`, `establishment_id`, `matricule` unique par établissement, `admitted_on`. Une personne, un matricule par établissement.

### `enrollments`

`student_record_id`, `class_id`, `academic_year_id`, `status`, `enrolled_on`, `left_on`. Une inscription `enrolled` active par élève et par année.

### `enrollment_events`

`enrollment_id`, `kind` (`promoted`, `repeated`, `oriented`, `withdrawn`, `transferred_in`, `transferred_out`, `suspended`, `excluded`, `completed`), `happened_on`, `motive`, `actor_id`, `target_class_id` nullable, `other_establishment` nullable.

### `student_needs`

Phase 2. `student_record_id`, `kind`, `notes` réservées à la scolarité, `visible_to_teachers` booléen. Le détail médical n'est pas ici : seulement l'aménagement pédagogique (« temps majoré », « place devant »).

## Présences

### `attendance_sheets`

`class_id`, `term_id`, `on_date`, `period_label`, `taken_by`, `status` (`open`, `closed`), `closed_at`. Unique `(class_id, on_date, period_label)`.

### `attendance_entries`

`sheet_id`, `student_record_id`, `mark` (`present`, `late`, `absent`), `late_minutes`, unique par feuille et élève.

### `absence_justifications`

`entry_id`, `submitted_by`, `reason`, `file_path` nullable, `status` (`submitted`, `accepted`, `rejected`), `reviewed_by`.

## Carnet de notes

Distinct de `assessments` / `attempts`.

### `grading_schemes`

`establishment_id`, `code`, `scale_max`, `step`, `missing_exam_policy`, `retake_policy`, `rank_mode`, `mentions` jsonb (seuils et libellés).

### `grade_items`

Contrôle. `class_id`, `subject_id`, `term_id`, `teacher_person_id`, `title`, `kind` (`quiz`, `homework`, `exam`, `mock`, `resit`), `weight`, `held_on`, `status` (`open`, `closed`, `validated`), `lms_assessment_id` nullable. Si ce lien est posé, une action « reprendre les scores » copie les pourcentages convertis sur l'échelle, dans des cellules encore vides. Elle ne lie pas en direct : le carnet reste éditable par révision.

### `grade_entries`

`grade_item_id`, `student_record_id`, `raw_value` numeric nullable, `code` nullable (`ABS`, `EJ`, `DISP`, `NR`), `comment`. Contrainte : valeur ou code, pas les deux, pas ni l'un ni l'autre après clôture. Unique `(grade_item_id, student_record_id)`.

### `grade_revisions`

`entry_id`, `previous`, `next`, `reason`, `actor_id`, `created_at`.

### `report_cards`

`enrollment_id`, `term_id`, `status` (`draft`, `published`, `void`), `general_average`, `rank`, `class_size`, `mention`, `council_note`, `snapshot` jsonb, `content_hash`, `version`, `published_at`, `published_by`.

### `report_card_subjects`

Lignes du snapshot : matière, moyenne, coefficient, appréciation enseignant, éliminatoire ou non. Redondant avec `snapshot` pour requêter sans ouvrir le JSON. Le JSON fait foi pour le PDF.

### `class_councils`

`class_id`, `term_id`, `held_on`, `chair_id`, `minutes`. Phase 1 : un conseil par classe et par période, texte et décisions.

### `council_decisions`

`council_id`, `enrollment_id`, `decision` (`promote`, `repeat`, `orient`, `pending`, `exclude`), `note`. Sert à la fin d'année. Une décision `exclude` ne change l'inscription qu'après validation du directeur, pas à l'enregistrement du compte rendu.

## Finances

### `fee_types`

`establishment_id`, `code`, `name`, `revenue_account`, `tax_code` (`exempt` ou taux).

### `fee_plans`

`academic_year_id`, `program_id` nullable, `level_id` nullable, `name`. La ligne de plan : `fee_plan_lines` (`fee_type_id`, `amount`, `due_on` ou `installment_count`).

### `scholarships`

`student_record_id`, `sponsor_name`, `fee_type_id` nullable (null = tous), `rate` numeric ou `amount`, `starts_on`, `ends_on`.

### `exemptions`

Même forme, motif, auteur. Réduit la base facturable.

### `invoices`

`establishment_id`, `student_record_id`, `number`, `status`, `issued_on`, `due_on`, `currency`, `total`.

### `invoice_lines`

`invoice_id`, `fee_type_id`, `label`, `quantity`, `unit_amount`, `exemption_amount`, `discount_amount`, `scholarship_amount`, `net_amount`.

### `payments`

`establishment_id`, `student_record_id`, `amount`, `method` (`cash`, `bank`, `mobile_money`, `gateway`), `provider` nullable, `provider_ref`, `idempotency_key` unique, `status`, `received_by` nullable, `confirmed_at`.

### `payment_allocations`

`payment_id`, `invoice_id`, `amount`. Somme des allocations ≤ montant confirmé.

### `refunds`

`payment_id`, `amount`, `reason`, `actor_id`, `status`.

### `cash_sessions`

`establishment_id`, `cashier_id`, `opened_at`, `opening_amount`, `closed_at`, `counted_amount`, `variance`, `variance_reason`.

### `cash_movements`

`session_id`, `payment_id` nullable, `direction` (`in`, `out`), `amount`, `label`.

### `reminders`

`invoice_id`, `step`, `channel`, `sent_at`, `status`.

### `ledger_accounts`

`establishment_id`, `code`, `name`, `kind` (`asset`, `liability`, `income`, `expense`).

### `journal_entries` et `journal_lines`

Pièce équilibrée : somme des débits = somme des crédits. `source_type` + `source_id` (facture ou paiement) uniques : reposter la même facture est interdit. Ligne : `account_id`, `student_record_id` nullable (auxiliaire), `debit`, `credit`.

Phase 3 : `suppliers`, `purchase_orders`, `supplier_bills`, `budgets`, `budget_lines`, analytique `cost_center_id` sur la ligne.

## Ressources humaines (phase 2, paie en phase 3)

`staff_records` (`person_id`, `establishment_id`, `staff_number`), `contracts` (`kind`, `starts_on`, `ends_on`, `category`, `grade_step`, `base_salary`), `leave_requests`, `staff_attendance`, `staff_evaluations`.

Paie phase 3 : `payroll_runs`, `payslips`, `payslip_lines` (`earning`, `deduction`, `tax`). Les taux sont des paramètres datés, pas des constantes. Aucun bulletin de paie sans `payroll.manage`.

## LMS

Tables inchangées dans leur rôle : `formations`, `modules`, `chapters`, `lessons`, `exercises`, `exercise_solutions`, `resources`, `assessments`, `questions`, `question_options`, `attempts`, `attempt_answers`, `certificates`, `lesson_progress`.

Ajouts :

- `establishment_id` sur `formations` ;
- `program_id` et `subject_id` nullable sur `formations` ;
- `class_id` nullable sur une affectation de formation à une classe : table `formation_classes` (`formation_id`, `class_id`).

Les permissions LMS existantes continuent de s'appliquer à l'intérieur de l'établissement.

## Communication et documents

Déjà là : messagerie, `contact_messages`, annonces, campagnes e-mail, `audit_logs`.

Ajouts phase 1 :

- `notification_jobs` (`person_id`, `channel`, `template`, `payload` jsonb, `status`, `not_before`) ;
- `message_templates` (`code`, `channel`, `body`) ;
- `issued_documents` (`kind`, `student_record_id`, `number`, `snapshot`, `content_hash`, `status`, `verify_token` hashé) ;
- les attestations LMS restent dans `certificates`. Les nouvelles pièces utilisent `issued_documents` pour ne pas surcharger le parcours d'examen en ligne.

Phase 2 : `appointments`, `circulars`, `sms_provider` et `whatsapp_provider` en configuration, pas de secrets dans la table (coffre déjà utilisé pour le SMTP : même mécanisme que `EMAIL_ENCRYPTION_KEY`).

## Modules ultérieurs — tables minimales

Le détail d'écran est dans les modules. Les tables ci-dessous existent pour que les clés étrangères ne se réinventent pas le jour du chantier.

| Domaine | Phase | Tables |
| --- | --- | --- |
| Emploi du temps | 2 | `bell_slots`, `timetable_entries` (classe, jour, créneau, matière, enseignant, salle), `substitutions`, `teacher_unavailabilities` |
| Réservations | 3 | `room_bookings` |
| Discipline | 2 | `behavior_events` (`kind` incident, warning, sanction, reward), `behavior_followups` |
| Santé | 2 | `medical_records`, `allergies`, `infirmary_visits`, `medication_logs`, `vaccinations`. Schéma applicatif séparé ou politiques RLS dédiées, jamais jointes dans une vue « fiche élève complète » |
| Bibliothèque | 3 | `works`, `copies`, `loans`, `holds` |
| Transport | 3 | `vehicles`, `routes`, `stops`, `route_students` |
| Internat | 3 | `dorm_rooms`, `beds`, `bed_assignments`, `outing_requests` |
| Stocks | 3 | `stock_items`, `stock_moves`, `purchase_requests` |
| Cantine | 3 | `menus`, `meal_subscriptions`, `diet_flags` (projection d'allergène, pas le dossier médical) |
| Anciens et stages | 3 | `alumni_profiles`, `companies`, `internships`, `job_offers` |
| Événements | 3 | `events`, `event_registrations`, `event_consents` |
| Accès physique | 3 | `badges`, `access_events`, `visitors` |
| IA | 4 | `ai_suggestions` (`kind`, `draft`, `status`, `model`, `accepted_by`) |
| API | 2 | `api_keys` (hash uniquement), `webhook_endpoints`, `import_jobs` |
| Champs libres | 2 | `custom_fields`, `custom_values` |

## Index et contraintes qui portent le métier

- `enrollments` : un seul `status = enrolled` par `(student_record_id, academic_year_id)` ;
- `grade_entries` : valeur dans `[0, scale_max]` du barème de la matière ;
- `journal_entries` : équilibre, et unicité de la source ;
- `payments.idempotency_key` unique ;
- `invoices.number` unique par établissement ;
- `student_records.matricule` unique par établissement ;
- `guardian_links` : au plus un `is_primary` par élève (index partiel) ;
- `attendance_sheets` : unicité classe + date + créneau.

## Fichiers

Les pièces (candidature, justificatif, photo, PDF émis) vont dans Supabase Storage, buckets séparés :

- `student-files` privé, scolarité ;
- `medical-files` privé, infirmerie uniquement ;
- `issued-documents` privé, téléchargement par jeton de courte durée ;
- `lesson-media` inchangé.

Le bucket médical n'est pas lisible par la clé utilisée pour les pièces scolaires. Une URL signée scolaire ne doit pas pouvoir viser un objet médical : chemins préfixés et politiques distinctes.

## Ce qu'on ne fait pas dans le schéma

- Pas de table `data` générique pour « toutes les fonctionnalités ».
- Pas de copie des notes dans `attempts`.
- Pas de solde élève stocké comme seule vérité. Le solde affiché est la somme des factures nettes moins les allocations confirmées. Un champ de cache est permis s'il est recalculable et testé.
- Pas de suppression en cascade d'un élève vers ses factures. `persons` et `student_records` ne s'effacent pas.
