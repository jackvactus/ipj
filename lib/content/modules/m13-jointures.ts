import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const PRODUIT = "jointure-sans-condition-et-logique";
const RELATION = "jointure-relationnelle";
const AUTO = "auto-jointures";
const INDEX = "index-et-distinct-dans-les-jointures";

export const m13: SeedModule = {
  slug: "jointures",
  title: "SQL : combiner les tables avec les jointures",
  description:
    "Rassembler les données de plusieurs tables : produit cartésien, jointure logique et jointure relationnelle sur les clés, alias, jointures sur trois tables, filtres, auto-jointures, rôle des index et DISTINCT.",
  objectives: [
    "Distinguer jointure sans condition, jointure logique et jointure relationnelle",
    "Écrire une jointure avec JOIN … ON sur des clés",
    "Joindre trois tables et filtrer, trier, limiter le résultat",
    "Écrire une auto-jointure et éviter les paires réflexives et symétriques",
    "Comprendre le rôle des index et de DISTINCT",
  ],
  illustration: "jointure",
  coverImage: "cables-reseau",
  chapters: [
    {
      slug: "joindre-des-tables",
      title: "Joindre des tables",
      description: "Du produit cartésien à la jointure sur les clés.",
      lessons: [
        {
          slug: PRODUIT,
          title: "Jointure sans condition et jointure logique",
          summary: "Le produit cartésien, puis une condition sur des attributs avec ON, et ses inconvénients.",
          objectives: [
            "Expliquer ce que produit une jointure sans condition",
            "Écrire une jointure logique avec ON",
            "Citer les inconvénients d'une jointure sur des attributs descriptifs",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 27-29",
          body: `Les **jointures** rassemblent des données de **plusieurs tables** en une seule requête. Elles exploitent les relations logiques entre les tables, le plus souvent par les **clés primaires et étrangères**.

## La jointure sans condition

Une jointure **sans condition** réalise le **produit cartésien** de deux tables. La jointure entre Concert et Spectateur associe **chaque ligne** de Concert à **chaque ligne** de Spectateur :

\`\`\`sql
SELECT * FROM Concert JOIN Spectateur;
\`\`\`

![Le produit cartésien](illus:produit-cartesien)

Concert a 10 lignes, Spectateur 12 : le résultat compte **10 × 12 = 120 lignes**. On obtient le même résultat avec **CROSS JOIN**, la forme recommandée pour une jointure volontairement sans condition :

\`\`\`sql
SELECT * FROM Concert CROSS JOIN Spectateur;
\`\`\`

En pratique, on n'utilise presque **jamais** une jointure sans condition : toutes les combinaisons possibles sont inexploitables. C'est comme mélanger toutes les lignes au hasard. On précise toujours une **condition de correspondance** :

- une égalité entre des **attributs** des tables : c'est une **jointure logique** ;
- une égalité entre les **clés** des tables : c'est une **jointure relationnelle**.

## La jointure logique

Cherchons les concerts qui ont lieu **dans la ville où habite le spectateur**. On ne mélange que les lignes de Concert et de Spectateur pour lesquelles \`Concert.ville = Spectateur.ville\`. La condition s'ajoute avec le mot-clé **ON** :

\`\`\`sql
SELECT * FROM Concert JOIN Spectateur ON Concert.ville = Spectateur.ville;
\`\`\`

Ici, \`ville\` n'est ni une clé primaire, ni une clé secondaire : on joint sur des **attributs**. Le résultat compte 20 lignes : chaque ville a 2 concerts et 2 spectateurs, et Nantes n'a aucun concert.

Une jointure logique a plusieurs **inconvénients** :

- elle n'assure pas que les valeurs soient **cohérentes** : « Paris » n'est pas « paris » ni « PARIS », d'où des risques d'erreurs, de doublons ou de combinaisons absurdes ;
- elle est **plus lente** : les colonnes descriptives (ville, nom…) ne sont pas indexées par défaut, et SQL doit comparer toutes les lignes ;
- son **sens est flou** : elle n'exprime pas une vraie relation entre entités, mais une simple **coïncidence de valeurs**.`,
          recap: `- Une jointure **sans condition** (\`JOIN\` seul ou \`CROSS JOIN\`) donne le **produit cartésien** : 10 × 12 = 120 lignes.
- Une jointure **logique** compare des **attributs** : \`JOIN … ON Concert.ville = Spectateur.ville\`.
- Elle est risquée (casse, fautes), lente (pas d'index) et sans vrai sens.`,
          definitions: [
            { term: "Jointure", definition: "L'opération qui combine les lignes de plusieurs tables selon une condition de correspondance." },
            { term: "CROSS JOIN", definition: "La jointure sans condition : le produit cartésien de deux tables." },
            { term: "ON", definition: "Le mot-clé qui introduit la condition de jointure." },
            { term: "Jointure logique", definition: "Une jointure sur des attributs descriptifs, comme la ville, et non sur des clés." },
          ],
          examples: `**Associer des invités et des tables de mariage.** Sans règle, chaque invité est associé à chaque table : 100 invités × 10 tables = 1 000 associations absurdes (le produit cartésien). Avec la règle « même numéro sur le carton et sur la table », on obtient le plan de table : c'est la condition de jointure.`,
          pitfalls: `- **Oublier la condition ON** : le résultat explose (produit cartésien) et n'a aucun sens.
- **Joindre sur un texte saisi à la main** : une faute de frappe (« Bordeau ») suffit à perdre des lignes.
- **Préfixer les colonnes ambiguës** : \`ville\` existe dans les deux tables, il faut écrire \`Concert.ville\` ou \`Spectateur.ville\`.`,
          check: [
            one("c-produit-1", "Combien de lignes renvoie SELECT * FROM Concert CROSS JOIN Spectateur; ?", "120", ["22", "10", "12"], "10 concerts × 12 spectateurs."),
            one("c-produit-2", "Sur quoi porte une jointure logique ?", "Sur des attributs qui ne sont pas des clés", ["Sur les clés primaires et étrangères", "Sur aucune condition", "Sur les index"], "Par exemple la ville."),
            tf("c-produit-3", "Une jointure sur des clés est en général plus rapide qu'une jointure sur des colonnes descriptives.", true, "Les clés sont indexées."),
          ],
          exercises: [
            ex(
              "ex-produit-1",
              "manipulation",
              "moyen",
              "Spectateurs et concerts de la même ville",
              "Écrire une jointure logique et en analyser le résultat.",
              `Affichez le nom de chaque spectateur avec la date et le lieu des concerts qui ont lieu dans sa ville. Pourquoi Zoé et Karim n'apparaissent-ils pas ?`,
              `\`\`\`sql
SELECT Spectateur.nom, Concert.date, Concert.lieu
FROM Spectateur
JOIN Concert ON Spectateur.ville = Concert.ville;
\`\`\`

Zoé et Karim habitent **Nantes**, où aucun concert n'est organisé : aucune ligne de Concert ne correspond, la jointure ne produit donc aucune ligne pour eux.`,
            ),
          ],
        },
        {
          slug: RELATION,
          title: "La jointure relationnelle",
          summary: "Joindre sur les clés, les alias de tables, trois tables, et ajouter WHERE, ORDER BY, LIMIT, AND et OR.",
          objectives: [
            "Écrire une jointure relationnelle sur une clé primaire et une clé étrangère",
            "Utiliser des alias de tables",
            "Joindre trois tables",
            "Filtrer, trier et limiter le résultat d'une jointure",
          ],
          durationMinutes: 22,
          sourcePages: "SQL 29-32",
          body: `Les **jointures relationnelles** reposent sur les **clés**. Elles ont des avantages majeurs :

- **Cohérence et intégrité** : les clés étrangères garantissent que les valeurs correspondent vraiment (chaque \`Participation.id_artiste\` existe dans \`Artiste.id_artiste\`) ; si un artiste est supprimé, ses participations peuvent l'être aussi (ON DELETE CASCADE).
- **Lisibilité et maintenance** : elles suivent les relations du schéma, standardisées ; un développeur voit tout de suite ce que relie la jointure.
- **Rapidité** : les clés sont généralement **indexées** (arbres B+, tables de hachage) ; le moteur reconnaît ces relations, optimise son plan d'exécution, et sait qu'une clé primaire est unique.

\`\`\`sql-syntaxe
SELECT colonnes
FROM table1
JOIN table2 ON table1.colonne_commune = table2.colonne_commune;
\`\`\`

La colonne commune est le plus souvent la **clé primaire** d'une table et la **clé étrangère** de l'autre (d'autres cas existent).

Pour afficher le nom de chaque artiste et son cachet pour chaque concert :

\`\`\`sql
SELECT Artiste.nom, Participation.id_concert, Participation.cachet
FROM Artiste
JOIN Participation ON Artiste.id_artiste = Participation.id_artiste;
\`\`\`

![Une jointure relationnelle sur id_artiste](illus:jointure)

## Les alias de tables

Les **alias** rendent les requêtes plus lisibles :

\`\`\`sql
SELECT a.nom, p.id_concert, p.cachet
FROM Artiste AS a
JOIN Participation AS p ON a.id_artiste = p.id_artiste;
\`\`\`

Le mot-clé **AS** est facultatif : le moteur SQL reconnaît l'alias.

\`\`\`sql
SELECT a.nom, p.id_concert, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste;
\`\`\`

## Une jointure sur trois tables

Le nom de l'artiste, la ville du concert et le cachet correspondant :

\`\`\`sql
SELECT a.nom, c.ville, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON c.id_concert = p.id_concert;
\`\`\`

Participation sert de **pont** entre Artiste et Concert.

## Trier, filtrer et limiter

On ajoute les clauses **WHERE**, **ORDER BY** et **LIMIT** après les jointures :

| Action | Clause | Exemple |
| --- | --- | --- |
| Trier | \`ORDER BY\` | \`… ORDER BY c.ville, a.nom;\` |
| Filtrer | \`WHERE\` | \`… WHERE c.ville = 'Paris'\` |
| Limiter | \`LIMIT\` | \`… LIMIT 5;\` |

\`\`\`sql
SELECT a.nom, c.ville, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON c.id_concert = p.id_concert
WHERE c.ville = 'Paris'
ORDER BY p.cachet DESC;
\`\`\`

## Les opérateurs logiques dans une jointure

Les conditions de **ON** décrivent le **lien entre les tables** ; celles de **WHERE** **filtrent les lignes** ensuite. Affichons les artistes **français ou belges** ayant joué à **Paris ou à Lyon** pour un cachet **supérieur à 30 000 €**. On joint d'abord les trois tables :

\`\`\`sql
SELECT a.nom, a.pays, c.ville, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON p.id_concert = c.id_concert;
\`\`\`

Puis on filtre avec WHERE, en combinant les conditions logiques. Les **parenthèses** sont indispensables autour des OR :

\`\`\`sql
SELECT a.nom, a.pays, c.ville, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON p.id_concert = c.id_concert
WHERE (a.pays = 'France' OR a.pays = 'Belgique')
  AND (c.ville = 'Paris' OR c.ville = 'Lyon')
  AND p.cachet > 30000;
\`\`\`

ON et WHERE fonctionnent indépendamment. On pourrait placer les conditions dans les clauses ON :

\`\`\`sql
SELECT a.nom, a.pays, c.ville, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
  AND (a.pays = 'France' OR a.pays = 'Belgique')
JOIN Concert c ON p.id_concert = c.id_concert
  AND (c.ville = 'Paris' OR c.ville = 'Lyon')
  AND p.cachet > 30000;
\`\`\`

… mais on **préfère** utiliser **ON pour la condition de jointure**, qui crée la table « logique », puis **WHERE pour restreindre** les résultats.`,
          recap: `- Jointure relationnelle : \`FROM t1 JOIN t2 ON t1.cle = t2.cle\`, sur clé primaire et clé étrangère.
- Avantages : **cohérence**, **lisibilité**, **rapidité** (index).
- **Alias** : \`FROM Artiste a\` puis \`a.nom\` (AS facultatif).
- Trois tables : deux JOIN successifs, Participation servant de pont.
- **ON** pour le lien entre tables, **WHERE** pour filtrer ; parenthèses autour des OR.`,
          definitions: [
            { term: "Jointure relationnelle", definition: "Une jointure dont la condition porte sur les clés : clé primaire d'une table, clé étrangère de l'autre." },
            { term: "Alias de table", definition: "Un nom court donné à une table dans une requête : FROM Artiste a." },
            { term: "Table pont", definition: "Une table, comme Participation, qui relie deux autres tables par ses clés étrangères." },
          ],
          examples: `**Retrouver qui a joué où.** La table Participation ne contient que des numéros (artiste 8, concert 4). La jointure remplace ces numéros par des informations lisibles : « David Guetta, Lyon, 65 000 € ». C'est le rôle des jointures : reconstituer l'information que l'atomisation a dispersée.`,
          pitfalls: `- **Oublier les parenthèses** : \`WHERE a.pays = 'France' OR a.pays = 'Belgique' AND c.ville = 'Paris'\` est lu comme \`France OR (Belgique AND Paris)\`, car AND est prioritaire.
- **Mélanger alias et nom complet** : après \`FROM Artiste a\`, utilisez \`a.nom\`.
- **Joindre sur les mauvaises colonnes** : \`a.id_artiste = p.id_concert\` est syntaxiquement correct, mais absurde.`,
          check: [
            one("c-relation-1", "Combien de lignes renvoie la jointure de Artiste et Participation sur id_artiste ?", "22", ["12", "264", "10"], "Une ligne par participation."),
            one("c-relation-2", "Que fait FROM Artiste a ?", "Il donne l'alias a à la table Artiste", ["Il sélectionne la colonne a", "Il crée une table a", "Il trie par a"], "AS est facultatif."),
            tf("c-relation-3", "AND est prioritaire sur OR dans une condition SQL.", true, "D'où les parenthèses autour des OR."),
          ],
          exercises: [
            ex(
              "ex-relation-1",
              "manipulation",
              "moyen",
              "Les billets de chaque spectateur",
              "Joindre trois tables avec des alias.",
              `Affichez, pour chaque billet, le nom du spectateur, la ville du concert et le prix, triés par nom de spectateur.`,
              `\`\`\`sql
SELECT s.nom, c.ville, b.prix
FROM Billet b
JOIN Spectateur s ON b.id_spectateur = s.id_spectateur
JOIN Concert c ON b.id_concert = c.id_concert
ORDER BY s.nom;
\`\`\`

Billet est ici la table pont : elle contient les deux clés étrangères.`,
            ),
            ex(
              "ex-relation-2",
              "manipulation",
              "difficile",
              "Les concerts d'un artiste",
              "Combiner jointure, filtre et tri.",
              `Affichez la date, la ville et le lieu de tous les concerts d'Orelsan, du plus ancien au plus récent, avec son cachet.`,
              `\`\`\`sql
SELECT c.date, c.ville, c.lieu, p.cachet
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
JOIN Concert c ON c.id_concert = p.id_concert
WHERE a.nom = 'Orelsan'
ORDER BY c.date;
\`\`\`

Orelsan joue trois fois : à Marseille le 16 juillet (50 000 €), à Paris le 19 juillet (52 000 €) et à Lyon le 1er août (60 000 €).`,
            ),
          ],
        },
        {
          slug: AUTO,
          title: "Les auto-jointures",
          summary: "Joindre une table avec elle-même : spectateurs et parrains, et le problème des paires réflexives et symétriques.",
          objectives: [
            "Écrire une auto-jointure avec deux alias",
            "Éliminer les paires réflexives",
            "Éliminer les doublons inversés",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 33-35",
          body: `Une **auto-jointure** relie une table **avec elle-même**. On l'utilise quand les données d'une même table ont un lien logique entre elles :

- une personne et son supérieur hiérarchique (dans la même table Employé) ;
- un spectateur et ses amis de la même ville ;
- un spectateur et son **parrain** ;
- un concert et les autres concerts de la même ville.

Comme on interroge deux « copies » de la même table, il faut les **renommer avec des alias**. Voici les spectateurs et leur parrain, **lorsqu'ils habitent la même ville** :

\`\`\`sql
SELECT s1.nom AS spectateur, s1.ville, s2.nom AS parrain
FROM Spectateur s1
JOIN Spectateur s2 ON s1.id_parrain = s2.id_spectateur
WHERE s1.ville = s2.ville;
\`\`\`

![Une auto-jointure : le filleul et son parrain](illus:auto-jointure)

\`s1\` joue le rôle du **filleul**, \`s2\` celui du **parrain**. Résultat : Alice et Emma (Paris), Chloé et Jules (Bordeaux), Gaëlle et Bob (Lyon), Inès et Farid (Lille). Emma, elle, a un parrain à Marseille (Diego) : elle n'apparaît pas comme filleule.

## Paires réflexives et paires symétriques

Parfois, la relation étudiée est **symétrique** : les deux lignes reliées jouent le même rôle. Listons les spectateurs d'une même ville :

\`\`\`sql
SELECT s1.nom AS spectateur1,
       s2.nom AS spectateur2,
       s1.ville
FROM Spectateur s1
JOIN Spectateur s2 ON s1.ville = s2.ville;
\`\`\`

Le SGBD associe chaque spectateur à **tous** ceux de la même ville, **y compris lui-même**. Deux problèmes apparaissent :

- les **paires réflexives** (Alice – Alice, Emma – Emma) : un spectateur lié à lui-même ;
- les **doublons inversés** (Alice – Emma et Emma – Alice) : la même paire apparaît deux fois.

**Éliminer les paires réflexives** : on ajoute une condition d'**inégalité** dans la jointure.

\`\`\`sql
SELECT s1.nom AS spectateur1,
       s2.nom AS spectateur2,
       s1.ville
FROM Spectateur s1
JOIN Spectateur s2 ON s1.ville = s2.ville
AND s1.id_spectateur <> s2.id_spectateur;
\`\`\`

**Éliminer les doublons inversés** : chaque paire ne doit apparaître qu'une fois. On impose un **ordre arbitraire** entre les deux lignes, par exemple : l'identifiant du premier est **plus petit** que celui du second. On remplace \`<>\` par \`<\` :

\`\`\`sql
SELECT s1.nom AS spectateur1,
       s2.nom AS spectateur2,
       s1.ville
FROM Spectateur s1
JOIN Spectateur s2 ON s1.ville = s2.ville
AND s1.id_spectateur < s2.id_spectateur;
\`\`\`

Il ne reste qu'**une seule paire par combinaison**, et aucune paire réflexive : 6 paires, une par ville.

:::info
Pour synthétiser : dans une auto-jointure, on compare parfois chaque ligne à toutes les autres, y compris à elle-même. Pour éviter les paires réflexives (A – A) et les doublons inversés (A – B / B – A), on ajoute une **condition stricte** (\`<\` ou \`>\`) sur les identifiants : elle impose un ordre et garde une seule occurrence par paire.
:::`,
          recap: `- Une **auto-jointure** relie une table à elle-même, avec **deux alias** (s1, s2) qui jouent deux rôles.
- Parrain : \`JOIN Spectateur s2 ON s1.id_parrain = s2.id_spectateur\`.
- Paires **réflexives** (A – A) : \`AND s1.id <> s2.id\`.
- Doublons **inversés** (A – B et B – A) : \`AND s1.id < s2.id\`.`,
          definitions: [
            { term: "Auto-jointure", definition: "La jointure d'une table avec elle-même, grâce à deux alias." },
            { term: "Paire réflexive", definition: "Une ligne associée à elle-même dans une auto-jointure (A – A)." },
            { term: "Doublon inversé", definition: "La même paire présente deux fois, dans un ordre et dans l'autre (A – B et B – A)." },
          ],
          examples: `**Organiser un tournoi.** Pour faire jouer chaque équipe contre chaque autre une seule fois, on joint la liste des équipes avec elle-même. On retire les matchs d'une équipe contre elle-même (paires réflexives) et on ne garde qu'un match par paire d'équipes (\`e1.id < e2.id\`) : 4 équipes donnent 6 matchs.`,
          pitfalls: `- **Oublier les alias** : sans s1 et s2, impossible de distinguer les deux rôles.
- **Inverser la condition de parrainage** : \`s1.id_spectateur = s2.id_parrain\` donne le parrain en s1 et le filleul en s2.
- **Garder \`<>\` quand on veut des paires uniques** : chaque paire apparaît encore deux fois.`,
          check: [
            one("c-auto-1", "Pourquoi faut-il des alias dans une auto-jointure ?", "Pour distinguer les deux copies de la même table", ["Pour accélérer la requête", "Parce que la table est trop grande", "Ils sont facultatifs"], "Chaque copie joue un rôle différent."),
            one("c-auto-2", "Quelle condition élimine à la fois les paires réflexives et les doublons inversés ?", "s1.id_spectateur < s2.id_spectateur", ["s1.id_spectateur <> s2.id_spectateur", "s1.id_spectateur = s2.id_spectateur", "s1.ville = s2.ville"], "Un ordre strict garde une seule occurrence par paire."),
            tf("c-auto-3", "Alice et son parrain Emma habitent la même ville.", true, "Toutes deux habitent Paris."),
          ],
          exercises: [
            ex(
              "ex-auto-1",
              "manipulation",
              "moyen",
              "Tous les parrainages",
              "Écrire une auto-jointure sans condition de ville.",
              `Affichez **tous** les couples filleul – parrain, quelle que soit leur ville, avec les deux villes. Combien y en a-t-il ?`,
              `\`\`\`sql
SELECT s1.nom AS filleul, s1.ville AS ville_filleul,
       s2.nom AS parrain, s2.ville AS ville_parrain
FROM Spectateur s1
JOIN Spectateur s2 ON s1.id_parrain = s2.id_spectateur;
\`\`\`

Il y a **5** parrainages : Alice – Emma, Chloé – Jules, Emma – Diego, Gaëlle – Bob et Inès – Farid. Les spectateurs dont id_parrain est NULL n'apparaissent pas.`,
            ),
            ex(
              "ex-auto-2",
              "manipulation",
              "difficile",
              "Les concerts d'une même ville",
              "Éviter paires réflexives et doublons inversés.",
              `Affichez les paires de concerts différents qui ont lieu dans la même ville, chaque paire une seule fois, avec la ville et les deux dates.`,
              `\`\`\`sql
SELECT c1.ville, c1.date AS date1, c2.date AS date2
FROM Concert c1
JOIN Concert c2 ON c1.ville = c2.ville
AND c1.id_concert < c2.id_concert;
\`\`\`

On obtient **5 paires**, une par ville (Paris, Bordeaux, Marseille, Lyon, Lille), car chaque ville accueille exactement deux concerts.`,
            ),
          ],
        },
        {
          slug: INDEX,
          title: "Index et DISTINCT dans les jointures",
          summary: "Pourquoi les jointures sur les clés sont rapides (arbres B+, hachage), et comment supprimer les doublons d'une jointure.",
          objectives: [
            "Expliquer le rôle d'un index",
            "Comparer arbre B+ et table de hachage",
            "Supprimer les doublons d'une jointure avec DISTINCT",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 35-37",
          body: `## Le rôle des index

Pour information (les index ne sont pas au programme), un **index** est une **structure de données auxiliaire** qui permet d'accéder plus rapidement aux lignes correspondant à une valeur donnée, **sans lire toute la table**. C'est exactement l'**index d'un livre** : pas besoin de lire toutes les pages, on va directement à la bonne entrée.

En SQL, une **clé primaire est automatiquement indexée**, et une **clé étrangère l'est souvent** (ou peut l'être explicitement). Une jointure sur des clés profite donc naturellement de ces index.

Pour la jointure :

\`\`\`sql
SELECT *
FROM Artiste
JOIN Participation ON Artiste.id_artiste = Participation.id_artiste;
\`\`\`

le moteur cherche, pour chaque \`Artiste.id_artiste\`, toutes les lignes correspondantes dans \`Participation.id_artiste\`. Si cette colonne est indexée, il accède directement aux bonnes lignes.

![Un index en arbre](illus:index-arbre)

| Structure | Principe | Accès | Usages |
| --- | --- | --- | --- |
| **Arbre B, B+** | un arbre de recherche **équilibré** ; chaque nœud contient des valeurs-clés triées | **O(log n)** | égalités, et parcours dans l'ordre : \`ORDER BY\`, \`BETWEEN\`, \`<\`, \`>\` ; index par défaut des clés |
| **Table de hachage** | associe chaque valeur à son adresse mémoire | **O(1)** en moyenne | **égalités exactes** seulement ; utilisée par PostgreSQL ou SQL Server pour certaines jointures |

Lors d'une jointure relationnelle, le moteur lit un enregistrement de la table 1, puis utilise l'index B+ de la clé étrangère de la table 2 pour retrouver rapidement les lignes correspondantes : la jointure reste rapide, même sur des tables volumineuses.

Les jointures logiques sur des **attributs non indexés** obligent SQL à comparer toutes les lignes de la table 1 avec toutes celles de la table 2 : **O(n × m)**, beaucoup plus lent.

## DISTINCT dans une jointure

Dans une jointure, une ligne d'une table peut être associée à **plusieurs** lignes de l'autre : des **doublons** peuvent apparaître dans les colonnes sélectionnées. **DISTINCT** les supprime et n'affiche chaque combinaison qu'une fois.

Affichons les villes dans lesquelles les **artistes français** ont joué. La requête fait intervenir Artiste(id_artiste, nom, pays, style), Participation(id_artiste, id_concert, cachet) et Concert(id_concert, date, ville, lieu) :

\`\`\`sql
SELECT a.nom, c.ville
FROM Artiste AS a
JOIN Participation AS p ON a.id_artiste = p.id_artiste
JOIN Concert AS c ON c.id_concert = p.id_concert
WHERE a.pays = 'France';
\`\`\`

Le résultat contient un **doublon** : Jul a joué deux fois à Marseille (les 16 juillet et 3 août), la ligne « Jul, Marseille » apparaît donc deux fois. Avec DISTINCT :

\`\`\`sql
SELECT DISTINCT a.nom, c.ville
FROM Artiste AS a
JOIN Participation AS p ON a.id_artiste = p.id_artiste
JOIN Concert AS c ON c.id_concert = p.id_concert
WHERE a.pays = 'France';
\`\`\`

On passe de 13 à 12 lignes : chaque couple (artiste, ville) n'apparaît plus qu'une fois.`,
          recap: `- Un **index** accélère l'accès aux lignes, comme l'index d'un livre ; les clés primaires sont indexées automatiquement.
- **Arbre B+** : O(log n), égalités et ordre ; **table de hachage** : O(1), égalités seulement.
- Sans index, une jointure compare tout : **O(n × m)**.
- **DISTINCT** supprime les doublons créés par une jointure.`,
          definitions: [
            { term: "Index", definition: "Une structure auxiliaire qui permet de retrouver rapidement les lignes correspondant à une valeur." },
            { term: "Arbre B+", definition: "Un arbre de recherche équilibré : recherche en O(log n) et parcours ordonné. C'est l'index par défaut des clés." },
            { term: "Table de hachage", definition: "Une structure qui associe chaque valeur à son adresse : accès en O(1) en moyenne, pour des égalités exactes." },
            { term: "Complexité O(n × m)", definition: "Le coût d'une comparaison de chaque ligne d'une table avec chaque ligne de l'autre." },
          ],
          examples: `**Chercher un numéro dans un annuaire.** Grâce à l'ordre alphabétique (un index trié, comme un arbre B+), on ouvre au milieu, puis on affine : quelques gestes suffisent. Sans ordre, il faudrait lire toutes les pages. C'est la différence entre O(log n) et O(n).`,
          pitfalls: `- **Mettre DISTINCT partout « par sécurité »** : il masque parfois une jointure mal écrite qui produit des doublons anormaux.
- **Croire qu'une table de hachage accélère un ORDER BY** : elle ne sert qu'aux égalités.
- **Oublier que DISTINCT porte sur toute la ligne** : \`SELECT DISTINCT a.nom, c.ville\` dédoublonne les couples, pas chaque colonne séparément.`,
          check: [
            one("c-index-1", "Quelle structure d'index permet aussi de parcourir les valeurs dans l'ordre ?", "L'arbre B+", ["La table de hachage", "La liste chaînée", "Aucune"], "Elle sert à ORDER BY et BETWEEN."),
            one("c-index-2", "Pourquoi la ligne « Jul, Marseille » apparaît-elle deux fois sans DISTINCT ?", "Jul a joué deux concerts à Marseille", ["Jul est enregistré deux fois dans Artiste", "C'est une erreur de la base", "Marseille est enregistrée deux fois dans Concert"], "Deux participations, deux lignes."),
            tf("c-index-3", "Une clé primaire est automatiquement indexée.", true, "Les jointures sur les clés en profitent."),
          ],
          exercises: [
            ex(
              "ex-index-1",
              "manipulation",
              "moyen",
              "Les styles joués dans chaque ville",
              "Utiliser DISTINCT pour dédoublonner le résultat d'une jointure.",
              `Affichez, sans doublons, les couples (ville, style) des concerts : quels styles de musique ont été joués dans chaque ville ? Triez par ville puis par style.`,
              `\`\`\`sql
SELECT DISTINCT c.ville, a.style
FROM Concert c
JOIN Participation p ON c.id_concert = p.id_concert
JOIN Artiste a ON a.id_artiste = p.id_artiste
ORDER BY c.ville, a.style;
\`\`\`

Sans DISTINCT, un style joué par plusieurs artistes dans la même ville apparaîtrait plusieurs fois (par exemple le rap à Marseille, avec Jul, Orelsan et PNL).`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("jointures", "Les jointures", [
    at(PRODUIT, "facile")(one("m13-q1", "Que produit une jointure sans condition ?", "Le produit cartésien des deux tables", ["Les lignes communes", "Une erreur", "La première table seulement"], "Toutes les combinaisons de lignes.")),
    at(PRODUIT, "moyen")(one("m13-q2", "Quel mot-clé introduit la condition d'une jointure ?", "ON", ["WHERE", "WITH", "IF"], "JOIN … ON …")),
    at(RELATION, "moyen")(one("m13-q3", "Dans une jointure entre Artiste et Participation, sur quelle colonne joint-on ?", "id_artiste", ["nom", "cachet", "id_concert"], "Clé primaire de Artiste, clé étrangère de Participation.")),
    at(RELATION, "moyen")(one("m13-q4", "Quel artiste a reçu le plus gros cachet à Paris ?", "David Guetta (70 000 €)", ["Stromae (45 000 €)", "Orelsan (52 000 €)", "Aya Nakamura (30 000 €)"], "Le tri par cachet décroissant le place en tête.")),
    at(AUTO, "moyen")(one("m13-q5", "Combien de paires de spectateurs d'une même ville obtient-on avec la condition s1.id_spectateur < s2.id_spectateur ?", "6", ["12", "24", "5"], "Une paire par ville : 6 villes de 2 spectateurs.")),
    at(INDEX, "moyen")(one("m13-q6", "Quel est le coût d'une jointure sur des colonnes non indexées ?", "O(n × m)", ["O(1)", "O(log n)", "O(n)"], "Chaque ligne est comparée à chaque ligne.")),
    at(INDEX, "facile")(tf("m13-q7", "DISTINCT supprime les lignes en double du résultat d'une jointure.", true, "Chaque combinaison n'apparaît qu'une fois.")),
  ]),
  exam: moduleExam("jointures", "Les jointures", 13, [
    at(PRODUIT, "moyen")(one("m13-e1", "Combien de lignes renvoie la jointure logique Concert JOIN Spectateur ON Concert.ville = Spectateur.ville ?", "20", ["120", "10", "12"], "5 villes × 2 concerts × 2 spectateurs ; Nantes n'a pas de concert.")),
    at(PRODUIT, "moyen")(many("m13-e2", "Quels sont les inconvénients d'une jointure logique sur la ville ?", ["Les valeurs peuvent être incohérentes (Paris, paris)", "Elle est plus lente, faute d'index", "Elle n'exprime qu'une coïncidence de valeurs"], ["Elle est interdite en SQL", "Elle supprime des lignes de la base"], "Elle reste permise, mais à éviter.")),
    at(RELATION, "moyen")(one("m13-e3", "Quelle table sert de pont entre Artiste et Concert ?", "Participation", ["Billet", "Spectateur", "Identite"], "Elle contient id_artiste et id_concert.")),
    at(RELATION, "difficile")(one("m13-e4", "Combien d'artistes français ou belges ont joué à Paris ou à Lyon pour plus de 30 000 € (lignes du résultat) ?", "7", ["5", "6", "9"], "Stromae, Guetta, Angèle et Orelsan à Paris ; Daft Punk, Guetta et Orelsan à Lyon.")),
    at(RELATION, "moyen")(one("m13-e5", "Dans quelle clause préfère-t-on mettre la condition de jointure ?", "ON", ["WHERE", "ORDER BY", "SELECT"], "WHERE sert ensuite à restreindre les résultats.")),
    at(RELATION, "difficile")(one("m13-e6", "Comment SQL lit-il WHERE pays = 'France' OR pays = 'Belgique' AND ville = 'Paris' ?", "pays = 'France' OR (pays = 'Belgique' AND ville = 'Paris')", ["(pays = 'France' OR pays = 'Belgique') AND ville = 'Paris'", "Comme une erreur", "Dans l'ordre d'écriture, de gauche à droite"], "AND est prioritaire sur OR.")),
    at(AUTO, "moyen")(one("m13-e7", "Dans SELECT … FROM Spectateur s1 JOIN Spectateur s2 ON s1.id_parrain = s2.id_spectateur, que représente s2 ?", "Le parrain", ["Le filleul", "Un autre spectateur de la même ville", "Le concert"], "s1.id_parrain désigne la ligne s2.")),
    at(AUTO, "moyen")(one("m13-e8", "Comment appelle-t-on la paire Alice – Alice dans une auto-jointure ?", "Une paire réflexive", ["Un doublon inversé", "Un produit cartésien", "Une jointure naturelle"], "Un spectateur associé à lui-même.")),
    at(AUTO, "difficile")(one("m13-e9", "Combien de parrainages entre spectateurs de la même ville la base contient-elle ?", "4", ["5", "6", "2"], "Emma (Paris) a un parrain à Marseille : les 4 autres sont dans la même ville.")),
    at(INDEX, "moyen")(one("m13-e10", "Pourquoi une table de hachage ne sert-elle pas à ORDER BY ?", "Elle ne gère que les égalités exactes, pas l'ordre", ["Elle est trop lente", "Elle ne contient pas les clés", "Elle n'existe pas en SQL"], "L'arbre B+ permet le parcours ordonné.")),
    at(INDEX, "moyen")(one("m13-e11", "Combien de lignes compte la liste des couples (artiste français, ville) avec DISTINCT ?", "12", ["13", "10", "8"], "Sans DISTINCT, 13 lignes : Jul et Marseille apparaissent deux fois.")),
  ]),
};
