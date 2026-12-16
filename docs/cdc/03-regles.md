# 03 — Règles transverses

Ces règles priment sur la description d'un écran. Si un module se tait, c'est ici que se trouve la réponse.

## Cloisonnement

Toute ligne métier porte `tenant_id`. Presque toutes portent aussi `establishment_id`. Les politiques RLS refusent une ligne dont l'établissement n'est pas dans les appartenances actives du compte. Le service role des scripts ignore la RLS, comme aujourd'hui : il ne sert pas aux écrans.

Une requête « tous les élèves du tenant » n'existe que pour un compte qui a une appartenance sur chacun des établissements demandés, ou pour l'administrateur du tenant. Elle n'existe pas pour un enseignant.

## Ce qui ne se supprime pas

Pas de `DELETE` applicatif sur : personne inscrite, inscription, note, bulletin émis, facture émise, paiement, écriture, dossier médical, sanction, journal d'audit.

Les opérations autorisées sont : annuler (statut), contrepasser (avoir, remboursement, révision de note), archiver. L'archivage retire l'objet des listes courantes et le laisse dans la recherche « archives ».

Le contenu LMS (leçon, question) suit les règles déjà en place, y compris l'historique de version des leçons.

## Machines à états

### Candidature

`draft → submitted → incomplete → in_review → waitlisted | accepted | rejected`

- `incomplete` : il manque une pièce obligatoire. Le déposant peut renvoyer. On revient à `submitted`.
- `accepted` n'inscrit pas. L'inscription est un second acte : frais de dossier soldés si exigés, classe attribuée, matricule pris dans la même transaction.
- `rejected` et `cancelled` gardent le dossier.
- Une réinscription est une campagne de type `reenrollment` : elle propose la personne existante, elle n'en crée pas une deuxième.

### Inscription élève

`pre_enrolled → enrolled → suspended → transferred | withdrawn | excluded | completed`

- `suspended` est une mesure disciplinaire ou administrative temporaire. L'élève reste dans l'effectif, hors appel si le paramètre le dit.
- `withdrawn` : abandon. Date et motif obligatoires.
- `completed` : fin de cycle. Le dossier part aux anciens sans copie manuelle.
- Passage et redoublement sont des événements d'année, pas des suppressions : `promoted`, `repeated`, `oriented`.

### Contrôle (carnet de notes)

`open → closed → validated`

- Tant que `open`, l'enseignant saisit. Une cellule vide n'est pas un zéro.
- `closed` fige la saisie. Une correction crée une **révision** (ancienne valeur, nouvelle, motif, auteur), elle n'écrase pas en silence.
- `validated` : le directeur des études a vérifié la matière pour la classe.
- Le bulletin de période ne se publie que si tous les contrôles obligatoires de la période sont `validated`, ou explicitement dispensés.

### Bulletin

`draft → published → void`

- `published` écrit un snapshot (notes, moyennes, rangs, appréciations, hash). Le PDF et le QR pointent sur ce snapshot.
- Une correction ultérieure n'altère pas le PDF déjà remis. Elle produit une nouvelle version `published`, l'ancienne passe en historique, le QR de l'ancienne reste vérifiable et indique « remplacée par la version n+1 ».
- `void` est réservé à une émission faite par erreur (mauvaise classe). Motif, audit, la version reste lisible par la scolarité.

### Facture

`draft → issued → partial → paid`, ou `cancelled` par avoir.

- Une facture `issued` avec un paiement ne se supprime pas et ne se réécrit pas. On émet un avoir.
- Les numéros de facture et de reçu sont gapless **par établissement et par année civile**, pris dans une transaction (`nextval` dédié ou équivalent). Un échec après prise de numéro laisse un numéro annulé, jamais réattribué en douce.

### Paiement

`pending → confirmed | failed`, puis éventuellement `reversed`.

- Seul `confirmed` alloue de l'argent à une facture.
- Le retour navigateur d'un opérateur Mobile Money ne confirme rien. Seul le webhook signé, ou une saisie manuelle du caissier avec référence opérateur, confirme.
- Montant webhook différent du montant attendu : paiement en `failed` métier « écart de montant », aucune allocation, alerte comptable.
- Clé d'idempotence obligatoire sur toute création de paiement.
- Un parent de plusieurs enfants choisit l'enfant. Aucune allocation silencieuse d'un enfant sur un autre.
- Allocation par défaut : factures ouvertes de cet élève, la plus ancienne d'abord. Le comptable peut ventiler autrement avant confirmation manuelle.
- Le remboursement ne supprime pas le paiement. Il crée un décaissement et réduit les allocations.

### Appel

Un appel par `(classe, créneau, date)`. Statuts élève : `present`, `late`, `absent`.

- À la clôture, tout élève non marqué devient `absent`.
- `late` enregistre les minutes.
- L'absence est `unexcused` jusqu'à justification acceptée.
- Justification : `submitted → accepted | rejected`. L'acceptation par la scolarité ou le directeur des études change le motif, pas l'historique : l'appel du matin reste, la justification s'y accroche.
- Correction après clôture : capacité `attendance.correct`, motif, audit. Si une notification est déjà partie, une notification de correction part aussi.
- Pas de notification entre 21 h et 6 h, fuseau de l'établissement. Elles partent à 6 h.

### Congé personnel (phase 2)

`submitted → approved | rejected → taken | cancelled`. Le solde ne devient négatif que si un paramètre d'établissement l'autorise.

### Document émis

`issued → revoked | superseded`. Même règle de snapshot que le bulletin.

## Notes et moyennes

Deux coefficients, jamais confondus :

- **poids du contrôle** dans la matière (`grade_items.weight`) ;
- **coefficient de la matière** dans la moyenne générale (`program_subjects.coefficient`).

Formule, une fois le contrôle clos :

- moyenne de matière = Σ (valeur × poids) / Σ (poids des contrôles pris en compte) ;
- moyenne générale = Σ (moyenne de matière × coefficient) / Σ (coefficients des matières prises en compte).

Valeurs spéciales, par contrôle :

| Code | Signification | Effet par défaut |
| --- | --- | --- |
| vide | non saisi | bloque la clôture |
| nombre | note sur l'échelle | entre dans la moyenne |
| `ABS` | absent | examen sommatif : compte pour 0 si non justifié ; contrôle continu : exclu. Paramétrable par contrôle |
| `EJ` | absence justifiée | exclu de la moyenne, visible sur le bulletin |
| `DISP` | dispensé | exclu, coefficient de matière retiré de la moyenne générale si toutes les notes de la matière sont dispensées |
| `NR` | non rendu | compte pour 0 dès la clôture |

Le zéro saisi est un zéro. Il n'est pas une cellule vide.

Barème par défaut `tg-secondaire-20` :

- échelle 0 à 20, pas de 0,25 ;
- mention : moins de 10 insuffisant, 10 à moins de 12 passable, 12 à moins de 14 assez bien, 14 à moins de 16 bien, 16 à 20 très bien ;
- note éliminatoire : si la matière est sous le seuil paramétré (souvent 7 ou 8), le bulletin le signale. Elle ne fait redoubler automatiquement que si le barème de l'établissement le dit.

Barème par défaut `lmd` pour le supérieur :

- unité d'enseignement, crédits, compensation dans le semestre si la moyenne générale est au moins 10 et qu'aucune note éliminatoire n'est sous le seuil ;
- une UE validée est capitalisée ;
- la session de rattrapage remplace la note de l'épreuve selon le paramètre `retake_policy` : `replace`, `best`, ou `cap`. Défaut universitaire : `best`.

Rangs :

- calculés sur la moyenne générale publiable, parmi les élèves `enrolled` de la classe non dispensés de classement ;
- ex æquo : rang partagé, le suivant saute (1, 2, 2, 4). Paramètre `competition` (défaut) ou `dense` (1, 2, 2, 3) ;
- le parent voit le rang et l'effectif, pas le nom des autres.

Arrondis : calcul interne en décimal exact (pas un flottant binaire), affichage à deux décimales, moitié vers le pair pour les moyennes, saisie refusée hors pas du barème. Les rangs n'arrondissent pas la moyenne une seconde fois : ils utilisent la valeur affichée, pour que deux bulletins identiques à l'écran ne se classent pas différemment.

## Argent

- Montant stocké en entier dans la plus petite unité **utilisée**. Pour XOF : le franc. Pas de `float`, pas de `double`.
- Une ligne de facture = un type de frais × une quantité × un prix unitaire, moins exonération, moins remise, moins prise en charge de bourse.
- L'exonération réduit la ligne **avant** émission. La bourse est une prise en charge par un tiers (le compte du boursier), pas une gomme magique : l'établissement voit qui doit encore payer.
- La remise exceptionnelle a un motif, un auteur, un plafond par rôle. Au-dessus du plafond : validation du directeur.
- La caisse du jour : ouverture avec fond, mouvements, clôture avec écart justifié. Un caissier ne clôture pas la caisse d'un autre.
- Relance : à J+3, J+15 et J+30 après échéance, paramétrable, par les canaux autorisés du parent. Arrêt dès que le solde de la facture est nul. Le texte de la phase 1 est un modèle, pas une génération libre.

Écriture minimale dès qu'un paiement est confirmé (phase 1) :

- débit du compte de trésorerie (caisse, banque ou portefeuille Mobile Money) ;
- crédit du compte client auxiliaire de l'élève.

À l'émission de la facture :

- débit du client ;
- crédit du produit (frais de scolarité, transport, etc.).

Les numéros de compte proposés (411, 521, 571, 706) sont des défauts SYSCOHADA, modifiables. Le portefeuille Mobile Money est un compte de trésorerie de classe 5 choisi par le comptable, pas un numéro inventé par le logiciel. L'analytique par département et la comptabilité fournisseurs arrivent en phase 3, sur ces mêmes pièces.

## Temps et numéros

- Stockage `timestamptz` en UTC. Affichage dans le fuseau de l'établissement.
- Une année scolaire a des périodes (trimestre, semestre, session) qui ne se chevauchent pas pour un même cycle.
- Matricule attribué une seule fois, à l'inscription, jamais réutilisé. Format paramétrable, défaut `{ANNEE}-{CODE_ETAB}-{SEQUENCE:5}`.
- Les numéros de facture, de reçu, d'attestation et de bulletin suivent la même discipline de séquence.

## Imports

- CSV en phase 1 (élèves, notes). Excel en phase 2, converti vers le même contrôle que le CSV.
- L'import ne crée pas un doublon de personne. Correspondance proposée sur établissement + nom + prénoms + date de naissance. Un humain confirme la fusion. Jamais de fusion automatique.
- Un fichier de notes désigne des matricules. Un matricule inconnu rejette la ligne, pas le fichier entier. Le rapport de lignes refusées est téléchargeable.
- Les notes importées arrivent dans un contrôle `open`. Elles ne se publient pas toutes seules.

## Notifications

Un événement (absence close, bulletin publié, facture échue, note publiée) écrit une ligne `notification_jobs`. Un canal (e-mail déjà là, plus tard SMS, WhatsApp, push) l'envoie. L'échec se réessaie. L'historique (fonction 380) est cette table, pas une boîte mail parallèle.

Le parent choisit ses canaux, dans la limite de ce que l'établissement a activé. L'absence et l'urgence de sécurité partent même si le parent a coupé la newsletter. Il ne peut pas couper les alertes d'absence.

## Hors ligne (phase 2)

Uniquement l'appel du jour et un brouillon de notes, sur l'appareil de l'enseignant, pour les classes déjà chargées.

- À la reconnexion, envoi de la file.
- Conflit d'appel : la version serveur déjà close gagne, le brouillon local va dans une file « à relire », visible. Pas d'écrasement.
- Conflit de note : même règle.
- Paiement, médical, droits, émission de document : en ligne seulement.

## IA (phase 4)

Toute suggestion (commentaire de bulletin, question de QCM, signalement de décrochage, extraction OCR d'un dossier) est une ligne `ai_suggestions` en `draft`. Elle devient visible des familles ou comptablement réelle seulement après un `accepted` par un compte nommé. `rejected` reste dans l'audit. Le modèle et le prompt sont enregistrés avec la suggestion.

L'OCR d'une pièce d'identité préremplit un formulaire. Il ne valide pas l'admission.

## Documents et QR

Les attestations LMS vérifiables publiquement sont le modèle. GNOSIS l'étend aux attestations d'inscription, bulletins et certificats de scolarité.

La page publique reçoit le jeton du QR et répond : document authentique ou non, nom, type, date, établissement, statut (`valide`, `remplacé`, `révoqué`). Elle ne montre pas le bulletin entier à un inconnu. Le détail reste derrière le compte autorisé.

La signature de la phase 1 est la validation par un rôle (`grades.publish`, `documents.issue`), nominative, horodatée. La signature électronique qualifiée est un connecteur de phase 3, sur le même snapshot.

## Préférences d'établissement (phase 1)

Identité (nom, logo, adresse), fuseau, devise, format de date, barème actif, calendrier, seuils d'alerte d'absence (défaut : 3 absences non justifiées sur 30 jours), plafonds de remise, canaux de notification, modules activés.

Le logo et les couleurs suivent le thème déjà utilisé. Un thème clair ou sombre par utilisateur arrive avec le paramétrage avancé (phase 2), pas comme un chantier à part.

Les champs personnalisés et les formulaires entièrement libres sont en phase 2. En phase 1, les formulaires d'admission ont une liste de pièces obligatoire paramétrable (libellé, obligatoire ou non). C'est assez pour les dossiers réels, sans constructeur de formulaires.
