# GNOSIS — Cahier des charges

Référence fonctionnelle et technique de l'ERP scolaire **GNOSIS**, édité par **INOV AFRIK**.

Version 1.0 — 16 décembre 2026. Les numéros 1 à 550 sont ceux du catalogue international. Ce dossier ne prétend pas que Fedena, OpenEduCat ou Infinite Campus offrent chacun ces 550 fonctions. Il fixe ce que GNOSIS doit savoir faire, dans quel ordre, et avec quelles règles pour que les opérations soient réelles.

Le logiciel déjà dans ce dépôt est le socle : LMS de l'Institut Polytechnique Jameson (cours, exercices, évaluations, attestations, messagerie, annonces, droits, journal). GNOSIS l'étend. Il ne le remplace pas et ne réécrit pas les tables existantes.

## Lire dans cet ordre

| Document | Contenu |
| --- | --- |
| [01 — Cadre](01-cadre.md) | Produit, périmètre, phases, ce qui existe déjà |
| [02 — Acteurs, portails, droits](02-acteurs.md) | Les neuf espaces, les capacités, la matrice |
| [03 — Règles transverses](03-regles.md) | États, argent, notes, numéros, temps, imports, IA |
| [04 — Données](04-donnees.md) | Modèle, tables, migration depuis le LMS |
| [05 — Scolarité](05-scolarite.md) | Pilotage, admissions, élèves, pédagogie, emplois du temps, présences, examens (1–130) |
| [06 — Finances et RH](06-finances-rh.md) | Frais, caisse, comptabilité, personnel, paie (131–185) |
| [07 — Portails et LMS](07-portails-lms.md) | Parents, étudiants, apprentissage en ligne (186–250) |
| [08 — Vie de l'établissement](08-vie-etablissement.md) | Bibliothèque, transport, internat, santé, discipline, stocks, cantine, communication, documents, analytique, anciens, événements (251–455) |
| [09 — Plateforme](09-plateforme.md) | Sécurité logique et physique, IA, intégrations, paramétrage, super-administration (456–550) |
| [10 — Indicateurs](10-indicateurs.md) | Tableaux de bord et formules |
| [11 — API et intégrations](11-api.md) | Contrats techniques |
| [12 — Sécurité et données personnelles](12-securite.md) | Menaces, cloisonnement, conservation |
| [13 — Recette](13-recette.md) | Critères de fin de phase |
| [14 — Feuille de route](14-roadmap.md) | Ordre de construction |
| [15 — Traçabilité](15-tracabilite.md) | Les 550 fonctions, phase et état |

## Règle de pilotage

Une phase n'est pas terminée quand les menus existent. Elle est terminée quand les parcours de la [recette](13-recette.md) passent sur des données réalistes : un élève inscrit, une note publiée, un parent qui paie, un reçu qui ne change plus.

Les fonctions marquées **socle** dans la traçabilité sont déjà dans le dépôt. Celles marquées **partiel** existent pour la formation en ligne et doivent être généralisées à l'établissement. Les autres sont **à faire**.
