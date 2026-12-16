# 01 — Cadre

## Produit

**GNOSIS** est l'ERP de gestion d'établissements d'enseignement d'INOV AFRIK. Il couvre une école, un collège, un lycée, un institut ou une université, un seul site ou plusieurs, dans un même outil.

Le premier établissement déjà décrit dans le code est l'Institut Polytechnique Jameson à Lomé (`lib/school.ts`). Les déploiements suivants sont d'autres clients d'INOV AFRIK, isolés les uns des autres.

Nom commercial du logiciel : GNOSIS. Éditeur et opérateur de la plateforme : INOV AFRIK. Le nom d'un établissement client ne devient jamais le nom du produit.

## Ce que le dépôt sait déjà faire

Le dépôt `algo` est une application Next.js (App Router), React, TypeScript, Tailwind, shadcn/ui, Supabase (PostgreSQL, Auth, Storage), hébergée sur Vercel. La documentation d'exploitation, le schéma et les tests sont dans `docs/EXPLOITATION.md`, `docs/TECHNIQUE.md` et `tests/`.

Aujourd'hui, un administrateur, un enseignant et un étudiant travaillent sur **une formation en ligne** :

- parcours `formations → modules → chapters → lessons`, exercices, ressources ;
- évaluations (QCM, examen de module, examen final), tentatives, corrections ;
- attestation vérifiable publiquement ;
- progression, reprise de lecture, détection d'étudiants en difficulté (`lib/insights.ts`) ;
- messagerie, annonces, campagnes e-mail ;
- permissions (`content.manage`, `assessments.manage`, `resources.manage`, `students.view_all`, `messages.manage`, `announcements.manage`, `certificates.manage`) ;
- journal d'audit, exports CSV, paramètres, page de santé.

Les rôles en base sont `admin`, `teacher`, `student`. Il n'y a pas d'établissement, de parent, de frais, d'appel, ni de bulletin scolaire. Les notes du LMS sont des pourcentages de QCM. Elles ne sont pas des notes sur 20 de composition.

GNOSIS garde ce LMS comme module d'apprentissage. Le carnet de notes de l'établissement est un autre objet : un contrôle peut *reprendre* une tentative de QCM, il n'est pas cette tentative.

## À qui ça sert

Un établissement doit pouvoir, sans tableur parallèle :

1. inscrire un élève et lui donner un matricule ;
2. le placer dans une classe, une filière et une année ;
3. faire l'appel et prévenir les parents ;
4. saisir les notes, calculer moyennes et rangs, faire valider puis publier un bulletin figé ;
5. facturer les frais, encaisser en espèces ou par Mobile Money, émettre un reçu, relancer les impayés ;
6. ouvrir au parent et à l'élève uniquement ce qui a été publié.

Le reste du catalogue (internat, cantine, paie, IA, solveur d'emploi du temps) vient ensuite, sur les mêmes personnes et la même caisse, pas dans un second logiciel.

## Périmètre

Inclus :

- multi-établissements et, plus tard, multi-campus ;
- maternelle, primaire, secondaire, supérieur et formation professionnelle, par paramétrage (cycles, périodes, barèmes) et non par des copies du logiciel ;
- franc CFA (XOF) en entier, autres devises plus tard ;
- Mobile Money : au Togo, Yas (ex-T-Money) et Moov Money (Flooz) ; ailleurs dans l'UEMOA, Orange Money, Wave, MTN MoMo, derrière une seule interface fournisseur ;
- calendriers et systèmes de notation locaux, configurables ;
- français comme langue de l'interface livrée. L'anglais et les autres langues s'ajoutent sans réécrire les écrans.

Hors périmètre, y compris dans les phases tardives :

- moteur de visioconférence maison (on enregistre un lien Google Meet, Zoom ou Teams) ;
- remplacement d'un expert-comptable pour la liasse fiscale et la clôture ;
- diagnostic médical, décision automatique d'exclusion, publication automatique d'une note ou d'une sanction par un modèle ;
- reconnaissance faciale ;
- application native iOS/Android tant que le web responsive couvre la consultation. Un pointage hors ligne limité est prévu ; ce n'est pas une application magasin.

## Les neuf espaces

Un seul applicatif, un seul shell, des menus selon les droits. Les neuf espaces du catalogue sont des **jeux de widgets et d'écrans**, pas neuf produits :

1. Direction
2. Enseignant (déjà `/enseignant`)
3. Élève (déjà `/etudiant`)
4. Parent (`/famille`)
5. Comptabilité (`/finances`)
6. Ressources humaines (`/rh`)
7. Bibliothèque (`/bibliotheque`)
8. Sécurité physique (`/securite`)
9. Super-administration INOV AFRIK (`/plateforme`)

La scolarité quotidienne (admissions, classes, appel, notes) est sous `/scolarite`, partagée par la direction des études, le secrétariat et les enseignants selon les capacités.

Le sélecteur de formation déjà présent dans l'interface est le modèle du futur sélecteur d'établissement actif.

## Exigences non négociables

Reprises du catalogue, avec le niveau retenu pour GNOSIS.

| Exigence | Niveau | Traduction concrète |
| --- | --- | --- |
| Rôles et permissions | Obligatoire | Capacités par établissement, dès la phase 1. Un parent n'est pas un rôle coché sur un compte salarié. |
| Traçabilité et audit | Obligatoire | Déjà en place. Toute correction de note, de paiement, d'appel ou de dossier médical s'y ajoute. |
| Sauvegardes et restauration | Obligatoire | Déjà décrites dans `docs/EXPLOITATION.md`. La phase 1 ajoute une restauration d'essai datée, pas un second système de backup. |
| Gestion financière intégrée | Obligatoire | Facture, encaissement, reçu, compte élève, écriture minimale. Le grand livre complet vient après, sur les mêmes pièces. |
| Workflow de validation | Obligatoire | Machines à états explicites (admission, note, facture, bulletin). Un moteur graphique de workflows quelconques n'est pas le sujet de la phase 1. |
| Multi-établissements | Obligatoire | Dès le modèle de données, même s'il n'y a qu'un client au début. |
| Portails parent et étudiant | Obligatoire | L'étudiant existe. Le parent est en phase 1. |
| Mobile | Obligatoire | Les écrans d'appel, de note, de consultation et de paiement tiennent sur un téléphone. Pas d'application native pour cela. |
| API et intégrations | Obligatoire | Webhook de paiement en phase 1. API REST générale en phase 2. Le LMS actuel passe par des actions serveur : on ne les réécrit pas pour le plaisir. |
| Protection des données | Obligatoire | Cloisonnement par établissement, dossier médical à part, mineurs, registre des traitements. |
| Mode hors ligne | À prévoir | Phase 2, limité à l'appel et au brouillon de notes. Jamais les paiements ni le médical. |
| IA | Avancé | Phase 4. Les relances et alertes de la phase 1 sont des règles, pas un modèle. |
| BI prédictif | Avancé | Phase 4. L'heuristique d'étudiants en difficulté du LMS reste, et s'étend plus tard au décrochage scolaire. |

## Phases

| Phase | Promesse | On s'arrête quand |
| --- | --- | --- |
| 0 — Socle | Le LMS actuel | Déjà livré |
| 1 — Établissement opérable | Inscrire, appeler, noter, publier le bulletin, facturer, encaisser, ouvrir le portail parent | La recette de phase 1 passe |
| 2 — Vie scolaire | Emploi du temps saisi, discipline, RH sans paie, santé, SMS et WhatsApp, imports Excel, API | La recette de phase 2 passe |
| 3 — Services | Bibliothèque, cantine, transport, internat, stocks, événements, stages, paie, comptabilité élargie | Chaque service clôture son stock, son prêt ou son coût |
| 4 — Avancé | Solveur d'emploi du temps, SSO, BI libre, IA avec validation humaine, prédiction de décrochage | Aucune sortie d'IA n'est publiée seule |

Le détail des numéros de catalogue par phase est dans [15-tracabilite.md](15-tracabilite.md). L'ordre de construction est dans [14-roadmap.md](14-roadmap.md).

## Contexte UEMOA, sans figer le droit dans le code

Le Togo est le premier pays. Le produit ne code pas « la loi togolaise » dans des `if`. Il expose des paramètres que l'établissement fait valider par son comptable et, pour les données personnelles, au regard de la loi n°2019-014 du 29 octobre 2019 relative à la protection des données à caractère personnel :

- devise par défaut XOF, montants entiers (le franc CFA n'a pas de centime utilisé) ;
- fuseau `Africa/Lome`, formats de date `jj/mm/aaaa` ;
- barème par défaut du secondaire sur 20, et barème LMD pour le supérieur, tous deux remplaçables ;
- année scolaire par défaut d'octobre à juillet, trois trimestres ou deux semestres selon le cycle ;
- codes de taxe par type de frais (exonéré ou taux), choisis par l'établissement ;
- plan comptable proposé, modifiable, compatible SYSCOHADA révisé. GNOSIS propose des comptes, il n'impose pas la liasse.

Les autres pays de l'UEMOA réutilisent les mêmes paramètres (devise souvent identique, opérateur Mobile Money et barème différents).

## Vocabulaire

| Mot dans GNOSIS | Sens |
| --- | --- |
| Tenant | Client d'INOV AFRIK, groupe scolaire, isolé des autres |
| Établissement | École, institut ou université appartenant à un tenant |
| Campus | Site physique d'un établissement |
| Personne | Identité civile, avec ou sans compte de connexion |
| Compte | Login (`profiles`, lié à Supabase Auth) |
| Élève / étudiant | Personne inscrite. L'interface dit « élève » ou « étudiant » selon le cycle. La base dit `student`. |
| Responsable | Parent ou tuteur lié à un élève |
| Programme | Cursus officiel (MEI, 6e, licence). Distinct d'une formation LMS |
| Formation | Parcours en ligne déjà en base (`formations`) |
| Classe | Groupe d'élèves pour une année (6e A, L1 MEI) |
| Matière | Discipline notée |
| Évaluation LMS | QCM ou examen en ligne (`assessments`) |
| Contrôle | Épreuve du carnet de notes (interrogation, devoir, composition) |
| Publication | Moment où le parent et l'élève voient une donnée. Avant, ils ne la voient pas. |
| Snapshot | Copie figée d'un bulletin, d'un reçu ou d'une attestation |

Les tables et les colonnes restent en anglais, comme le schéma actuel. L'interface reste en français.

## Choix de conception assumés

Ces choix évitent de construire un second ERP à l'intérieur de l'ERP. Chacun a un plafond et une suite.

1. **Pas de moteur de workflow générique en phase 1.** Les parcours critiques ont une machine à états écrite dans le code. Plafond : on ne dessine pas un circuit arbitraire. Suite : en phase 2, on paramètre *qui* valide les étapes déjà prévues (secrétariat, directeur des études, direction), pas des étapes inventées par clic.
2. **Pas de visioconférence maison.** Un cours en ligne stocke une URL et, si le fournisseur l'envoie, une présence. Suite : webhooks Zoom ou Teams.
3. **Pas de solveur d'emploi du temps avant la phase 4.** La phase 2 saisit l'emploi du temps et refuse les conflits. Suite : un solveur branché sur les mêmes créneaux, désactivé par défaut.
4. **Le grand livre minimal précède le vrai logiciel comptable.** Phase 1 : client, caisse, produit. Suite : journaux, analytique, export vers l'outil du cabinet.
5. **L'appel biométrique n'est jamais le seul canal.** Carte, QR ou appel nominal restent possibles. La biométrie est un adaptateur de phase 4, avec consentement et durée de conservation.
6. **L'IA rédige, un humain publie.** Aucune exception pour les notes, les sanctions, le médical et les écritures comptables.
