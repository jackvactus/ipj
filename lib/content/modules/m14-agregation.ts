import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const ENSEMBLES = "operateurs-ensemblistes";
const NULLS = "not-exists-et-valeurs-null";
const AGREGATS = "fonctions-d-agregation";
const GROUPBY = "group-by-et-having";
const ORDRE = "ordre-d-execution-et-sous-requetes";

export const m14: SeedModule = {
  slug: "ensembles-agregats-groupements",
  title: "SQL : ensembles, agrégats et regroupements",
  description:
    "Combiner des résultats avec UNION, INTERSECT, EXCEPT, IN et NOT EXISTS ; piège des valeurs NULL ; calculer avec COUNT, SUM, AVG, MIN et MAX ; regrouper avec GROUP BY et filtrer les groupes avec HAVING ; ordre réel d'exécution d'une requête.",
  objectives: [
    "Utiliser UNION, INTERSECT et EXCEPT",
    "Comprendre le piège de NOT IN avec NULL et utiliser NOT EXISTS",
    "Calculer des statistiques avec les fonctions d'agrégation",
    "Regrouper avec GROUP BY et filtrer avec HAVING",
    "Connaître l'ordre réel d'exécution d'une requête",
  ],
  illustration: "group-by",
  coverImage: "portable-fenetre",
  chapters: [
    {
      slug: "combiner-des-resultats",
      title: "Combiner des ensembles de résultats",
      description: "Les opérateurs ensemblistes et les sous-requêtes.",
      lessons: [
        {
          slug: ENSEMBLES,
          title: "UNION, INTERSECT, EXCEPT, IN et NOT IN",
          summary: "Réunir, croiser ou soustraire les résultats de deux requêtes ; les sous-requêtes avec IN et NOT IN.",
          objectives: [
            "Distinguer combinaison horizontale (jointure) et verticale (ensembles)",
            "Utiliser UNION, INTERSECT et EXCEPT",
            "Écrire une sous-requête avec IN et NOT IN",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 37-40",
          body: `Une **jointure** fusionne les informations de plusieurs tables **ligne par ligne** : elle combine les données **horizontalement**, en ajoutant des colonnes.

Parfois, on veut combiner des **ensembles complets de résultats**, comme en mathématiques : **réunir**, **croiser** ou **soustraire**. Les **opérateurs ensemblistes** combinent les résultats de plusieurs requêtes SELECT en un seul ensemble : la combinaison est **verticale**, on empile ou on compare des lignes.

Ils s'appliquent uniquement à des résultats qui ont **le même nombre de colonnes**, de **types compatibles**.

## UNION, INTERSECT et EXCEPT

| Opérateur | Rôle | En mathématiques |
| --- | --- | --- |
| **UNION** | combine les lignes des deux ensembles, en supprimant les doublons | ∪ (union) |
| **INTERSECT** | conserve seulement les lignes communes aux deux ensembles | ∩ (intersection) |
| **EXCEPT** | conserve les lignes de la 1re requête absentes de la seconde | \\ (différence) |

![Union, intersection et différence](illus:ensembles)

Ces trois opérateurs **retirent les doublons** par défaut. Pour les conserver, on ajoute **ALL** : \`UNION ALL\`, \`INTERSECT ALL\`, \`EXCEPT ALL\` (selon les SGBD : SQLite n'accepte que \`UNION ALL\`).

Les villes des spectateurs **et** celles des concerts, chacune une fois :

\`\`\`sql
SELECT ville FROM Spectateur
UNION
SELECT ville FROM Concert
ORDER BY ville;
\`\`\`

Les villes présentes **dans les deux** tables :

\`\`\`sql
SELECT ville FROM Spectateur
INTERSECT
SELECT ville FROM Concert
ORDER BY ville;
\`\`\`

Les villes des spectateurs qui **ne reçoivent pas** de concert :

\`\`\`sql
SELECT Spectateur.ville FROM Spectateur
EXCEPT
SELECT Concert.ville FROM Concert;
\`\`\`

EXCEPT renvoie un ensemble **distinct** de valeurs : ici, seulement **Nantes**, même si deux spectateurs y habitent.

## IN et NOT IN

Ces opérations peuvent aussi s'écrire avec **IN** et **NOT IN**, suivis d'une **sous-requête** (une requête entre parenthèses). Contrairement aux opérateurs ensemblistes, **ils ne renvoient pas des résultats distincts**.

Les villes des spectateurs **qui reçoivent** un concert (valeurs répétées) :

\`\`\`sql
SELECT ville FROM Spectateur
WHERE ville IN (SELECT ville FROM Concert);
\`\`\`

Les villes des spectateurs **qui ne reçoivent pas** de concert (valeurs répétées) :

\`\`\`sql
SELECT ville FROM Spectateur
WHERE ville NOT IN (SELECT ville FROM Concert);
\`\`\`

:::correction
Le support présente la requête avec **IN** comme l'équivalent de **UNION**. Elle garde les villes des spectateurs qui figurent aussi dans Concert : c'est l'équivalent de **INTERSECT** (mais sans supprimer les doublons). **NOT IN** est, lui, bien l'équivalent de **EXCEPT**.
:::

Autre différence : avec IN et NOT IN, on peut **afficher un autre attribut que celui qui est testé**. Les noms des spectateurs dont la ville n'accueille aucun concert (on teste la ville, mais on affiche le nom) :

\`\`\`sql
SELECT nom, ville
FROM Spectateur
WHERE ville NOT IN (SELECT ville FROM Concert)
ORDER BY ville, nom;
\`\`\`

Résultat : Karim et Zoé, à Nantes.`,
          recap: `- Jointure : combinaison **horizontale** ; opérateurs ensemblistes : combinaison **verticale**.
- **UNION** (∪), **INTERSECT** (∩), **EXCEPT** (\\) : même nombre de colonnes, types compatibles, **sans doublons** (ALL pour les garder).
- \`IN (sous-requête)\` ≈ INTERSECT, \`NOT IN (sous-requête)\` ≈ EXCEPT, **avec** doublons.
- Avec IN, on peut afficher d'autres colonnes que celle testée.`,
          definitions: [
            { term: "Opérateur ensembliste", definition: "UNION, INTERSECT ou EXCEPT : il combine les résultats de deux requêtes comme des ensembles." },
            { term: "Sous-requête", definition: "Une requête SELECT placée entre parenthèses à l'intérieur d'une autre requête." },
            { term: "UNION ALL", definition: "L'union qui conserve les doublons." },
            { term: "IN", definition: "L'opérateur qui teste si une valeur appartient au résultat d'une sous-requête ou à une liste." },
          ],
          examples: `**Deux listes d'invités.** La liste de la mariée et celle du marié : l'**union** donne tous les invités, une seule fois chacun ; l'**intersection**, les amis communs ; la **différence**, les invités de la mariée que le marié ne connaît pas.`,
          pitfalls: `- **Combiner des requêtes au nombre de colonnes différent** : \`SELECT nom, ville … UNION SELECT ville …\` est refusé.
- **Placer ORDER BY dans la première requête** d'une union : il se met à la fin, et trie le résultat global.
- **Croire que IN supprime les doublons** : seuls les opérateurs ensemblistes le font.`,
          check: [
            one("c-ens-1", "Quel opérateur conserve seulement les lignes communes à deux requêtes ?", "INTERSECT", ["UNION", "EXCEPT", "JOIN"], "C'est l'intersection ∩."),
            one("c-ens-2", "Que renvoie SELECT ville FROM Spectateur EXCEPT SELECT ville FROM Concert; ?", "Nantes", ["Nantes, Nantes", "Toutes les villes", "Rien"], "EXCEPT renvoie des valeurs distinctes."),
            tf("c-ens-3", "Les deux requêtes d'un UNION doivent avoir le même nombre de colonnes.", true, "Et des types compatibles."),
          ],
          exercises: [
            ex(
              "ex-ens-1",
              "manipulation",
              "moyen",
              "Les pays et les villes",
              "Utiliser UNION et INTERSECT.",
              `1. Affichez, sans doublons, les styles des artistes français **et** des artistes belges, avec UNION.
2. Affichez les styles pratiqués **à la fois** par des artistes français et des artistes belges, avec INTERSECT.`,
              `\`\`\`sql
SELECT style FROM Artiste WHERE pays = 'France'
UNION
SELECT style FROM Artiste WHERE pays = 'Belgique';
\`\`\`

Résultat : electro, pop, rap.

\`\`\`sql
SELECT style FROM Artiste WHERE pays = 'France'
INTERSECT
SELECT style FROM Artiste WHERE pays = 'Belgique';
\`\`\`

Résultat : **pop** (Stromae et Angèle sont belges et pop ; Aya Nakamura et Jain françaises et pop).`,
            ),
          ],
        },
        {
          slug: NULLS,
          title: "NOT EXISTS et le piège des valeurs NULL",
          summary: "Pourquoi NOT IN renvoie un résultat vide quand la sous-requête contient NULL, et comment NOT EXISTS résout le problème.",
          objectives: [
            "Comprendre la logique à trois valeurs (vrai, faux, inconnu)",
            "Expliquer pourquoi NOT IN échoue avec NULL",
            "Écrire une sous-requête corrélée avec NOT EXISTS",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 40-42",
          body: `Un problème survient avec **NOT IN** lorsque la sous-requête renvoie **au moins un NULL** : aucune comparaison n'est vraie, et le résultat est **vide**. En SQL, **NULL signifie « valeur inconnue »**.

Dans la table Spectateur, certains spectateurs ont un parrain, d'autres non (\`id_parrain\` vaut NULL). Listons les spectateurs **qui ne sont le parrain de personne** : ceux dont l'\`id_spectateur\` n'apparaît jamais dans la colonne \`id_parrain\`.

\`\`\`sql
SELECT nom
FROM Spectateur
WHERE id_spectateur NOT IN (SELECT id_parrain FROM Spectateur);
\`\`\`

Cette requête **ne renvoie aucun résultat** ! Exécutez-la pour le constater.

## Pourquoi ?

La sous-requête renvoie à la fois des valeurs connues (5, 10, 4, 2, 6) et des **NULL**. La condition \`id_spectateur NOT IN (5, NULL, 10, NULL, 4, …)\` revient à tester, pour chaque valeur :

\`\`\`text
NOT (id_spectateur = 5 OR id_spectateur = NULL OR id_spectateur = 10 OR …)
\`\`\`

Pour \`id_spectateur = 1\` : \`NOT (1 = 5 OR 1 = NULL OR 1 = 10 OR …)\`. La comparaison \`1 = 5\` vaut FALSE, mais **\`1 = NULL\` vaut UNKNOWN** (inconnu) : on ne sait pas si une valeur inconnue vaut 1. Le test devient \`NOT (FALSE OR UNKNOWN OR FALSE …)\` = \`NOT (UNKNOWN)\` = **UNKNOWN**. Le résultat n'est ni vrai ni faux : **la ligne est éliminée**.

Tant qu'un NULL figure dans la liste, toutes les comparaisons deviennent indéterminées, et **aucune ligne n'est renvoyée**.

## La solution : NOT EXISTS

\`\`\`sql
SELECT s.nom
FROM Spectateur s
WHERE NOT EXISTS (
  SELECT 1
  FROM Spectateur p WHERE p.id_parrain = s.id_spectateur
);
\`\`\`

Le fonctionnement est le suivant :

1. Pour une ligne donnée de \`s\` (par exemple Alice), SQL exécute la sous-requête en remplaçant \`s.id_spectateur\` par sa valeur (1 pour Alice) : \`SELECT 1 FROM Spectateur p WHERE p.id_parrain = 1;\`
2. Cette sous-requête renvoie une ligne s'il existe un \`p.id_parrain\` égal à 1 ; sinon, un résultat **vide**.
3. Si le résultat n'est pas vide, \`NOT EXISTS\` vaut FALSE ; s'il est vide, il vaut TRUE.
4. Chaque fois que \`NOT EXISTS\` est vrai, le nom est sélectionné.

Résultat : **Alice, Chloé, Gaëlle, Hugo, Inès, Zoé et Karim** : les 7 spectateurs qui ne parrainent personne. Emma, Jules, Diego, Bob et Farid sont parrains.

:::astuce
Une autre solution consiste à exclure les NULL de la sous-requête : \`WHERE id_spectateur NOT IN (SELECT id_parrain FROM Spectateur WHERE id_parrain IS NOT NULL)\`. Notez que l'on teste une valeur NULL avec **IS NULL** ou **IS NOT NULL**, jamais avec \`= NULL\`.
:::

\`\`\`sql
SELECT nom FROM Spectateur
WHERE id_spectateur NOT IN (SELECT id_parrain FROM Spectateur WHERE id_parrain IS NOT NULL);
\`\`\``,
          recap: `- **NULL** = valeur inconnue ; \`x = NULL\` vaut **UNKNOWN**, ni vrai ni faux.
- \`NOT IN (sous-requête)\` renvoie **un résultat vide** si la sous-requête contient un NULL.
- **NOT EXISTS** teste, pour chaque ligne, si une sous-requête **corrélée** est vide : il est insensible aux NULL.
- On teste NULL avec **IS NULL** et **IS NOT NULL**.`,
          definitions: [
            { term: "NULL", definition: "La valeur spéciale qui signifie « inconnue » ou « absente »." },
            { term: "UNKNOWN", definition: "La troisième valeur logique du SQL : le résultat d'une comparaison avec NULL." },
            { term: "NOT EXISTS", definition: "Une condition vraie si la sous-requête ne renvoie aucune ligne." },
            { term: "Sous-requête corrélée", definition: "Une sous-requête qui utilise une valeur de la ligne en cours de la requête principale, et s'exécute pour chaque ligne." },
            { term: "IS NULL", definition: "Le test correct de la valeur NULL ; x = NULL ne vaut jamais vrai." },
          ],
          examples: `**Un sondage avec des réponses manquantes.** « Combien de personnes n'ont pas répondu oui ? » Si certaines réponses sont inconnues, on ne peut pas affirmer qu'elles ne sont pas « oui » : la logique SQL refuse de conclure. NOT EXISTS, lui, pose une question précise à laquelle on peut toujours répondre : « existe-t-il une réponse oui de cette personne ? ».`,
          pitfalls: `- **Écrire \`WHERE id_parrain = NULL\`** : ce test n'est jamais vrai ; il faut \`IS NULL\`.
- **Utiliser NOT IN sur une colonne qui peut contenir NULL** : le résultat peut être vide sans erreur, ce qui rend le bug difficile à voir.
- **Oublier la corrélation** dans NOT EXISTS : sans \`p.id_parrain = s.id_spectateur\`, la sous-requête est la même pour toutes les lignes.`,
          check: [
            one("c-null-1", "Que vaut la comparaison 1 = NULL en SQL ?", "UNKNOWN (inconnu)", ["FALSE", "TRUE", "0"], "On ne peut pas savoir si une valeur inconnue vaut 1."),
            one("c-null-2", "Combien de spectateurs ne parrainent personne ?", "7", ["5", "0", "12"], "Les 5 parrains sont Emma, Jules, Diego, Bob et Farid."),
            tf("c-null-3", "WHERE id_parrain IS NULL sélectionne les spectateurs sans parrain.", true, "C'est la bonne façon de tester NULL."),
          ],
          exercises: [
            ex(
              "ex-null-1",
              "manipulation",
              "moyen",
              "Les spectateurs sans parrain",
              "Tester NULL correctement.",
              `Affichez le nom des spectateurs **qui n'ont pas de parrain**. Essayez d'abord \`WHERE id_parrain = NULL\`, puis la bonne écriture.`,
              `\`\`\`sql
SELECT nom FROM Spectateur WHERE id_parrain = NULL;
\`\`\`

Aucun résultat : la comparaison avec NULL vaut UNKNOWN.

\`\`\`sql
SELECT nom FROM Spectateur WHERE id_parrain IS NULL;
\`\`\`

Résultat : Bob, Diego, Farid, Hugo, Jules, Zoé et Karim (7 spectateurs).`,
            ),
            ex(
              "ex-null-2",
              "manipulation",
              "difficile",
              "Les artistes sans identité",
              "Écrire une sous-requête corrélée avec NOT EXISTS.",
              `Avec NOT EXISTS, affichez les artistes qui n'ont **pas** d'identité enregistrée dans la table Identite.`,
              `\`\`\`sql
SELECT a.nom
FROM Artiste a
WHERE NOT EXISTS (
  SELECT 1 FROM Identite i WHERE i.id_artiste = a.id_artiste
);
\`\`\`

Résultat : les 7 artistes de PNL à Muse (identifiants 6 à 12). Seuls les 5 premiers artistes ont une identité enregistrée.`,
            ),
          ],
        },
      ],
    },
    {
      slug: "agreger-et-regrouper",
      title: "Agréger et regrouper",
      description: "Fonctions d'agrégation, GROUP BY et HAVING.",
      lessons: [
        {
          slug: AGREGATS,
          title: "Les fonctions d'agrégation",
          summary: "COUNT, SUM, AVG, MIN et MAX : des statistiques sur toute une table.",
          objectives: [
            "Compter des lignes avec COUNT",
            "Calculer une somme, une moyenne, un minimum et un maximum",
            "Combiner plusieurs agrégats dans une même requête",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 43",
          body: `Le SQL propose des **fonctions d'agrégation**, qui calculent des **statistiques** : un nombre, une moyenne, une somme, un minimum ou un maximum. Elles ne font pas partie de l'algèbre relationnelle : c'est un apport du SQL.

| Fonction | Rôle |
| --- | --- |
| \`COUNT()\` | nombre de lignes, ou de valeurs non nulles |
| \`SUM()\` | somme |
| \`AVG()\` | moyenne |
| \`MIN()\` | minimum |
| \`MAX()\` | maximum |

**COUNT** — le nombre total de concerts :

\`\`\`sql
SELECT COUNT(*) AS nb_concerts FROM Concert;
\`\`\`

\`COUNT(*)\` compte les **lignes** ; \`COUNT(colonne)\` compte les valeurs **non NULL** de cette colonne. Combien de numéros de sécurité sociale sont enregistrés :

\`\`\`sql
SELECT COUNT(numero_secu) FROM Identite;
\`\`\`

Le nombre moyen de participations (concerts joués) par artiste :

\`\`\`sql
SELECT COUNT(*)*1.0 / COUNT(DISTINCT id_artiste) AS moyenne FROM Participation;
\`\`\`

:::correction
Le support calcule \`COUNT(DISTINCT id_concert)*1.0 / COUNT(DISTINCT id_artiste)\` (10 / 12 ≈ 0,83) en l'appelant « nombre moyen de concerts par artiste ». C'est le rapport entre le nombre de concerts et le nombre d'artistes. Le nombre moyen de concerts joués par artiste est 22 participations / 12 artistes ≈ **1,83**. Le \`*1.0\` force une division réelle.
:::

**MIN** et **MAX** — le cachet le plus faible et le plus élevé :

\`\`\`sql
SELECT MIN(cachet) AS cachet_min FROM Participation;
\`\`\`

\`\`\`sql
SELECT MAX(cachet) AS cachet_max FROM Participation;
\`\`\`

**SUM** — le montant total des cachets, tous concerts confondus :

\`\`\`sql
SELECT SUM(cachet) AS total_cachets FROM Participation;
\`\`\`

**AVG** — le cachet moyen, et la moyenne d'âge des spectateurs :

\`\`\`sql
SELECT AVG(cachet) AS cachet_moyen FROM Participation;
\`\`\`

\`\`\`sql
SELECT AVG(age) AS age_moyen FROM Spectateur;
\`\`\`

On peut **calculer avec** les agrégats, par exemple l'écart entre le plus gros et le plus petit cachet :

\`\`\`sql
SELECT MAX(cachet) - MIN(cachet) AS ecart_cachets
FROM Participation;
\`\`\`

## Plusieurs agrégats dans une requête

\`\`\`sql
SELECT
  COUNT(*) AS nb_concerts,
  MIN(date) AS premier_concert,
  MAX(date) AS dernier_concert
FROM Concert;
\`\`\`

\`\`\`sql
SELECT
  COUNT(*) AS nb_identites,
  COUNT(numero_secu) AS nb_numero_secu
FROM Identite;
\`\`\`

Les résultats sur la base : 10 concerts ; cachets de 25 000 € à 120 000 € (écart 95 000 €) ; total 1 304 000 € ; cachet moyen **59 272,73 €** ; âge moyen des spectateurs 20,92 ans ; premier concert le 2025-07-14, dernier le 2025-08-04.

:::correction
Le support annonce une moyenne générale des cachets de 47 500 € dans un exemple de la section IV.8.6. Sur ses propres données, \`AVG(cachet)\` vaut **59 272,73 €** (1 304 000 € / 22), comme l'affiche sa capture de la page 43.
:::`,
          recap: `- \`COUNT(*)\` compte les lignes ; \`COUNT(colonne)\` les valeurs non NULL ; \`COUNT(DISTINCT colonne)\` les valeurs différentes.
- \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\` : somme, moyenne, minimum, maximum.
- On peut combiner et calculer avec plusieurs agrégats dans un même SELECT.
- Sans GROUP BY, un agrégat porte sur **toute la table** et renvoie **une seule ligne**.`,
          definitions: [
            { term: "Fonction d'agrégation", definition: "Une fonction qui résume plusieurs lignes en une valeur : COUNT, SUM, AVG, MIN, MAX." },
            { term: "COUNT(*)", definition: "Le nombre de lignes, y compris celles qui contiennent des NULL." },
            { term: "COUNT(DISTINCT colonne)", definition: "Le nombre de valeurs différentes, non NULL, d'une colonne." },
            { term: "AVG", definition: "La moyenne des valeurs non NULL d'une colonne." },
          ],
          examples: `**Le bulletin d'une classe.** Le nombre d'élèves (\`COUNT\`), la meilleure et la moins bonne note (\`MAX\`, \`MIN\`), la moyenne de la classe (\`AVG\`), le total des points (\`SUM\`) : toutes les statistiques d'un relevé de notes sont des agrégats.`,
          pitfalls: `- **Diviser deux entiers** : \`COUNT(*) / COUNT(DISTINCT id_artiste)\` donne une division entière en SQLite ; multipliez par 1.0.
- **Mélanger agrégat et colonne simple sans GROUP BY** : \`SELECT nom, MAX(cachet)\` n'a pas de sens précis.
- **Oublier que AVG ignore les NULL** : la moyenne porte sur les valeurs connues.`,
          check: [
            one("c-agreg-1", "Que renvoie SELECT COUNT(*) FROM Concert; ?", "10", ["5", "22", "1"], "La table Concert compte 10 lignes."),
            one("c-agreg-2", "Quelle fonction donne le cachet le plus élevé ?", "MAX(cachet)", ["SUM(cachet)", "TOP(cachet)", "AVG(cachet)"], "Il vaut 120 000 €."),
            tf("c-agreg-3", "COUNT(numero_secu) ne compte pas les lignes où numero_secu est NULL.", true, "COUNT(colonne) compte les valeurs non NULL."),
          ],
          exercises: [
            ex(
              "ex-agreg-1",
              "manipulation",
              "facile",
              "Les statistiques des billets",
              "Combiner plusieurs fonctions d'agrégation.",
              `Écrivez une seule requête qui affiche le nombre de billets vendus, le prix le plus bas, le prix le plus élevé, le prix moyen et la recette totale.`,
              `\`\`\`sql
SELECT COUNT(*) AS nb_billets,
       MIN(prix) AS prix_min,
       MAX(prix) AS prix_max,
       AVG(prix) AS prix_moyen,
       SUM(prix) AS recette
FROM Billet;
\`\`\`

Résultat : 16 billets, de 50 € à 75 €, prix moyen 59,875 €, recette 958 €.`,
            ),
          ],
        },
        {
          slug: GROUPBY,
          title: "GROUP BY et HAVING",
          summary: "Calculer par catégorie avec GROUP BY, filtrer avant avec WHERE et après avec HAVING.",
          objectives: [
            "Regrouper des lignes avec GROUP BY",
            "Savoir quelles colonnes peuvent apparaître avec GROUP BY",
            "Filtrer les lignes avec WHERE et les groupes avec HAVING",
          ],
          durationMinutes: 20,
          sourcePages: "SQL 44-48",
          body: `Jusqu'ici, les fonctions d'agrégation s'appliquaient à **toute la table**. Souvent, on veut résumer **par catégorie** : le nombre de concerts **par ville**, le cachet moyen **par artiste**, le nombre de billets **par concert**… C'est le rôle de **GROUP BY** : il crée des **sous-groupes**, puis applique la fonction d'agrégation à **chaque groupe**.

![GROUP BY : un groupe par ville, un résultat par groupe (figure 33)](illus:group-by)

## Le principe

\`\`\`sql-syntaxe
SELECT colonne_groupe, fonction_agrégation(colonne)
FROM table
GROUP BY colonne_groupe;
\`\`\`

Le nombre de concerts par ville : on regroupe les concerts par ville, puis on compte les concerts de chaque groupe.

\`\`\`sql
SELECT ville, COUNT(*) AS nb_concerts
FROM Concert
GROUP BY ville;
\`\`\`

Les deux requêtes suivantes renvoient la même liste de villes :

\`\`\`sql
SELECT ville FROM Concert GROUP BY ville;
\`\`\`

\`\`\`sql
SELECT DISTINCT ville FROM Concert;
\`\`\`

… à cette différence près qu'avec GROUP BY, les lignes de chaque groupe restent « cachées » derrière lui, et l'on peut calculer sur elles (comme le nombre de concerts de chaque ville).

:::attention
Avec GROUP BY, seules **deux sortes de colonnes** peuvent apparaître dans le SELECT : celles qui figurent dans le **GROUP BY**, et celles qui sont **calculées par une fonction d'agrégation**. Sinon, SQL ne saurait pas quelle valeur choisir pour une colonne non groupée. (SQLite tolère cette erreur et affiche une valeur prise dans le groupe, mais la plupart des SGBD la refusent.)
:::

## Quelques exemples

La somme des cachets par ville :

\`\`\`sql
SELECT c.ville, SUM(p.cachet) AS total_cachet
FROM Participation p
JOIN Concert c ON p.id_concert = c.id_concert
GROUP BY c.ville;
\`\`\`

Le cachet moyen par artiste :

\`\`\`sql
SELECT a.nom, AVG(p.cachet) AS cachet_moyen
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
GROUP BY a.nom;
\`\`\`

Le nombre de billets vendus par concert :

\`\`\`sql
SELECT id_concert, COUNT(*) AS nb_billets
FROM Billet
GROUP BY id_concert;
\`\`\`

:::info
Sur la base reconstituée d'après la table Billet du support (figure 51), le concert 3 n'a qu'un billet. La capture du résultat dans le support en indique deux : la table Billet utilisée pour cette capture contenait sans doute une ligne de plus, qui n'apparaît dans aucune figure.
:::

Le nombre d'artistes avec un numéro de sécurité sociale (une jointure, puis un comptage) :

\`\`\`sql
SELECT COUNT(*) AS nb_artistes_avec_secu
FROM Artiste a
JOIN Identite i ON a.id_artiste = i.id_artiste;
\`\`\`

## Filtrer avant le regroupement : WHERE

**WHERE** filtre les **lignes avant** le regroupement et le calcul des agrégats. La somme des cachets, **uniquement à Paris** :

\`\`\`sql
SELECT c.ville, SUM(p.cachet) AS total_cachet
FROM Participation p
JOIN Concert c ON p.id_concert = c.id_concert
WHERE c.ville = 'Paris'
GROUP BY c.ville;
\`\`\`

WHERE sélectionne d'abord les concerts à Paris, puis GROUP BY calcule la somme (ici pour une seule ville) : 265 000 €.

## Filtrer après le regroupement : HAVING

**HAVING** est le pendant de WHERE, mais il s'applique **après l'agrégation**, donc sur les **groupes** et non sur les lignes.

\`\`\`sql-syntaxe
SELECT colonne_groupe, fonction_agrégation(colonne)
FROM table
GROUP BY colonne_groupe
HAVING condition_sur_agrégat;
\`\`\`

Les artistes dont le **cachet moyen** dépasse 40 000 € :

\`\`\`sql
SELECT a.nom, AVG(p.cachet) AS cachet_moyen
FROM Artiste a
JOIN Participation p
ON a.id_artiste = p.id_artiste
GROUP BY a.nom
HAVING AVG(p.cachet) > 40000;
\`\`\`

La moyenne d'âge par ville, uniquement si elle dépasse 20 ans :

\`\`\`sql
SELECT ville, AVG(age) AS age_moyen
FROM Spectateur
GROUP BY ville
HAVING AVG(age) > 20;
\`\`\`

## WHERE ou HAVING ?

![WHERE avant, HAVING après](illus:where-having)

| Aspect | WHERE | HAVING |
| --- | --- | --- |
| Filtrage avant ou après l'agrégation ? | **avant** le regroupement | **après** le regroupement |
| Sur quoi agit-il ? | sur les **lignes** | sur les **groupes** |
| Peut-il contenir une fonction d'agrégation ? | **non** | **oui** |
| Exemple | \`WHERE ville = 'Paris'\` | \`HAVING COUNT(*) > 1\` |`,
          recap: `- **GROUP BY** crée un groupe par valeur, et la fonction d'agrégation résume **chaque groupe**.
- Dans le SELECT : seulement les colonnes du GROUP BY et des agrégats.
- **WHERE** filtre les **lignes avant** le regroupement ; **HAVING** filtre les **groupes après**.
- Une condition sur un agrégat (\`SUM\`, \`AVG\`…) va dans **HAVING**.`,
          definitions: [
            { term: "GROUP BY", definition: "La clause qui regroupe les lignes ayant la même valeur, pour calculer un agrégat par groupe." },
            { term: "HAVING", definition: "La clause qui filtre les groupes après l'agrégation." },
            { term: "Groupe", definition: "L'ensemble des lignes qui partagent la même valeur des colonnes du GROUP BY." },
          ],
          examples: `**Les résultats d'un examen par filière.** On regroupe les étudiants par filière (GROUP BY filiere), on calcule la moyenne de chaque filière (AVG), on ne garde que les filières dont la moyenne dépasse 12 (HAVING). Mais si l'on veut d'abord exclure les absents, c'est un filtre sur les lignes : WHERE present = 1.`,
          pitfalls: `- **Écrire un agrégat dans WHERE** : \`WHERE SUM(cachet) > 80000\` est refusé, car la somme n'existe pas encore.
- **Afficher une colonne non groupée** : \`SELECT nom, ville, COUNT(*) … GROUP BY ville\` n'a pas de sens.
- **Confondre DISTINCT et GROUP BY** : seul GROUP BY permet de calculer par groupe.`,
          check: [
            one("c-group-1", "Que fait GROUP BY ville ?", "Il crée un groupe de lignes pour chaque ville", ["Il trie par ville", "Il supprime la colonne ville", "Il compte les villes"], "Les agrégats sont ensuite calculés par groupe."),
            one("c-group-2", "Quelle clause filtre les groupes après le calcul des agrégats ?", "HAVING", ["WHERE", "ORDER BY", "LIMIT"], "WHERE filtre les lignes avant."),
            one("c-group-3", "Quel est le total des cachets à Paris ?", "265 000 €", ["184 000 €", "335 000 €", "70 000 €"], "30 000 + 45 000 + 70 000 + 42 000 + 26 000 + 52 000."),
          ],
          exercises: [
            ex(
              "ex-group-1",
              "manipulation",
              "moyen",
              "La recette par concert",
              "Combiner jointure et GROUP BY.",
              `Affichez, pour chaque concert, sa ville, sa date, le nombre de billets vendus et la recette totale, triés par recette décroissante.`,
              `\`\`\`sql
SELECT c.ville, c.date, COUNT(*) AS nb_billets, SUM(b.prix) AS recette
FROM Billet b
JOIN Concert c ON b.id_concert = c.id_concert
GROUP BY c.id_concert, c.ville, c.date
ORDER BY recette DESC;
\`\`\`

On regroupe par **concert** (son identifiant), et non par ville : deux concerts ont lieu dans chaque ville.`,
            ),
            ex(
              "ex-group-2",
              "manipulation",
              "difficile",
              "Les villes très fréquentées",
              "Choisir entre WHERE et HAVING.",
              `Affichez les villes où ont été vendus **au moins 3 billets**, avec leur nombre de billets. Faut-il WHERE ou HAVING ?`,
              `Le nombre de billets est un **agrégat** : il faut **HAVING**.

\`\`\`sql
SELECT c.ville, COUNT(*) AS nb_billets
FROM Billet b
JOIN Concert c ON b.id_concert = c.id_concert
GROUP BY c.ville
HAVING COUNT(*) >= 3;
\`\`\`

Résultat : Bordeaux, Lille, Lyon, Marseille et Paris, avec 3 ou 4 billets chacune.`,
            ),
          ],
        },
        {
          slug: ORDRE,
          title: "L'ordre d'exécution et les regroupements avancés",
          summary: "L'ordre réel d'exécution d'une requête, une sous-requête dans HAVING, et GROUP BY sur plusieurs colonnes.",
          objectives: [
            "Connaître l'ordre réel d'exécution des clauses",
            "Construire pas à pas une requête avec WHERE, GROUP BY et HAVING",
            "Comparer des groupes à une valeur calculée par une sous-requête",
            "Regrouper sur plusieurs colonnes",
          ],
          durationMinutes: 22,
          sourcePages: "SQL 48-53",
          body: `Il n'est pas toujours évident de savoir quand utiliser WHERE, GROUP BY et HAVING, et dans quel ordre. La clé est de comprendre **à quel moment du traitement** chaque clause intervient.

Une requête est **toujours écrite** dans cet ordre :

\`\`\`sql-syntaxe
SELECT ...
FROM ...
WHERE ...
GROUP BY ...
HAVING ...
ORDER BY ...
\`\`\`

… mais SQL ne l'**exécute pas** dans cet ordre. Voici l'**ordre logique réel** :

| Étape | Clause | Rôle |
| --- | --- | --- |
| 1 | \`FROM / JOIN\` | former la table de travail, avec toutes les lignes nécessaires |
| 2 | \`WHERE\` | filtrer les lignes individuelles, avant le regroupement |
| 3 | \`GROUP BY\` | regrouper les lignes par valeurs communes |
| 4 | \`HAVING\` | filtrer les groupes créés à l'étape précédente |
| 5 | \`SELECT\` | calculer les résultats finaux (agrégats, colonnes…) |
| 6 | \`ORDER BY\` | trier les résultats |

## Un exemple complet, étape par étape

On veut **le total des cachets par ville, par ordre décroissant**, seulement pour les concerts **à partir du 20 juillet 2025**, et en ne gardant que les villes où la somme **dépasse 80 000 €**.

Il nous faut les cachets (table Participation) et les villes et dates des concerts (table Concert). Parcourez les six étapes : chacune est réellement exécutée sur la base.

![L'ordre réel d'exécution d'une requête](widget:sql-ordre-execution)

1. **FROM / JOIN** : on relie Participation et Concert par la clé \`id_concert\`.
2. **WHERE** : on garde les concerts à partir du 20 juillet. On ne peut **pas** encore filtrer sur les sommes : elles n'existent pas, car SUM n'est calculé qu'après GROUP BY.
3. **GROUP BY** : un groupe par ville. Attention : dans DB Browser, la colonne cachet d'un groupe affiche la valeur de sa première ligne ; les autres cachets sont « cachés » derrière le groupe et serviront à la somme.
4. **HAVING** : on garde les villes dont la somme dépasse 80 000 €. **Bordeaux** disparaît : 47 000 + 32 000 = 79 000 €.
5. **SELECT** : on affiche la ville et la somme, renommée \`total_cachet\`.
6. **ORDER BY** : on trie par total décroissant.

\`\`\`sql
SELECT c.ville, SUM(p.cachet) AS total_cachet
FROM Participation p
JOIN Concert AS c ON p.id_concert = c.id_concert
WHERE c.date >= '2025-07-20'
GROUP BY c.ville
HAVING SUM(p.cachet) > 80000
ORDER BY total_cachet DESC;
\`\`\`

Résultat : **Lyon 180 000 €, Lille 166 000 €, Marseille 97 000 €**.

:::correction
La requête complète du support s'arrête à HAVING, alors que l'énoncé demande un tri décroissant : on ajoute **\`ORDER BY total_cachet DESC\`**. La figure 43 du support est aussi intitulée « HAVING p.cachet > 80000 » : la condition porte bien sur **SUM(p.cachet)**.
:::

En conclusion :

- **WHERE** filtre les données « brutes », **ligne par ligne**, avant le calcul des agrégats ;
- **GROUP BY** regroupe les lignes par catégorie ;
- **HAVING** filtre les résultats agrégés, **groupe par groupe**.

## Une sous-requête dans HAVING

HAVING peut comparer le résultat d'un groupe à une valeur **calculée par une autre requête**. Quels artistes ont un **cachet moyen supérieur à la moyenne générale** ?

\`\`\`sql
SELECT a.nom, AVG(p.cachet) AS cachet_moyen
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
GROUP BY a.nom
HAVING AVG(p.cachet) >
  (SELECT AVG(cachet) FROM Participation);
\`\`\`

La sous-requête renvoie **une seule valeur**, la moyenne générale (59 272,73 €). HAVING compare chaque moyenne d'artiste à cette valeur : seuls les artistes au-dessus sont gardés (Coldplay, Daft Punk, David Guetta, Kendrick Lamar et Muse). Les analyses deviennent ainsi bien plus dynamiques.

## GROUP BY sur plusieurs colonnes

Avec plusieurs colonnes, SQL crée **un groupe pour chaque combinaison unique** de valeurs : d'abord par la première colonne, puis, à l'intérieur, par la seconde, etc.

Combien de concerts chaque artiste a-t-il donnés **dans chaque ville** ?

\`\`\`sql
SELECT a.nom AS artiste, c.ville, COUNT(*)
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON p.id_concert = c.id_concert
GROUP BY a.nom, c.ville
ORDER BY a.nom, c.ville;
\`\`\`

Le cachet moyen par artiste et par ville :

\`\`\`sql
SELECT a.nom, c.ville, AVG(p.cachet)
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON p.id_concert = c.id_concert
GROUP BY a.nom, c.ville
ORDER BY a.nom;
\`\`\`

Les artistes qui ont joué **au moins deux fois dans la même ville** :

\`\`\`sql
SELECT a.nom, c.ville, COUNT(*) AS nb_concerts
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON p.id_concert = c.id_concert
GROUP BY a.nom, c.ville
HAVING COUNT(*) >= 2
ORDER BY nb_concerts DESC;
\`\`\`

Résultat : **Coldplay** et **Muse** à Lille, et **Jul** à Marseille, deux fois chacun.`,
          recap: `- Ordre d'**écriture** : SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY.
- Ordre d'**exécution** : **FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY**.
- Un agrégat n'existe qu'**après** GROUP BY : on le filtre dans HAVING.
- HAVING peut comparer un groupe à une **sous-requête** ; GROUP BY peut porter sur **plusieurs colonnes**.`,
          definitions: [
            { term: "Ordre logique d'exécution", definition: "L'ordre dans lequel le SGBD traite les clauses : FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY." },
            { term: "Table de travail", definition: "La table formée par FROM et les jointures, sur laquelle s'appliquent les clauses suivantes." },
            { term: "Regroupement multiple", definition: "Un GROUP BY sur plusieurs colonnes : un groupe par combinaison de valeurs." },
          ],
          examples: `**Préparer les colis d'une association.** On rassemble tous les dons (FROM), on écarte ceux qui sont périmés (WHERE), on les range par famille bénéficiaire (GROUP BY), on ne garde que les colis assez fournis (HAVING), on écrit l'étiquette (SELECT), puis on les aligne par ordre de distribution (ORDER BY).`,
          pitfalls: `- **Filtrer une somme avec WHERE** : la somme n'existe pas encore à l'étape WHERE.
- **Utiliser un alias de SELECT dans WHERE** : \`WHERE total_cachet > 80000\` est refusé par la plupart des SGBD, car SELECT est exécuté après WHERE.
- **Oublier une colonne dans GROUP BY** quand on l'affiche : chaque colonne non agrégée du SELECT doit y figurer.`,
          check: [
            one("c-ordre-1", "Quelle clause est exécutée juste après WHERE ?", "GROUP BY", ["SELECT", "HAVING", "ORDER BY"], "FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY."),
            one("c-ordre-2", "Pourquoi Bordeaux disparaît-il à l'étape HAVING ?", "Sa somme vaut 79 000 €, sous le seuil de 80 000 €", ["Il n'a pas de concert après le 20 juillet", "Il est éliminé par WHERE", "Il apparaît deux fois"], "47 000 + 32 000 = 79 000."),
            tf("c-ordre-3", "ORDER BY peut utiliser un alias défini dans le SELECT.", true, "ORDER BY est exécuté après SELECT."),
          ],
          exercises: [
            ex(
              "ex-ordre-1",
              "manipulation",
              "difficile",
              "Construire une requête complète",
              "Utiliser toutes les clauses dans le bon ordre.",
              `Affichez le **nombre de billets** et la **recette** par ville, **seulement pour les billets à plus de 55 €**, en ne gardant que les villes dont la recette dépasse 100 €, triées par recette décroissante.`,
              `\`\`\`sql
SELECT c.ville, COUNT(*) AS nb_billets, SUM(b.prix) AS recette
FROM Billet b
JOIN Concert c ON b.id_concert = c.id_concert
WHERE b.prix > 55
GROUP BY c.ville
HAVING SUM(b.prix) > 100
ORDER BY recette DESC;
\`\`\`

- \`WHERE b.prix > 55\` filtre les **billets** (des lignes) ;
- \`HAVING SUM(b.prix) > 100\` filtre les **villes** (des groupes) ;
- \`ORDER BY recette DESC\` utilise l'alias, car le tri a lieu en dernier.`,
            ),
            ex(
              "ex-ordre-2",
              "manipulation",
              "difficile",
              "Les spectateurs plus âgés que la moyenne",
              "Utiliser une sous-requête qui renvoie une seule valeur.",
              `Affichez le nom et l'âge des spectateurs plus âgés que la moyenne d'âge de tous les spectateurs.`,
              `\`\`\`sql
SELECT nom, age
FROM Spectateur
WHERE age > (SELECT AVG(age) FROM Spectateur);
\`\`\`

La moyenne vaut 20,92 ans : Bob (21), Diego (23), Farid (22), Hugo (24), Zoé (25) et Karim (22). Ici, la condition porte sur des **lignes** (l'âge de chaque spectateur) : c'est WHERE, et non HAVING.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("ensembles-agregats-groupements", "SQL : ensembles, agrégats et regroupements", [
    at(ENSEMBLES, "facile")(one("m14-q1", "Quel opérateur réunit deux résultats en supprimant les doublons ?", "UNION", ["UNION ALL", "INTERSECT", "JOIN"], "UNION ALL garde les doublons.")),
    at(NULLS, "moyen")(one("m14-q2", "Pourquoi WHERE id_spectateur NOT IN (SELECT id_parrain FROM Spectateur) ne renvoie-t-il rien ?", "La sous-requête contient des NULL", ["Aucun spectateur n'est parrain", "NOT IN est interdit", "Il manque un alias"], "Toute comparaison avec NULL vaut UNKNOWN.")),
    at(AGREGATS, "facile")(one("m14-q3", "Quelle fonction calcule une moyenne ?", "AVG", ["SUM", "MEAN", "COUNT"], "Average.")),
    at(AGREGATS, "moyen")(one("m14-q4", "Que vaut SELECT SUM(cachet) FROM Participation; ?", "1 304 000", ["59 272", "120 000", "22"], "La somme des 22 cachets.")),
    at(GROUPBY, "moyen")(one("m14-q5", "Où écrire la condition « plus d'un concert par ville » ?", "HAVING COUNT(*) > 1", ["WHERE COUNT(*) > 1", "GROUP BY COUNT(*) > 1", "ORDER BY COUNT(*) > 1"], "Un agrégat se filtre après le regroupement.")),
    at(ORDRE, "moyen")(one("m14-q6", "Quelle clause est exécutée en dernier ?", "ORDER BY", ["SELECT", "HAVING", "WHERE"], "On trie le résultat final.")),
    at(ORDRE, "difficile")(many("m14-q7", "Quelles villes reste-t-il dans l'exemple complet (après le 20 juillet, total > 80 000 €) ?", ["Lyon", "Lille", "Marseille"], ["Bordeaux", "Paris"], "Paris n'a pas de concert après le 20 juillet, Bordeaux totalise 79 000 €.")),
  ]),
  exam: moduleExam("ensembles-agregats-groupements", "SQL : ensembles, agrégats et regroupements", 14, [
    at(ENSEMBLES, "moyen")(one("m14-e1", "Comment une jointure et un opérateur ensembliste combinent-ils les données ?", "La jointure horizontalement (des colonnes), l'opérateur ensembliste verticalement (des lignes)", ["Tous deux horizontalement", "Tous deux verticalement", "La jointure verticalement, l'opérateur horizontalement"], "Les opérateurs ensemblistes empilent ou comparent des lignes.")),
    at(ENSEMBLES, "moyen")(one("m14-e2", "Combien de villes renvoie SELECT ville FROM Spectateur UNION SELECT ville FROM Concert; ?", "6", ["5", "12", "22"], "Les 5 villes de concert et Nantes.")),
    at(ENSEMBLES, "difficile")(one("m14-e3", "À quel opérateur ensembliste correspond WHERE ville IN (SELECT ville FROM Concert) ?", "INTERSECT (sans supprimer les doublons)", ["UNION", "EXCEPT", "CROSS JOIN"], "On garde les villes présentes des deux côtés.")),
    at(NULLS, "moyen")(one("m14-e4", "Quelle condition teste correctement l'absence de parrain ?", "id_parrain IS NULL", ["id_parrain = NULL", "id_parrain = 0", "id_parrain <> NULL"], "Une comparaison avec = NULL n'est jamais vraie.")),
    at(NULLS, "difficile")(one("m14-e5", "Quand NOT EXISTS (sous-requête) est-il vrai ?", "Quand la sous-requête ne renvoie aucune ligne", ["Quand la sous-requête renvoie NULL", "Quand la sous-requête renvoie au moins une ligne", "Toujours"], "Il teste l'existence de lignes.")),
    at(AGREGATS, "moyen")(one("m14-e6", "Quelle est la différence entre COUNT(*) et COUNT(colonne) ?", "COUNT(colonne) ignore les valeurs NULL", ["COUNT(*) ignore les NULL", "Il n'y en a aucune", "COUNT(colonne) compte les doublons une seule fois"], "COUNT(*) compte toutes les lignes.")),
    at(AGREGATS, "moyen")(one("m14-e7", "Quel est le cachet moyen de la base festival ?", "59 272,73 €", ["47 500 €", "65 200 €", "120 000 €"], "1 304 000 € / 22 participations.")),
    at(GROUPBY, "moyen")(one("m14-e8", "Avec GROUP BY ville, quelles colonnes peut-on afficher ?", "ville et des fonctions d'agrégation", ["N'importe quelle colonne", "Seulement ville", "Seulement des agrégats"], "Sinon SQL ne sait pas quelle valeur choisir.")),
    at(GROUPBY, "difficile")(one("m14-e9", "Pourquoi WHERE SUM(cachet) > 80000 est-il refusé ?", "Parce que WHERE s'exécute avant le calcul des agrégats", ["Parce que SUM n'existe pas en SQL", "Parce qu'il faut des guillemets", "Parce que 80000 est trop grand"], "Il faut HAVING.")),
    at(ORDRE, "moyen")(one("m14-e10", "Quel est l'ordre réel d'exécution ?", "FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY", ["SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY", "FROM, SELECT, WHERE, GROUP BY, ORDER BY, HAVING", "WHERE, FROM, SELECT, GROUP BY, HAVING, ORDER BY"], "C'est différent de l'ordre d'écriture.")),
    at(ORDRE, "difficile")(one("m14-e11", "Que crée GROUP BY a.nom, c.ville ?", "Un groupe pour chaque combinaison (artiste, ville)", ["Un groupe par artiste seulement", "Un groupe par ville seulement", "Deux regroupements séparés"], "Le regroupement est hiérarchique.")),
  ]),
};
