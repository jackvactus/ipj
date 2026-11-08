# Documentation technique

Ce document s'adresse aux développeurs qui reprennent le projet.

## Organisation du code

```
app/
  (public)/       Accueil, formation, programme, contact, pages légales, crédits, vérification d'attestation
  (auth)/         Connexion, inscription, mot de passe
  (app)/          Espaces connectés : etudiant, enseignant, admin, profil
  apprendre/      Lecteur de leçons
  evaluation/     Présentation, passage et résultat d'une évaluation
  api/            Exports CSV (administrateur et enseignant)
components/
  ui/             Composants shadcn/ui et photographies
  app/            Cadre de l'application, tableaux, graphiques, activités
  course/         Markdown, illustrations, lecteur, questions de compréhension, évaluation, PDF
  course/practice Entraînements : bac à sable SQL, ordre d'exécution SQL, traces d'algorithmes, tours de Hanoï
  course/illus    Schémas vectoriels animés (machine, algorithmique, bases de données)
  marketing/      Éléments du site public
  admin/          Éditeurs de contenu
lib/
  actions/        Actions serveur, validées par Zod
  content/        Contenu source de la formation, photographies et générateur SQL
  supabase/       Clients navigateur, serveur et administrateur
  auth.ts         Profil, rôles et permissions
  course.ts       Plan de formation, progression, résultats
  insights.ts     Détection des étudiants en difficulté (fonction pure, testée)
  results.ts      Filtres et export des résultats
  errors.ts       Lecture centralisée des résultats Supabase
scripts/          Migrations, injection du contenu, administrateur, modèles d'emails
supabase/         Migrations SQL, modèles d'emails et autorité de certification de Supabase
tests/            Tests du contenu, de la sécurité et du suivi
```

## Schéma de la base

La hiérarchie pédagogique est `formations → modules → chapters → lessons`.

| Domaine | Tables |
| --- | --- |
| Comptes | `profiles`, `teacher_students`, `permissions`, `user_permissions` |
| Contenu | `formations`, `modules`, `chapters`, `lessons`, `exercises`, `exercise_solutions`, `resources` |
| Suivi | `lesson_progress`, `exercise_completions`, `activities` |
| Évaluations | `assessments`, `assessment_modules`, `questions`, `question_options`, `attempts`, `attempt_questions`, `attempt_answers`, `certificates` |
| Administration | `audit_logs`, `contact_messages` |

```
formations ─┬─ modules ─── chapters ─── lessons ─┬─ exercises ── exercise_solutions
            │     │                               ├─ lesson_progress (par étudiant)
            │     │                               └─ questions.lesson_id (notion à revoir)
            │     └─ assessment_modules ──┐
            └─ assessments ───────────────┴─ questions ── question_options
                  │
                  └─ attempts ─┬─ attempt_questions (tirage et ordre des propositions)
                               ├─ attempt_answers
                               └─ certificates
profiles ─┬─ user_permissions ── permissions
          ├─ teacher_students
          └─ activities
```

La base est la référence des contenus. `lib/content` ne sert qu'à l'injection initiale. Les colonnes `ref` rendent cette injection idempotente, sans perdre l'historique des tentatives.

### Types d'évaluations

| `kind` | Rôle | Portée |
| --- | --- | --- |
| `lesson_check` | Questions de compréhension, hors résultats | Une leçon |
| `quiz` | QCM d'entraînement | Un module |
| `module_exam` | Évaluation chronométrée | Un module |
| `intermediate` | Point d'étape | Plusieurs modules (`assessment_modules`) |
| `final_exam` | Examen final | Plusieurs modules (`assessment_modules`) |

`grants_certificate` indique qu'une évaluation donne droit à l'attestation, et `requires_module_exams` exige en plus la réussite de toutes les évaluations de module. `opens_at` et `closes_at` limitent la disponibilité. `shuffle_questions` et `shuffle_options` commandent le mélange, propre à chaque tentative.

Les tentatives `lesson_check` sont exclues de tous les résultats et statistiques par `is_scored_attempt`, et ne créent ni activité ni ligne de journal.

### Markdown des leçons

Le texte des leçons est en Markdown, avec ces extensions :

| Écriture | Résultat |
| --- | --- |
| `![Légende](illus:cle)` | Schéma vectoriel animé (`lib/content/illustration-keys.ts`) |
| `![Légende](photo:cle)` | Photographie (`lib/content/photos.ts`) |
| `![Légende](figure:cle)` | Figure reprise d'un support, affichée entière avec sa source (`lib/content/figures.ts`) |
| `![Titre](widget:cle)` | Entraînement interactif : `sql`, `sql-playlists`, `sql-ordre-execution`, `hanoi`, ou une trace `trace-…` (`lib/content/traces.ts`) |
| ` ```algo ` | Pseudo-code coloré (syntaxe proche de Pascal, celle du support) |
| ` ```c ` ou ` ```cpp ` | Code C ou C++ coloré |
| ` ```sql ` | Requête SQL colorée, avec un bouton « Exécuter » sur la base festival |
| ` ```sql-playlists ` | Requête exécutée sur la base des playlists |
| ` ```sql-erreur ` | Requête qui doit provoquer une erreur (démonstration d'une contrainte) |
| ` ```sql-syntaxe ` | Syntaxe générale, non exécutable |
| ` ```console ` | Ce qu'affiche un programme à l'exécution |
| `[[Touche]]` | Touche du clavier ou bouton à l'écran |
| `:::type … :::` | Encadré : `attention`, `info`, `astuce`, `miseajour`, `complement`, `correction` |

Les types `miseajour` et `complement` signalent ce qui n'existe pas dans les PDF d'origine ; `correction` rectifie une erreur des supports. Les images ne sont affichées que si elles viennent du bucket `lesson-media`.

### Le bac à sable SQL

`lib/content/databases.ts` contient les deux bases d'exemple du cours de bases de données (festival et playlists), reconstituées depuis les figures du support. Le navigateur les charge dans SQLite compilé en WebAssembly (`sql.js`, copié dans `public/sql` à l'installation) : chaque requête s'exécute localement, sans serveur. La politique de sécurité (CSP) autorise pour cela `'wasm-unsafe-eval'`.

Les tests (`tests/content.test.ts`) exécutent chaque requête SQL des leçons sur ces bases : une requête qui échoue, ou une démonstration d'erreur qui réussit, fait échouer la suite.

### Les supports PDF

Chaque leçon indique ses pages d'origine : `ASD1 25-28` (polycopié d'algorithmique, modules 1 à 9) ou `SQL 4-8` (cours de bases de données, modules 10 à 15). La page de la leçon renvoie au bon PDF de la bibliothèque, ouvert à la bonne page (`lib/supports.ts`).

## Sécurité

La barrière de sécurité est la base de données. Le middleware ne fait que rediriger, et chaque page revérifie les droits côté serveur (`requireRole`, `requirePermission`).

- **RLS** est active sur toutes les tables. Un étudiant ne lit que ses propres données ; un enseignant, celles de ses étudiants attribués.
- **Permissions** : `content.manage`, `assessments.manage`, `resources.manage`, `students.view_all`. Seul un administrateur les attribue. `has_permission` ne les reconnaît qu'à un enseignant actif : accordées à un étudiant, elles restent sans effet. L'administrateur a tous les droits.
- **Anonymes** : aucune lecture de table. Ils n'ont accès qu'à `get_public_program`, `verify_certificate` et à l'insertion dans `contact_messages`.
- **Profils** : le trigger `protect_profile` empêche de modifier son rôle ou son statut, et de retirer le dernier administrateur.
- **Évaluations** : les étudiants ne lisent ni `questions` ni `question_options`. Tout passe par des fonctions `SECURITY DEFINER` :
  - `start_attempt` vérifie la disponibilité et les tentatives, puis tire les questions en les répartissant entre les modules ;
  - `get_attempt` renvoie les questions sans bonne réponse ;
  - `save_answer` contrôle le propriétaire, le chronomètre et la validité des réponses ;
  - `submit_attempt` note côté serveur (`finalize_attempt`, non exposée) ;
  - `get_attempt_review` ne révèle les corrections qu'après soumission.
- **Exercices** : `exercise_solutions` n'est lisible qu'après une ligne dans `exercise_completions`.
- **Stockage** :
  - `resources` est privé, avec un accès par liens signés temporaires, selon le public de la ressource ;
  - `avatars` est privé : chacun n'écrit que dans son dossier, et seule l'équipe pédagogique lit les photos des autres ;
  - `lesson-media` est lisible par adresse, sans donnée personnelle, et seuls les gestionnaires de contenu y écrivent.
- **Journal** : des triggers alimentent `audit_logs` pour les contenus, les rôles, les permissions et les évaluations.
- **En-têtes** : CSP, HSTS et interdiction de l'intégration en iframe, dans `next.config.js`.
- **CSV** : les cellules sont neutralisées contre l'injection de formules (`lib/csv.ts`).

`allow_download` retire le bouton de téléchargement, mais ne constitue pas une protection : un document affiché dans le navigateur peut toujours être récupéré par la personne qui le consulte. Pour réserver un document, utilisez le public « Équipe pédagogique ».

La création de comptes passe par la fonction SQL `admin_create_user`, réservée aux administrateurs : aucune clé secrète n'est nécessaire sur le serveur. La clé secrète est facultative même pour le script `db:upload-support`, qui peut aussi se connecter avec un compte administrateur. Les scripts se connectent en vérifiant le certificat de Supabase avec `supabase/prod-ca-2021.crt`, un certificat public.

## Administration

`lib/admin-features.ts` recense les fonctions d'administration, affichées dans « Toutes les fonctions ». Un test vérifie que chaque lien mène à une page existante. La migration `20261106000008_administration.sql` apporte :

- `site_settings` : organisme, mentions légales, ouverture des inscriptions, bandeau. Le trigger `enforce_registrations` refuse les inscriptions dans la base, même en appelant directement l'API d'authentification.
- `announcements`, `direct_messages`, `user_notes`, `lesson_versions`, `attempt_grants`, et la révocation de `certificates`.
- Les permissions `messages.manage`, `announcements.manage` et `certificates.manage`.
- `can_message` décide qui peut écrire à qui : un étudiant ne contacte jamais un autre étudiant. Un message ne se modifie pas et ne s'efface pas.
- `lesson_versions` est alimentée par trigger et limitée à 20 versions par leçon. Rétablir une version place la version en cours dans l'historique.

Le carnet, les objectifs, les cartes de révision et les leçons à revoir restent dans le navigateur (`localStorage`) : ils ne suivent pas l'étudiant sur un autre appareil.

## Emails et rapports

La plateforme envoie ses propres emails avec nodemailer (`lib/mailer.ts`) : messages groupés, tests et rapports. Les emails d'inscription et de mot de passe restent envoyés par Supabase : « Appliquer à Supabase » lui transmet le serveur et les modèles par son API.

- `email_settings` garde le mot de passe chiffré en AES-256-GCM (`lib/secret-box.ts`). La clé `EMAIL_ENCRYPTION_KEY` n'existe que sur le serveur : un accès à la base ne suffit pas à le relire. La page ne reçoit qu'un indicateur « mot de passe enregistré ».
- Un message groupé crée une ligne par destinataire dans `email_logs`, puis le navigateur demande l'envoi par lots de 10 : aucun appel ne dépasse le temps d'exécution du serveur, et un envoi interrompu se reprend.
- `pickAudience` écarte toujours les comptes désactivés et les personnes désabonnées (`profiles.email_optout`).
- `admin_activity_report` et `admin_email_report` calculent les rapports. Les chiffres viennent de l'activité réelle.

Les informations de l'Institut sont dans `lib/school.ts`, avec leur origine.

## Photos

Aucune photo du site ne montre de personne. `resolvePhotoKey` fait pointer les clés retirées vers leur remplaçante, pour les contenus déjà enregistrés en base. Le logo se décline avec `npm run brand:build` à partir de `public/ipj/images.png`.

## Gestion des erreurs

Les lectures passent par `unwrap` et `rows` (`lib/errors.ts`), qui lèvent une erreur au lieu de renvoyer une liste vide. La page bascule alors sur `app/(app)/error.tsx`, ce qui évite d'afficher à tort « aucun résultat ». Les pages de l'espace connecté ont un squelette de chargement (`loading.tsx`).

## Tests

`npm test` lance, sans service externe :

- `tests/content.test.ts` : intégrité de la formation, couverture des pages du PDF, photographies ;
- `tests/security.test.ts` : scénarios exécutés sur un vrai PostgreSQL embarqué (PGlite), avec les vraies migrations et une reproduction minimale de `auth` et `storage`. Ils couvrent les droits de chaque rôle, les permissions, la notation, le chronomètre, la disponibilité, le tirage, les attestations, les ressources et le stockage ;
- `tests/insights.test.ts` : détection des étudiants en difficulté.

## Choix techniques

- **Next.js 15 et non 14** : la branche 14 n'a plus de correctifs de sécurité.
- **pdf.js, build « legacy »** : le lecteur est identique sur tous les appareils, y compris les navigateurs anciens. Le worker est copié dans `public/` à l'installation.
- **Polices** : Atkinson Hyperlegible, conçue pour la lisibilité, et Bricolage Grotesque pour les titres.
- **Illustrations en SVG** : elles suivent le thème clair ou sombre et redessinent les figures des supports (architecture, organigrammes, schémas relationnels, jointures, GROUP BY…).
- **Photographies** : téléchargées depuis Unsplash et servies par le site, sans dépendance à un service tiers. Les auteurs sont crédités sur `/credits`.
- **Animations** : en CSS, sans bibliothèque. Elles s'arrêtent si l'utilisateur demande de réduire les mouvements. L'écran d'ouverture ne capte aucun clic et s'efface seul.
- **Formulaires** : React 19 vide un formulaire après l'envoi. Les actions renvoient donc `values` pour restaurer la saisie en cas d'erreur.
- **Embarquement PostgREST** : `assessment_modules` crée une relation plusieurs-à-plusieurs entre `assessments` et `modules`. Depuis `assessments`, il faut donc préciser `modules!assessments_module_id_fkey (…)`.
