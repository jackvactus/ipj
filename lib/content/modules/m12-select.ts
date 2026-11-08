import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const FESTIVAL = "la-base-festival";
const WHERE = "select-from-where";
const TRI = "trier-limiter-dedoublonner";
const SYNTHESE = "select-et-algebre-relationnelle";

export const m12: SeedModule = {
  slug: "interroger-une-base-select",
  title: "SQL : interroger une base avec SELECT",
  description:
    "Lire les données de la base festival : SELECT, FROM et WHERE, les opérateurs de comparaison, LIKE, IN et BETWEEN, le tri ORDER BY, LIMIT et OFFSET, DISTINCT et AS. Chaque requête s'exécute dans le navigateur.",
  objectives: [
    "Ouvrir et explorer une base avec DB Browser for SQLite",
    "Écrire une requête SELECT … FROM … WHERE",
    "Utiliser les opérateurs de comparaison, logiques, LIKE, IN et BETWEEN",
    "Trier, limiter, dédoublonner et renommer les résultats",
    "Relier SELECT et WHERE à la projection et à la sélection",
  ],
  illustration: "select-anatomie",
  coverImage: "tiroirs-archives",
  chapters: [
    {
      slug: "premieres-requetes",
      title: "Les premières requêtes",
      description: "La base du festival et la commande SELECT.",
      lessons: [
        {
          slug: FESTIVAL,
          title: "Le langage SQL et la base festival",
          summary: "Les usages du SQL, la base festival.db, ses six tables, et DB Browser for SQLite.",
          objectives: [
            "Citer les trois grands usages du SQL",
            "Décrire les six tables de la base festival",
            "Ouvrir et parcourir une base dans DB Browser for SQLite",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 20-22",
          body: `Le langage **SQL** (*Structured Query Language*) est un **langage de requêtes structuré**. Il permet de lire, d'interroger et parfois de modifier les données d'une base relationnelle. On distingue trois grands usages :

- la **création des tables** (hors programme ici) ;
- la **manipulation des données** (\`SELECT\`, \`INSERT\`, etc.) ;
- la **gestion des droits et des transactions** (hors programme).

Ce cours se concentre sur la manipulation des données, et en particulier sur leur **lecture**, avec la commande **SELECT**.

## La base du festival

Les bases de données existent sous différents formats (csv, sql, xml, xls, db…). On en trouve beaucoup en accès libre, comme celles du portail data.gouv.fr. Le langage SQL s'utilise indépendamment de tout langage de programmation, par exemple dans le logiciel gratuit **DB Browser for SQLite** (sqlitebrowser.org).

Le fichier utilisé est **festival.db**. Il modélise l'organisation d'un festival de musique : des **artistes** de styles différents, des **concerts** dans plusieurs villes, et des **spectateurs** qui achètent des **billets** et ont éventuellement un **parrain**. La base contient **6 tables** liées entre elles :

| Table | Contenu |
| --- | --- |
| **Artiste** | les artistes qui participent au festival |
| **Identite** | l'identifiant d'identité unique d'un artiste, et son numéro de sécurité sociale |
| **Concert** | les informations sur chaque concert : date, lieu, ville |
| **Participation** | quels artistes jouent dans quels concerts, et leur cachet ; si un artiste ou un concert est supprimé, ses participations le sont aussi |
| **Spectateur** | les spectateurs et leur parrain éventuel |
| **Billet** | les billets vendus : un spectateur, un concert, un prix ; si un concert est supprimé, ses billets disparaissent |

![Le schéma relationnel de festival.db (figure 16)](illus:schema-festival)

:::info
Pour information, **ON DELETE CASCADE** et **ON DELETE SET NULL** sont des contraintes référentielles : elles précisent quoi faire si la ligne « parente » référencée par la clé étrangère est supprimée.

- Dans Participation, si l'on supprime un artiste (ou un concert), **toutes ses participations sont supprimées automatiquement** (CASCADE).
- Dans Spectateur, si un parrain est supprimé, l'\`id_parrain\` de ses filleuls devient **NULL** (SET NULL) : les filleuls restent, mais n'ont plus de parrain.
:::

## Ouvrir la base dans DB Browser for SQLite

Dans le menu **Fichier**, choisissez « Ouvrir une base de données… », puis le fichier festival.db.

![Ouvrir une base avec DB Browser for SQLite (figure 17)](figure:db-browser-ouvrir)

Le logiciel affiche la **structure** de la base :

![La structure de festival.db (figure 18)](figure:db-browser-structure)

En plaçant le curseur sur une table, on voit ses attributs et leurs types, la clé primaire (**PRIMARY KEY**), les clés étrangères (**FOREIGN KEY**) et les contraintes référentielles :

![La définition de la table Billet (figure 19)](figure:db-browser-billet)

L'onglet « **Parcourir les données** » affiche le contenu d'une table :

![Le contenu de la table Artiste (figure 20)](figure:db-browser-donnees)

## Sans rien installer

Ce site contient une copie fidèle de **festival.db**, qui s'exécute directement dans votre navigateur avec le même moteur, **SQLite**. Cliquez sur le nom d'une table pour afficher son contenu, ou écrivez vos propres requêtes :

![Le bac à sable SQL sur la base festival](widget:sql)`,
          recap: `- SQL sert à **créer** les tables, **manipuler** les données et **gérer** les droits ; ce cours traite de la **lecture** avec SELECT.
- **festival.db** : Artiste, Identite, Concert, Participation, Spectateur, Billet.
- ON DELETE CASCADE supprime les lignes liées ; ON DELETE SET NULL met la clé étrangère à NULL.
- DB Browser for SQLite permet d'ouvrir, d'explorer et d'interroger la base.`,
          definitions: [
            { term: "DB Browser for SQLite", definition: "Un logiciel gratuit pour ouvrir, explorer et interroger une base SQLite." },
            { term: "SQLite", definition: "Un SGBD léger, dont la base tient dans un seul fichier (.db)." },
            { term: "ON DELETE CASCADE", definition: "Une contrainte référentielle : supprimer la ligne parente supprime aussi les lignes qui la référencent." },
            { term: "ON DELETE SET NULL", definition: "Une contrainte référentielle : supprimer la ligne parente met à NULL la clé étrangère des lignes liées." },
          ],
          examples: `**Annuler un concert.** Si le concert de Lille du 18 juillet est supprimé de la table Concert, grâce à ON DELETE CASCADE, ses participations et ses billets disparaissent automatiquement. Sans cette contrainte, il resterait des billets pour un concert qui n'existe plus.`,
          pitfalls: `- **Écrire « Identité » avec un accent** dans une requête : la table s'appelle \`Identite\`.
- **Croire qu'une requête SELECT modifie la base** : elle ne fait que lire.
- **Confondre la base et le logiciel** : festival.db est la base ; DB Browser est l'outil qui l'ouvre.`,
          check: [
            one("c-festival-1", "Combien de tables compte la base festival ?", "6", ["4", "5", "8"], "Artiste, Identite, Concert, Participation, Spectateur, Billet."),
            one("c-festival-2", "Quelle table indique le cachet d'un artiste pour un concert ?", "Participation", ["Billet", "Artiste", "Concert"], "Participation(id_artiste, id_concert, cachet)."),
            tf("c-festival-3", "Si un parrain est supprimé, ses filleuls sont aussi supprimés.", false, "ON DELETE SET NULL : leur id_parrain devient NULL."),
          ],
          exercises: [
            ex(
              "ex-festival-1",
              "manipulation",
              "facile",
              "Explorer les tables",
              "Afficher le contenu des tables et compter leurs lignes.",
              `Dans le bac à sable, affichez le contenu de chaque table avec \`SELECT * FROM … ;\`. Combien d'artistes, de concerts, de spectateurs et de billets la base contient-elle ?`,
              `\`\`\`sql
SELECT * FROM Artiste;
\`\`\`

- **Artiste** : 12 lignes.
- **Concert** : 10 lignes.
- **Spectateur** : 12 lignes.
- **Billet** : 16 lignes.
- **Participation** : 22 lignes ; **Identite** : 5 lignes.

Le nombre de lignes s'affiche sous chaque résultat.`,
            ),
          ],
        },
        {
          slug: WHERE,
          title: "SELECT, FROM et WHERE",
          summary: "La structure d'une requête, choisir des colonnes, filtrer des lignes : comparaisons, AND, OR, NOT, LIKE et IN.",
          objectives: [
            "Connaître la structure générale d'une requête SELECT",
            "Afficher toutes les colonnes ou certaines colonnes",
            "Filtrer les lignes avec WHERE",
            "Utiliser les opérateurs de comparaison, logiques, LIKE et IN",
          ],
          durationMinutes: 18,
          sourcePages: "SQL 23",
          body: `La commande **SELECT** interroge une base et en affiche les informations. C'est l'instruction la plus utilisée en SQL : elle permet de **lire**, **filtrer** et **trier** les données d'une ou plusieurs tables.

## La structure générale

Les éléments entre crochets \`[ ]\` sont facultatifs, mais **l'ordre doit toujours être respecté** :

\`\`\`sql-syntaxe
SELECT [colonnes]
FROM [table]
[WHERE condition]
[ORDER BY colonne]
[LIMIT n];
\`\`\`

![L'anatomie d'une requête SELECT](illus:select-anatomie)

## Lire une table entière

\`\`\`sql
SELECT * FROM Artiste;
\`\`\`

L'étoile \`*\` signifie « **toutes les colonnes** ».

## Choisir des colonnes

Afficher seulement le nom et le style des artistes :

\`\`\`sql
SELECT nom, style FROM Artiste;
\`\`\`

## Filtrer les lignes : WHERE

La clause **WHERE** filtre les lignes selon un critère. Afficher les artistes **français** :

\`\`\`sql
SELECT nom, style FROM Artiste WHERE pays = 'France';
\`\`\`

## Les opérateurs de WHERE

| Type | Opérateurs | Exemple |
| --- | --- | --- |
| Comparaison | \`=\`, \`<>\`, \`<\`, \`<=\`, \`>\`, \`>=\`, \`BETWEEN\` | \`SELECT nom FROM Spectateur WHERE age > 20;\` |
| Logiques | \`AND\`, \`OR\`, \`NOT\` | \`SELECT * FROM Artiste WHERE pays = 'France' AND style = 'rap';\` |
| Texte | \`LIKE\`, \`NOT LIKE\` | \`SELECT * FROM Artiste WHERE nom LIKE 'J%';\` |
| Liste | \`IN\`, \`NOT IN\` | \`SELECT * FROM Artiste WHERE style IN ('pop', 'rap');\` |

Exécutez-les :

\`\`\`sql
SELECT nom FROM Spectateur WHERE age > 20;
\`\`\`

\`\`\`sql
SELECT * FROM Artiste WHERE pays = 'France' AND style = 'rap';
\`\`\`

\`\`\`sql
SELECT * FROM Artiste WHERE nom LIKE 'J%';
\`\`\`

\`\`\`sql
SELECT * FROM Artiste WHERE style IN ('pop', 'rap');
\`\`\`

Quelques symboles pour des recherches particulières :

- \`*\` désigne tous les attributs ;
- \`%\` désigne une **chaîne de caractères quelconque** : \`'J%'\` désigne un mot qui commence par J (ou j, car **LIKE ne distingue pas les majuscules des minuscules** pour les lettres non accentuées) ;
- \`_\` désigne **un caractère quelconque** ;
- \`'…'\` délimite une valeur de type texte.

\`\`\`sql
SELECT nom FROM Artiste WHERE nom LIKE '_u%';
\`\`\`

Cette dernière requête cherche les noms dont la **deuxième lettre** est un u : Jul et Muse.

:::astuce
**<>** signifie « différent de ». Pour les spectateurs qui n'habitent pas Paris : \`WHERE ville <> 'Paris'\`. **NOT** inverse une condition : \`WHERE NOT (pays = 'France')\`.
:::`,
          recap: `- Structure : \`SELECT colonnes FROM table [WHERE …] [ORDER BY …] [LIMIT n];\`, dans cet ordre.
- \`*\` : toutes les colonnes.
- \`WHERE\` filtre les lignes : \`= <> < <= > >=\`, \`AND OR NOT\`, \`LIKE\` (\`%\` et \`_\`), \`IN (…)\`.
- Les textes s'écrivent entre **quotes simples**.`,
          definitions: [
            { term: "SELECT", definition: "La commande SQL qui lit des données ; elle est suivie des colonnes à afficher." },
            { term: "FROM", definition: "La clause qui indique la table interrogée." },
            { term: "WHERE", definition: "La clause qui filtre les lignes selon une condition." },
            { term: "LIKE", definition: "L'opérateur de recherche dans le texte, avec % (une suite quelconque de caractères) et _ (un caractère)." },
            { term: "IN", definition: "L'opérateur qui teste l'appartenance à une liste de valeurs." },
          ],
          examples: `**Le moteur de recherche d'une médiathèque.** « Les livres de science-fiction (WHERE genre = 'SF') parus après 2010 (AND annee > 2010) dont le titre commence par « Les » (AND titre LIKE 'Les%') ». Chaque filtre du formulaire devient une condition de WHERE.`,
          pitfalls: `- **Oublier les quotes** autour d'un texte : \`WHERE pays = France\` cherche une colonne nommée France.
- **Utiliser des guillemets typographiques** (« » ou ’) copiés d'un traitement de texte : SQL attend l'apostrophe droite '.
- **Écrire WHERE avant FROM** : l'ordre des clauses est imposé.`,
          check: [
            one("c-where-1", "Que signifie l'étoile dans SELECT * FROM Artiste ?", "Toutes les colonnes", ["Toutes les tables", "La multiplication", "Aucune colonne"], "On affiche toutes les colonnes de la table."),
            one("c-where-2", "Quels artistes renvoie WHERE nom LIKE 'J%' ?", "Ceux dont le nom commence par J", ["Ceux dont le nom contient un J", "Ceux dont le nom finit par J", "Ceux qui s'appellent exactement J%"], "Ici Jul et Jain."),
            one("c-where-3", "Quel opérateur signifie « différent de » en SQL ?", "<>", ["=/=", "!==", "><"], "Certains SGBD acceptent aussi !=.")
          ],
          exercises: [
            ex(
              "ex-where-1",
              "manipulation",
              "facile",
              "Filtrer les spectateurs",
              "Écrire des conditions simples et composées.",
              `Écrivez et exécutez les requêtes qui affichent :
1. le nom et l'âge des spectateurs de Lyon ;
2. le nom des spectateurs de moins de 20 ans ;
3. le nom et la ville des spectateurs de Paris ou de Lille.`,
              `\`\`\`sql
SELECT nom, age FROM Spectateur WHERE ville = 'Lyon';
\`\`\`

Bob (21 ans) et Gaëlle (19 ans).

\`\`\`sql
SELECT nom FROM Spectateur WHERE age < 20;
\`\`\`

Alice, Chloé, Gaëlle et Jules.

\`\`\`sql
SELECT nom, ville FROM Spectateur WHERE ville = 'Paris' OR ville = 'Lille';
\`\`\`

Alice, Emma (Paris), Farid et Inès (Lille). On pouvait aussi écrire \`WHERE ville IN ('Paris', 'Lille')\`.`,
            ),
            ex(
              "ex-where-2",
              "manipulation",
              "moyen",
              "Rechercher dans le texte",
              "Utiliser LIKE avec % et _.",
              `Écrivez les requêtes qui affichent :
1. les artistes dont le nom contient la lettre « a » (n'importe où) ;
2. les lieux de concert qui se terminent par « Port ».`,
              `\`\`\`sql
SELECT nom FROM Artiste WHERE nom LIKE '%a%';
\`\`\`

Aya Nakamura, Stromae, Daft Punk, Orelsan, Jain, David Guetta, Kendrick Lamar, Coldplay et Angèle (LIKE ignore la casse : le A d'Angèle compte).

\`\`\`sql
SELECT DISTINCT lieu FROM Concert WHERE lieu LIKE '%Port';
\`\`\`

VieuxPort. (DISTINCT, vu à la leçon suivante, évite de l'afficher deux fois.)`,
            ),
          ],
        },
        {
          slug: TRI,
          title: "Trier, limiter, dédoublonner et renommer",
          summary: "BETWEEN, ORDER BY (ASC, DESC), LIMIT et OFFSET, DISTINCT et AS.",
          objectives: [
            "Tester un intervalle avec BETWEEN",
            "Trier les résultats avec ORDER BY",
            "Limiter le nombre de lignes avec LIMIT et OFFSET",
            "Éliminer les doublons avec DISTINCT et renommer avec AS",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 24-25",
          body: `## L'opérateur BETWEEN

**BETWEEN** teste qu'une valeur se situe dans un **intervalle**, **bornes comprises**. C'est une écriture plus simple et plus lisible de deux comparaisons.

Les spectateurs âgés de 18 à 22 ans :

\`\`\`sql
SELECT nom, age FROM Spectateur WHERE age BETWEEN 18 AND 22;
\`\`\`

Les concerts du 15 juillet au 1er août 2025 :

\`\`\`sql
SELECT date, ville, lieu FROM Concert
WHERE date BETWEEN '2025-07-15' AND '2025-08-01';
\`\`\`

## Trier les résultats : ORDER BY

**ORDER BY** affiche les résultats dans un certain ordre. Les artistes par ordre alphabétique :

\`\`\`sql
SELECT nom, style FROM Artiste ORDER BY nom;
\`\`\`

Les concerts du plus récent au plus ancien :

\`\`\`sql
SELECT date, ville FROM Concert ORDER BY date DESC;
\`\`\`

- **DESC** : ordre **décroissant** (le plus récent en premier) ;
- **ASC** : ordre **croissant**, c'est l'ordre **par défaut**.

## Limiter le nombre de résultats : LIMIT et OFFSET

**LIMIT** n'affiche qu'un certain nombre de lignes. Les 5 premiers artistes :

\`\`\`sql
SELECT nom, pays FROM Artiste LIMIT 5;
\`\`\`

**OFFSET** ignore les premières lignes. Pour sauter les deux premières lignes, puis afficher les trois suivantes :

\`\`\`sql
SELECT nom FROM Artiste LIMIT 3 OFFSET 2;
\`\`\`

## Éliminer les doublons : DISTINCT

**DISTINCT** ne garde que les **valeurs uniques**. La liste des styles de musique, sans doublons :

\`\`\`sql
SELECT DISTINCT style FROM Artiste;
\`\`\`

## Renommer une colonne : AS

**AS** donne un **nom temporaire** à une colonne du résultat. La table n'est pas modifiée : seul l'**en-tête affiché** change.

\`\`\`sql
SELECT nom AS artiste, pays AS origine FROM Artiste;
\`\`\`

**AS** sert aussi à donner un nom court à une **table**, pour simplifier la suite de la requête :

\`\`\`sql
SELECT nom, style FROM Artiste AS A WHERE A.style = 'pop';
\`\`\`

## Un exemple complet

Tous les styles musicaux pratiqués par des artistes français, sans doublons, triés par ordre alphabétique :

\`\`\`sql
SELECT DISTINCT style AS genre FROM Artiste
WHERE pays = 'France'
ORDER BY genre;
\`\`\`

Résultat : electro, pop, rap.

:::attention
Sans ORDER BY, l'ordre des lignes n'est **pas garanti** : il dépend du SGBD. Pour \`LIMIT 5\` (« les 5 premiers »), ajoutez toujours un \`ORDER BY\` si l'ordre compte, par exemple \`ORDER BY nom LIMIT 5\`.
:::`,
          recap: `- \`BETWEEN a AND b\` : un intervalle, **bornes comprises**.
- \`ORDER BY colonne [ASC | DESC]\` : ASC par défaut.
- \`LIMIT n OFFSET k\` : n lignes, après en avoir sauté k.
- \`DISTINCT\` : sans doublons ; \`AS\` : renommer une colonne ou une table.`,
          definitions: [
            { term: "BETWEEN", definition: "Teste qu'une valeur est comprise dans un intervalle, bornes incluses." },
            { term: "ORDER BY", definition: "Trie les lignes du résultat, en ordre croissant (ASC, par défaut) ou décroissant (DESC)." },
            { term: "LIMIT et OFFSET", definition: "Limitent le nombre de lignes affichées, après en avoir éventuellement sauté quelques-unes." },
            { term: "DISTINCT", definition: "Élimine les lignes en double du résultat." },
            { term: "AS (alias)", definition: "Donne un nom temporaire à une colonne ou à une table dans une requête." },
          ],
          examples: `**Le classement d'une compétition.** « Les 3 meilleurs temps » : on trie par temps croissant (\`ORDER BY temps\`) et on garde 3 lignes (\`LIMIT 3\`). « Les 3 suivants » pour le tableau d'honneur : \`LIMIT 3 OFFSET 3\`. « La liste des pays représentés » : \`SELECT DISTINCT pays\`.`,
          pitfalls: `- **Oublier que BETWEEN inclut les bornes** : \`age BETWEEN 18 AND 22\` contient 18 et 22.
- **Placer ORDER BY avant WHERE** : l'ordre des clauses est imposé.
- **Croire que AS renomme la colonne dans la base** : il ne change que l'affichage.`,
          check: [
            one("c-tri-1", "Les bornes sont-elles incluses dans age BETWEEN 18 AND 22 ?", "Oui, les deux", ["Non, aucune", "Seulement 18", "Seulement 22"], "BETWEEN est un intervalle fermé."),
            one("c-tri-2", "Quel est l'ordre de tri par défaut de ORDER BY ?", "Croissant (ASC)", ["Décroissant (DESC)", "Aléatoire", "L'ordre d'insertion"], "Ajoutez DESC pour l'ordre décroissant."),
            one("c-tri-3", "Que fait LIMIT 3 OFFSET 2 ?", "Il saute 2 lignes, puis en affiche 3", ["Il affiche 2 lignes, puis en saute 3", "Il affiche les lignes 3 à 5 en ordre inverse", "Il affiche 5 lignes"], "OFFSET indique combien de lignes ignorer."),
          ],
          exercises: [
            ex(
              "ex-tri-1",
              "manipulation",
              "moyen",
              "Les plus gros cachets",
              "Combiner ORDER BY, DESC et LIMIT.",
              `Écrivez la requête qui affiche les **trois plus gros cachets** de la table Participation, avec l'identifiant de l'artiste et du concert.`,
              `\`\`\`sql
SELECT id_artiste, id_concert, cachet
FROM Participation
ORDER BY cachet DESC
LIMIT 3;
\`\`\`

Résultat : 120 000 € (artiste 10, concert 7), 90 000 € (artiste 3, concert 4), 88 000 € (artiste 12, concert 10).`,
            ),
            ex(
              "ex-tri-2",
              "manipulation",
              "moyen",
              "Les villes des concerts",
              "Utiliser DISTINCT, AS et ORDER BY ensemble.",
              `Affichez la liste des villes où ont lieu des concerts, sans doublons, triée par ordre alphabétique, dans une colonne intitulée « ville_du_concert ».`,
              `\`\`\`sql
SELECT DISTINCT ville AS ville_du_concert
FROM Concert
ORDER BY ville_du_concert;
\`\`\`

Résultat : Bordeaux, Lille, Lyon, Marseille, Paris. Sans DISTINCT, chaque ville apparaîtrait deux fois.`,
            ),
          ],
        },
        {
          slug: SYNTHESE,
          title: "SELECT et l'algèbre relationnelle : synthèse",
          summary: "WHERE est une sélection, SELECT une projection ; le tableau récapitulatif de la commande SELECT.",
          objectives: [
            "Relier WHERE à la sélection σ et SELECT à la projection π",
            "Traduire une requête simple en algèbre relationnelle",
            "Disposer d'une synthèse de la commande SELECT",
          ],
          durationMinutes: 10,
          sourcePages: "SQL 25-26",
          body: `L'algèbre relationnelle distingue deux opérations fondamentales :

- la **sélection**, qui choisit les **lignes** qui respectent une condition : σ ville = 'Paris' (Concert) ;
- la **projection**, qui choisit les **colonnes** à afficher : π nom, style (Artiste).

La requête :

\`\`\`sql
SELECT nom, style FROM Artiste WHERE pays = 'France';
\`\`\`

fait **deux choses à la fois** :

| Partie SQL | Opération relationnelle | Description |
| --- | --- | --- |
| \`WHERE pays = 'France'\` | σ pays = 'France' | sélectionne les lignes où le pays est « France » |
| \`SELECT nom, style\` | π nom, style | projette (affiche) seulement les colonnes nom et style |

Le mot-clé **WHERE** correspond donc à l'opérateur de **sélection (σ)**, et le mot-clé **SELECT** à l'opérateur de **projection (π)** :

\`\`\`text
π nom, style ( σ pays = 'France' ( Artiste ) )
\`\`\`

![Sélection et projection en SQL](illus:selection-projection)

## Synthèse de la commande SELECT

La commande SELECT interroge une base et en affiche les informations : elle lit, filtre et trie les données **sans les modifier**.

| Clause | Rôle | Exemple |
| --- | --- | --- |
| \`SELECT\` | colonnes à afficher (projection) | \`SELECT nom, style\` |
| \`FROM\` | table interrogée | \`FROM Artiste\` |
| \`WHERE\` | filtrer les lignes (sélection) | \`WHERE pays = 'France'\` |
| \`BETWEEN\` | valeur comprise entre deux bornes | \`WHERE age BETWEEN 18 AND 22\` |
| \`ORDER BY\` | trier le résultat | \`ORDER BY nom DESC\` |
| \`LIMIT / OFFSET\` | limiter les lignes affichées | \`LIMIT 5 OFFSET 2\` |
| \`DISTINCT\` | éviter les doublons | \`SELECT DISTINCT style\` |
| \`AS\` | renommer une colonne | \`SELECT nom AS artiste\` |

| Opération relationnelle | Symbole | Équivalent SQL |
| --- | --- | --- |
| Projection (colonnes) | π | \`SELECT\` |
| Sélection (lignes) | σ | \`WHERE\` |

Entraînez-vous librement :

![Le bac à sable SQL](widget:sql)`,
          recap: `- **WHERE** = **sélection σ** (des lignes) ; **SELECT** = **projection π** (des colonnes).
- \`SELECT nom, style FROM Artiste WHERE pays = 'France'\` ≡ π nom,style(σ pays='France'(Artiste)).
- SELECT lit, filtre et trie **sans modifier** les données.`,
          definitions: [
            { term: "Projection", definition: "Le choix des colonnes affichées ; en SQL, la liste qui suit SELECT." },
            { term: "Sélection", definition: "Le choix des lignes qui respectent une condition ; en SQL, la clause WHERE." },
          ],
          examples: `**Un tableau d'affichage.** Sur la liste des 1 000 inscrits d'une université, on n'affiche que les étudiants de première année (la **sélection** : des lignes) et seulement leur nom et leur groupe (la **projection** : des colonnes), pas leur adresse ni leur téléphone.`,
          pitfalls: `- **Confondre SELECT et sélection** : malgré son nom, SELECT fait une **projection**.
- **Croire qu'une requête SELECT peut supprimer des lignes de la base** : elle ne fait que filtrer le résultat affiché.`,
          check: [
            one("c-synth-1", "À quelle opération de l'algèbre correspond WHERE ?", "La sélection σ", ["La projection π", "La jointure ⋈", "L'union ∪"], "WHERE choisit des lignes."),
            tf("c-synth-2", "SELECT nom, style choisit des colonnes : c'est une projection.", true, "π nom, style."),
          ],
          exercises: [
            ex(
              "ex-synth-1",
              "comprehension",
              "moyen",
              "De l'algèbre au SQL, et retour",
              "Traduire entre SQL et algèbre relationnelle.",
              `1. Traduisez en SQL : π date, lieu (σ ville = 'Paris' (Concert)).
2. Traduisez en algèbre : \`SELECT nom FROM Spectateur WHERE age >= 22;\``,
              `1.
\`\`\`sql
SELECT date, lieu FROM Concert WHERE ville = 'Paris';
\`\`\`

Résultat : les concerts du 14 et du 19 juillet 2025, à l'Hippodrome.

2. π nom (σ age ≥ 22 (Spectateur)) : Diego, Farid, Hugo, Zoé et Karim.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("interroger-une-base-select", "SQL : interroger une base avec SELECT", [
    at(FESTIVAL, "facile")(one("m12-q1", "Quelle table de festival.db contient le prix des billets ?", "Billet", ["Concert", "Participation", "Spectateur"], "Billet(id_billet, id_spectateur, id_concert, prix).")),
    at(WHERE, "facile")(one("m12-q2", "Quelle requête affiche le nom et le style de tous les artistes ?", "SELECT nom, style FROM Artiste;", ["SELECT Artiste FROM nom, style;", "FROM Artiste SELECT nom, style;", "SELECT * WHERE nom, style;"], "SELECT colonnes FROM table.")),
    at(WHERE, "moyen")(one("m12-q3", "Que désigne _ dans un motif LIKE ?", "Un seul caractère quelconque", ["Une suite quelconque de caractères", "Un espace", "La fin du texte"], "% désigne une suite quelconque.")),
    at(TRI, "moyen")(one("m12-q4", "Comment trier les concerts du plus récent au plus ancien ?", "ORDER BY date DESC", ["ORDER BY date ASC", "ORDER BY date", "SORT BY date DESC"], "DESC : ordre décroissant.")),
    at(TRI, "moyen")(one("m12-q5", "Combien de lignes renvoie SELECT DISTINCT style FROM Artiste; ?", "4", ["12", "3", "5"], "pop, electro, rap et rock.")),
    at(SYNTHESE, "moyen")(one("m12-q6", "À quelle opération de l'algèbre correspond SELECT nom, style ?", "La projection", ["La sélection", "La jointure", "Le produit cartésien"], "Elle choisit des colonnes.")),
  ]),
  exam: moduleExam("interroger-une-base-select", "SQL : interroger une base avec SELECT", 12, [
    at(FESTIVAL, "moyen")(one("m12-e1", "Que se passe-t-il pour les participations d'un artiste supprimé de la table Artiste ?", "Elles sont supprimées automatiquement (ON DELETE CASCADE)", ["Leur id_artiste devient NULL", "La suppression est refusée", "Rien"], "C'est la contrainte définie sur Participation.")),
    at(FESTIVAL, "facile")(one("m12-e2", "Quel logiciel gratuit le support utilise-t-il pour ouvrir festival.db ?", "DB Browser for SQLite", ["Microsoft Word", "Dev-C++", "Oracle"], "Il se télécharge sur sqlitebrowser.org.")),
    at(WHERE, "moyen")(one("m12-e3", "Combien de spectateurs renvoie SELECT nom FROM Spectateur WHERE age > 20; ?", "6", ["5", "7", "12"], "Bob, Diego, Farid, Hugo, Zoé et Karim.")),
    at(WHERE, "moyen")(one("m12-e4", "Quelle condition équivaut à style IN ('pop', 'rap') ?", "style = 'pop' OR style = 'rap'", ["style = 'pop' AND style = 'rap'", "style LIKE 'pop%rap'", "style BETWEEN 'pop' AND 'rap'"], "IN teste l'appartenance à une liste.")),
    at(WHERE, "difficile")(one("m12-e5", "Quels artistes renvoie WHERE nom LIKE '_u%' ?", "Jul et Muse", ["Jul et Jain", "Muse uniquement", "Aucun"], "La deuxième lettre doit être un u.")),
    at(TRI, "moyen")(one("m12-e6", "Combien de spectateurs renvoie WHERE age BETWEEN 18 AND 22 ?", "9", ["8", "10", "12"], "Tous sauf Diego (23 ans), Hugo (24 ans) et Zoé (25 ans) : 12 − 3 = 9. Karim, qui a 22 ans, est inclus car les bornes comptent.")),
    at(TRI, "moyen")(one("m12-e7", "Dans quel ordre écrit-on ces clauses ?", "SELECT, FROM, WHERE, ORDER BY, LIMIT", ["SELECT, WHERE, FROM, LIMIT, ORDER BY", "FROM, SELECT, WHERE, ORDER BY, LIMIT", "SELECT, FROM, ORDER BY, WHERE, LIMIT"], "L'ordre des clauses est imposé.")),
    at(TRI, "difficile")(one("m12-e8", "Que renvoie SELECT DISTINCT style AS genre FROM Artiste WHERE pays = 'France' ORDER BY genre; ?", "electro, pop, rap", ["pop, rap, electro", "electro, pop, rap, rock", "rap, pop, electro"], "Les styles des artistes français, triés.")),
    at(TRI, "moyen")(tf("m12-e9", "AS modifie le nom de la colonne dans la base de données.", false, "Il ne change que l'en-tête affiché.")),
    at(SYNTHESE, "moyen")(one("m12-e10", "Quelle requête correspond à π nom (σ ville = 'Lille' (Spectateur)) ?", "SELECT nom FROM Spectateur WHERE ville = 'Lille';", ["SELECT ville FROM Spectateur WHERE nom = 'Lille';", "SELECT * FROM Spectateur WHERE ville = 'Lille';", "SELECT nom, ville FROM Spectateur;"], "π devient SELECT, σ devient WHERE.")),
    at(SYNTHESE, "facile")(many("m12-e11", "Lesquelles de ces clauses sont facultatives dans une requête SELECT ?", ["WHERE", "ORDER BY", "LIMIT"], ["SELECT", "FROM"], "SELECT et FROM sont indispensables pour lire une table.")),
  ]),
};
