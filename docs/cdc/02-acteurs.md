# 02 — Acteurs, portails et droits

## Deux mécanismes, pas un

Le LMS actuel met des permissions sur un compte enseignant (`user_permissions`). Un étudiant qui recevrait `content.manage` ne peut rien en faire : `has_permission` l'ignore. Ce garde-fou reste.

GNOSIS sépare trois choses que le catalogue mélange :

1. **Le lien**, qui ouvre un portail sans aucune capacité de gestion.
   - Un compte élève voit son dossier publié.
   - Un compte responsable voit les élèves qui lui sont liés, et seulement eux.
   - On ne « donne » pas à un parent la permission `grades.enter`. Ce droit n'existe pas sur ce type de compte.
2. **L'appartenance** d'un compte à un établissement, avec un rôle de personnel.
3. **Les capacités** du personnel, sur cet établissement.

Un même compte peut être enseignant dans l'établissement A et parent d'un élève de l'établissement B. Le sélecteur d'établissement actif change le menu. Les données de A ne sortent pas dans une requête faite pour B.

L'administrateur du LMS (`profiles.role = admin`) devient, le temps de la migration, administrateur de l'établissement par défaut. Ensuite, « admin de tout le tenant » et « super-admin INOV AFRIK » sont deux comptes différents.

## Portails

| Portail | Qui | Voit | Ne voit pas |
| --- | --- | --- | --- |
| Plateforme | Salarié INOV AFRIK | Tenants, offres, modules activés, santé technique | Messages, notes, médical, pièces d'identité, sauf accès d'assistance chronométré |
| Direction | Direction générale | Indicateurs, décisions, audits de son tenant | Dossier médical détaillé |
| Scolarité | Directeur des études, secrétariat | Dossiers, classes, notes avant publication, admissions | Paie, médical |
| Enseignant | Enseignant, professeur principal | Ses classes, ses contrôles, l'appel de ses séances | Les notes des matières qu'il n'enseigne pas, la caisse, le médical |
| Élève | Élève | Son publié : cours, notes publiées, emploi du temps, factures qui le concernent | Les autres élèves, les brouillons, les appréciations non publiées |
| Famille | Responsable | La même chose, pour chaque enfant lié | Les autres enfants de la classe (rang affiché sans liste nominative des camarades : « 4e/32 ») |
| Finances | Comptable, caissier | Factures, caisse, relances | Appréciations, médical. Le caissier encaisse ; il ne modifie pas un barème de notes |
| RH | Responsable RH | Contrats, congés, présences du personnel | Notes des élèves, médical élèves |
| Bibliothèque | Bibliothécaire | Catalogue, prêts | Dossier scolaire, sauf le nom et la classe nécessaires au prêt |
| Infirmerie | Personnel habilité | Dossier médical | Le reste de l'équipe n'a qu'une alerte « précaution médicale » sans motif, et seulement si l'autorisation le permet |
| Sécurité | Agents d'accueil | Badges, visiteurs, entrées | Notes, frais, médical |
| Services | Cantine, transport, internat | Leur service | Le dossier scolaire au-delà du nom, de la classe et des régimes ou arrêts autorisés |

Le professeur principal est un **drapeau** sur l'affectation à la classe, pas un rôle de plus. Il saisit l'appréciation générale et voit toutes les matières de sa classe en lecture. Il ne modifie pas la note d'un collègue.

## Rôles de personnel

Les rôles sont des **paquets de capacités** que l'administrateur peut ajuster. Le rôle seul ne suffit pas dans les règles : le code vérifie la capacité.

| Rôle | Paquet de départ |
| --- | --- |
| `director` | Pilotage, validation finale des bulletins, audit en lecture, paramètres d'établissement |
| `director_of_studies` | Structure pédagogique, admissions, classes, validation des notes, conseils |
| `secretary` | Dossiers, pièces, attestations, réinscriptions |
| `teacher` | Appel, saisie des notes de ses affectations, cours LMS de ses classes, messagerie |
| `accountant` | Frais, factures, remises, bourses, journaux, rapports financiers |
| `cashier` | Encaissement, reçu, caisse du jour. Pas d'annulation de facture |
| `hr` | Dossiers personnel, congés, présences personnel |
| `payroll` | Paie. Attribué explicitement, absent du rôle RH par défaut |
| `librarian` | Catalogue et prêts |
| `nurse` | Dossier médical |
| `security_officer` | Accès physique et visiteurs |
| `service_staff` | Cantine, transport ou internat, selon des capacités fines |

`platform_admin` n'est pas un rôle d'établissement. Il vit dans `platform_admins`.

## Capacités

Les codes existants restent. Les nouveaux suivent le même format `domaine.action`.

| Code | Effet |
| --- | --- |
| `content.manage` | Formations LMS, modules, leçons (existant) |
| `assessments.manage` | QCM et examens en ligne (existant) |
| `resources.manage` | Ressources numériques (existant) |
| `students.view_all` | Tous les étudiants du LMS de l'établissement, pas seulement ceux attribués (existant) |
| `messages.manage` | Messages de contact du site (existant) |
| `announcements.manage` | Annonces (existant) |
| `certificates.manage` | Attestations LMS (existant) |
| `establishment.manage` | Fiche établissement, années, périodes, modules activés |
| `academic.structure` | Cycles, niveaux, classes, matières, coefficients, salles |
| `admissions.manage` | Candidatures, pièces, liste d'attente, matricule |
| `students.manage` | Fiche élève, affectations, passages, abandons |
| `pedagogy.manage` | Programmes officiels, progressions, conseils |
| `timetable.manage` | Emplois du temps, remplacements, réservations |
| `attendance.take` | Ouvrir et clore l'appel de ses séances |
| `attendance.correct` | Corriger un appel clos, motif obligatoire |
| `grades.enter` | Saisir les contrôles de ses affectations |
| `grades.validate` | Valider les notes d'une classe avant publication |
| `grades.publish` | Publier le bulletin figé |
| `finance.configure` | Types de frais, échéanciers, remises types |
| `finance.invoice` | Émettre, annuler par avoir |
| `finance.collect` | Encaisser, éditer un reçu |
| `finance.refund` | Rembourser |
| `finance.accounting` | Journaux, comptes, exports comptables |
| `hr.manage` | Contrats, congés, affectations RH |
| `payroll.manage` | Éléments de paie et bulletins de salaire |
| `health.access` | Dossier médical |
| `discipline.manage` | Incidents et sanctions |
| `library.manage` | Catalogue et prêts |
| `transport.manage` | Lignes, véhicules, affectations |
| `boarding.manage` | Chambres et permissions de sortie |
| `inventory.manage` | Stocks et achats |
| `canteen.manage` | Menus, abonnements |
| `communications.send` | SMS, WhatsApp, campagnes |
| `documents.issue` | Générer une pièce administrative |
| `analytics.view` | Indicateurs au-delà de sa classe |
| `settings.manage` | Barèmes, modèles, notifications, identité visuelle |
| `audit.view` | Lire le journal |
| `integrations.manage` | Clés API, webhooks, connecteurs |

Une capacité est toujours évaluée **avec** l'établissement actif. `grades.enter` ne donne pas la main sur une classe sans affectation enseignante, sauf `grades.validate` qui porte sur les classes de l'établissement.

## Actions par portail

Lecture utile pour la recette. Le détail des boutons est dans les modules.

| Action | Direction | Études | Secrétariat | Enseignant | Comptable | Caissier | Parent | Élève |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Créer l'année et les classes | oui | oui | | | | | | |
| Déposer une candidature | | | oui | | | | oui (préinscription) | |
| Valider l'admission et le matricule | oui | oui | | | | | | |
| Modifier la fiche élève | | oui | oui | | | | | |
| Faire l'appel | | oui | | ses séances | | | | |
| Justifier une absence | | oui | oui | | | | oui | |
| Saisir une note | | oui | | ses contrôles | | | | |
| Valider les notes | oui | oui | | | | | | |
| Publier le bulletin | oui | oui | | | | | | |
| Consulter la note publiée | oui | oui | oui | ses matières | | | ses enfants | lui |
| Consulter un brouillon | oui | oui | | ses saisies | | | | |
| Configurer les frais | oui | | | | oui | | | |
| Émettre une facture | | | | | oui | | | |
| Encaisser | | | | | oui | oui | payer en ligne | payer en ligne |
| Annuler une facture émise | oui | | | | oui (avoir) | | | |
| Voir le journal d'audit | oui | | | | ses pièces | | | |

Les portails bibliothèque, infirmerie, RH, sécurité et services n'apparaissent dans le menu que si le module est activé pour l'établissement **et** que le compte a la capacité.

## Super-administration INOV AFRIK

Le super-admin :

- crée un tenant, son établissement initial, son administrateur, les modules souscrits et la date de fin d'abonnement ;
- suspend un tenant : les comptes se connectent et tombent sur un écran d'abonnement inactif, les données restent ;
- ne lit pas le contenu pédagogique, les messages, les notes, les paiements détaillés ni le médical dans l'écran normal ;
- peut ouvrir une **assistance** : durée maximale 4 heures, motif obligatoire, bannière visible par les administrateurs du tenant, chaque lecture et écriture journalisée, fin automatique. Pas d'assistance silencieuse.

La santé de la plateforme (files, erreurs, sauvegardes) est le seul écran transverse permanent. Elle reprend `/admin/sante` et n'affiche pas de données d'élèves.

## Comptes, sessions, délégation

- Un responsable a un seul compte pour plusieurs enfants (fonction 187).
- Un élève a son propre compte. Le parent ne se connecte pas « en tant qu'élève ».
- Pas de compte partagé de classe.
- Une personne sans e-mail (jeune élève) peut ne pas avoir de login : le parent opère. Le login élève devient obligatoire selon le paramètre du cycle (par défaut : à partir du collège).
- Expiration de session : session Supabase, durée maximale 12 heures pour le personnel de caisse et d'infirmerie, 30 jours renouvelés pour les autres tant que le mot de passe est valide. Le détail est en [12-securite.md](12-securite.md).
- Le dernier administrateur d'un établissement ne peut pas être retiré, comme le trigger actuel `protect_profile` empêche de retirer le dernier admin.

## Groupes

La phase 2 ajoute des groupes (`teachers-maths`, `cashiers-shift-a`) pour attribuer un paquet de capacités d'un coup. Un groupe ne traverse pas un établissement. La phase 1 attribue les capacités une à une ou via le rôle : c'est suffisant, et c'est déjà le modèle du LMS.
