import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const CALCUL = "calcul-relationnel";
const ALGEBRE = "algebre-relationnelle";

export const m11: SeedModule = {
  slug: "du-langage-courant-au-sql",
  title: "Du langage courant au SQL",
  description:
    "Transformer une question en requête : le calcul relationnel, langage déclaratif, puis l'algèbre relationnelle (sélection, projection, union, intersection, différence, produit cartésien, jointure) et sa traduction en SQL.",
  objectives: [
    "Traduire une question en calcul relationnel",
    "Distinguer langage déclaratif et langage procédural",
    "Utiliser la sélection σ, la projection π et la jointure ⋈",
    "Associer chaque opération de l'algèbre à son équivalent SQL",
  ],
  illustration: "langage-vers-sql",
  coverImage: "pile-documents",
  chapters: [
    {
      slug: "trois-langages",
      title: "Trois langages équivalents",
      description: "Calcul relationnel, algèbre relationnelle et SQL.",
      lessons: [
        {
          slug: CALCUL,
          title: "Le langage courant et le calcul relationnel",
          summary: "Formuler une question avec les opérateurs logiques : il existe, pour tout, et, ou, appartient à.",
          objectives: [
            "Connaître les trois langages équivalents qui mènent au SQL",
            "Lire une expression de calcul relationnel",
            "Repérer une condition de jointure",
          ],
          durationMinutes: 12,
          sourcePages: "SQL 15-16",
          body: `Comment transformer une **question du langage courant** en **requête SQL** ? Trois approches, ou langages, **équivalentes** permettent de passer de l'une à l'autre : le **calcul relationnel**, l'**algèbre relationnelle** et le **langage SQL**.

![Du langage courant au SQL (figure 12)](illus:langage-vers-sql)

## Le calcul relationnel

Reprenons les playlists et posons la question : « **Quel est l'ensemble des titres des playlists de l'utilisateur Alice ?** »

On peut la traduire dans un premier langage, le **calcul relationnel** : une formalisation du langage mathématique, inventée par les logiciens de la fin du XIXe siècle, fondée sur quelques opérateurs logiques élémentaires :

| Symbole | Se lit |
| --- | --- |
| ∃ | il existe |
| ∀ | pour tout |
| ∧ | et |
| ∨ | ou |
| \\| | tel que |
| ∈ | appartient à |

La question s'écrit :

\`\`\`text
{ t.titre | t ∈ Playlist ∧ ∃u ∈ Utilisateur (u.nom = 'Alice' ∧ u.id_utilisateur = t.id_utilisateur) }
\`\`\`

Ce qui se lit : « l'ensemble des attributs **titre** des enregistrements **t** tels qu'ils **appartiennent** à la table Playlist, et qu'il **existe** un utilisateur **u** dans la table Utilisateur dont l'attribut nom est 'Alice' **et** dont l'attribut id_utilisateur est t.id_utilisateur ».

En plus de la condition sur l'utilisateur (\`u.nom = 'Alice'\`), on voit apparaître la relation entre la **clé primaire** \`Utilisateur.id_utilisateur\` et la **clé étrangère** \`Playlist.id_utilisateur\` (\`u.id_utilisateur = t.id_utilisateur\`) : c'est une **condition de jointure** entre les deux tables.

Les logiciens ont démontré que **si une question a un sens**, elle peut s'exprimer en calcul relationnel. Une question absurde, comme « quelle est la différence entre le pigeon ? », ne peut pas l'être.

## Un langage déclaratif

Exprimer la question en calcul relationnel ne suffit pas : le calcul relationnel est un langage **déclaratif**. Il permet de **poser la question**, sans dire **comment obtenir la réponse**. C'est là qu'intervient l'**algèbre relationnelle** (leçon suivante).

Voici la réponse attendue, obtenue par une requête SQL que vous saurez bientôt écrire :

\`\`\`sql-playlists
SELECT Playlist.titre
FROM Utilisateur
JOIN Playlist ON Utilisateur.id_utilisateur = Playlist.id_utilisateur
WHERE Utilisateur.nom = 'Alice';
\`\`\``,
          recap: `- Trois langages équivalents : **calcul relationnel**, **algèbre relationnelle**, **SQL**.
- Le calcul relationnel utilise **∃**, **∀**, **∧**, **∨**, **|**, **∈**.
- \`u.id_utilisateur = t.id_utilisateur\` est une **condition de jointure** (clé primaire = clé étrangère).
- Le calcul relationnel est **déclaratif** : il pose la question sans dire comment y répondre.`,
          definitions: [
            { term: "Calcul relationnel", definition: "La formulation d'une question avec les opérateurs logiques (∃, ∀, ∧, ∨, ∈) : un langage déclaratif." },
            { term: "Langage déclaratif", definition: "Un langage qui décrit le résultat voulu, sans dire comment l'obtenir." },
            { term: "Condition de jointure", definition: "Une égalité entre la clé primaire d'une table et la clé étrangère d'une autre, qui relie leurs lignes." },
          ],
          examples: `**Commander au restaurant.** « Je voudrais un plat sans viande et à moins de 3 000 F. » Vous **déclarez** ce que vous voulez, sans expliquer au cuisinier comment le préparer : c'est le calcul relationnel. La recette suivie en cuisine, étape par étape, c'est l'algèbre relationnelle.`,
          pitfalls: `- **Oublier la condition de jointure** : sans \`u.id_utilisateur = t.id_utilisateur\`, on obtiendrait les titres de toutes les playlists dès qu'une Alice existe.
- **Croire que le calcul relationnel dit comment calculer** : il ne fait que décrire le résultat.`,
          check: [
            one("c-calcul-1", "Que signifie le symbole ∃ ?", "Il existe", ["Pour tout", "Appartient à", "Et"], "∀ signifie « pour tout »."),
            one("c-calcul-2", "Le calcul relationnel est un langage :", "Déclaratif", ["Procédural", "Compilé", "Graphique"], "Il pose la question sans dire comment y répondre."),
            tf("c-calcul-3", "Toute question qui a un sens peut s'exprimer en calcul relationnel.", true, "C'est un résultat démontré par les logiciens."),
          ],
          exercises: [
            ex(
              "ex-calcul-1",
              "comprehension",
              "moyen",
              "Lire une expression",
              "Traduire une expression de calcul relationnel en langage courant.",
              `Traduisez en français : \`{ m.titre | m ∈ Morceau ∧ ∃c ∈ Contenir (c.id_playlist = 2 ∧ c.id_morceau = m.id_morceau) }\`. Quel est le résultat dans la base des playlists ?`,
              `« L'ensemble des titres des morceaux m de la table Morceau, tels qu'il existe une ligne c de Contenir avec la playlist 2 et le morceau m. » Autrement dit : **les titres des morceaux de la playlist 2** (Chill).

Résultat : **Imagine** et **Let it Be**.

\`\`\`sql-playlists
SELECT Morceau.titre
FROM Contenir
JOIN Morceau ON Contenir.id_morceau = Morceau.id_morceau
WHERE Contenir.id_playlist = 2;
\`\`\``,
            ),
          ],
        },
        {
          slug: ALGEBRE,
          title: "L'algèbre relationnelle et le SQL",
          summary: "Les opérations unaires (sélection, projection) et binaires (union, intersection, différence, produit, jointure), et leur traduction en SQL.",
          objectives: [
            "Appliquer la sélection σ et la projection π",
            "Connaître les opérations binaires de l'algèbre",
            "Composer des opérations pour répondre à une question",
            "Faire le lien entre l'algèbre et le SQL",
          ],
          durationMinutes: 20,
          sourcePages: "SQL 16-19",
          body: `Le **théorème de Codd** (1970) assure que toute question posée en calcul relationnel peut être traduite en **algèbre relationnelle** : les deux langages ont le **même pouvoir d'expression**.

L'algèbre relationnelle est un langage **procédural** : elle **décompose la requête en opérations élémentaires**. Conséquence pratique : si ces opérations sont programmées sous forme de fonctions, et qu'on peut les **composer** (comme on compose des fonctions en mathématiques), on a un moyen de **répondre** à la question.

On distingue deux familles d'opérations :

- les opérations **unaires**, qui portent sur **une seule table** ;
- les opérations **binaires**, qui combinent **deux tables**.

## Les opérations unaires

| Opération | Symbole | Rôle | Exemple |
| --- | --- | --- | --- |
| **Sélection** | σ (sigma) | garde uniquement les **lignes** qui vérifient une condition | σ id_playlist = 1 (Contenir) |
| **Projection** | π (pi) | garde uniquement certaines **colonnes** | π titre (Playlist) |

- σ id_playlist = 1 (Contenir) garde les lignes de Contenir dont id_playlist vaut 1 : les morceaux de la playlist 1.
- π titre (Playlist) garde uniquement la colonne titre de la table Playlist.

![Sélection et projection](illus:selection-projection)

## Les opérations binaires

| Opération | Symbole | Rôle |
| --- | --- | --- |
| **Union** | R₁ ∪ R₂ | réunit les n-uplets des deux tables, sans doublons |
| **Intersection** | R₁ ∩ R₂ | garde uniquement les n-uplets communs |
| **Différence** | R₁ − R₂ | garde les n-uplets de la 1re table absents de la 2e |
| **Produit cartésien** | R₁ × R₂ | associe chaque n-uplet de R₁ à chaque n-uplet de R₂ |
| **Jointure** | R₁ ⋈ R₁.A = R₂.B R₂ | combine les lignes selon une condition explicite ; = σ R₁.A = R₂.B (R₁ × R₂) |
| **Jointure naturelle** | R₁ ⋈ R₂ | jointure sur tous les attributs de même nom dans les deux tables |

Une jointure est donc un **produit cartésien suivi d'une sélection**.

## Répondre à la question

« Quel est l'ensemble des titres des playlists de l'utilisateur Alice ? » s'écrit :

\`\`\`text
π titre ( σ nom = 'Alice' ( Utilisateur ⋈ Playlist ) )
\`\`\`

![Les trois opérations composées (figure 15)](illus:algebre-composition)

**1. Utilisateur ⋈ Playlist** : la **jointure naturelle** sur la clé \`id_utilisateur\`. Chaque ligne de Playlist est combinée avec la ligne de Utilisateur qui a le même id_utilisateur :

| id_playlist | titre | id_utilisateur | nom |
| --- | --- | --- | --- |
| 1 | Rock | 1 | Alice |
| 2 | Chill | 1 | Alice |
| 3 | Jazz / Autres | 2 | Arnaud |
| 4 | Rock années 70 | 2 | Arnaud |

**2. σ nom = 'Alice' (…)** : la **sélection** ne garde que les lignes où le nom est Alice : Rock et Chill.

**3. π titre (…)** : la **projection** ne garde que la colonne titre : **Rock** et **Chill**.

Chaque étape s'exécute en SQL :

\`\`\`sql-playlists
SELECT * FROM Utilisateur NATURAL JOIN Playlist;
\`\`\`

\`\`\`sql-playlists
SELECT * FROM Utilisateur NATURAL JOIN Playlist WHERE nom = 'Alice';
\`\`\`

\`\`\`sql-playlists
SELECT titre FROM Utilisateur NATURAL JOIN Playlist WHERE nom = 'Alice';
\`\`\`

## La correspondance avec le SQL

Si chaque opération de l'algèbre est programmée dans le SGBD, il ne reste qu'à traduire la requête en **SQL**, qui fera appel à ces opérations. Le SQL est un langage **déclaratif**, tourné vers l'utilisateur. Il traduit les requêtes de l'algèbre relationnelle, et offre en plus des opérations très utiles qui n'en font pas partie : les **fonctions d'agrégation** (module 14).

| Algèbre | SQL |
| --- | --- |
| Projection π | \`SELECT colonnes\` |
| Sélection σ | \`WHERE condition\` |
| Jointure ⋈ | \`JOIN … ON …\` |
| Produit cartésien × | \`CROSS JOIN\` |
| Union ∪, intersection ∩, différence − | \`UNION\`, \`INTERSECT\`, \`EXCEPT\` |

Dans les modules suivants, vous apprendrez à **interroger** une base relationnelle : comprendre la syntaxe et la logique des requêtes SQL, filtrer, trier, regrouper et combiner des données de plusieurs tables.`,
          recap: `- L'algèbre relationnelle est **procédurale** : elle décompose la requête en opérations.
- Unaires : **sélection σ** (lignes), **projection π** (colonnes).
- Binaires : **∪**, **∩**, **−**, **produit cartésien ×**, **jointure ⋈** (un produit suivi d'une sélection).
- π titre(σ nom='Alice'(Utilisateur ⋈ Playlist)) = Rock, Chill.
- SQL : SELECT ↔ π, WHERE ↔ σ, JOIN ↔ ⋈.`,
          definitions: [
            { term: "Algèbre relationnelle", definition: "Un langage procédural qui décompose une requête en opérations élémentaires sur des tables." },
            { term: "Sélection (σ)", definition: "L'opération qui garde les lignes vérifiant une condition ; en SQL, WHERE." },
            { term: "Projection (π)", definition: "L'opération qui garde certaines colonnes ; en SQL, la liste après SELECT." },
            { term: "Produit cartésien (×)", definition: "L'opération qui associe chaque ligne d'une table à chaque ligne de l'autre." },
            { term: "Jointure (⋈)", definition: "Un produit cartésien suivi d'une sélection sur une condition de correspondance." },
          ],
          examples: `**Trier le courrier d'une entreprise.** La **sélection**, c'est mettre de côté les lettres adressées au service comptable (des lignes). La **projection**, c'est ne noter de chacune que l'expéditeur et la date (des colonnes). La **jointure**, c'est agrafer chaque lettre à la fiche du client correspondant.`,
          pitfalls: `- **Confondre sélection et projection** : σ choisit des lignes, π des colonnes. Attention : le mot SQL **SELECT** correspond à la **projection**, pas à la sélection.
- **Lire une composition de l'extérieur vers l'intérieur** : on commence par l'opération la plus intérieure.
- **Croire que la jointure naturelle est toujours sûre** : elle joint sur toutes les colonnes de même nom, même celles qui n'ont rien à voir.`,
          check: [
            one("c-algebre-1", "Quelle opération de l'algèbre garde uniquement certaines colonnes ?", "La projection π", ["La sélection σ", "L'union ∪", "Le produit cartésien ×"], "La sélection garde des lignes."),
            one("c-algebre-2", "À quelle clause SQL correspond la sélection σ ?", "WHERE", ["SELECT", "FROM", "ORDER BY"], "SELECT correspond à la projection."),
            tf("c-algebre-3", "Une jointure est un produit cartésien suivi d'une sélection.", true, "R₁ ⋈ R₂ = σ condition (R₁ × R₂).")
          ],
          exercises: [
            ex(
              "ex-algebre-1",
              "comprehension",
              "moyen",
              "Écrire une expression algébrique",
              "Composer sélection, projection et jointure.",
              `Écrivez en algèbre relationnelle : « les titres des morceaux de la playlist 3 ». Puis vérifiez avec la requête SQL ci-dessous.

\`\`\`sql-playlists
SELECT titre FROM Contenir NATURAL JOIN Morceau WHERE id_playlist = 3;
\`\`\``,
              `\`\`\`text
π titre ( σ id_playlist = 3 ( Contenir ⋈ Morceau ) )
\`\`\`

On joint Contenir et Morceau sur id_morceau, on sélectionne la playlist 3, puis on projette sur titre. Résultat : **Imagine** et **Take Five**.`,
            ),
            ex(
              "ex-algebre-2",
              "comprehension",
              "difficile",
              "Taille d'un produit cartésien",
              "Calculer le nombre de lignes d'un produit cartésien et d'une jointure.",
              `Utilisateur contient 2 lignes et Playlist 4 lignes. Combien de lignes contient Utilisateur × Playlist ? Et Utilisateur ⋈ Playlist ? Vérifiez avec les deux requêtes.

\`\`\`sql-playlists
SELECT * FROM Utilisateur CROSS JOIN Playlist;
\`\`\``,
              `- **Utilisateur × Playlist** : 2 × 4 = **8 lignes** (toutes les combinaisons, y compris les absurdes, comme Arnaud avec la playlist d'Alice).
- **Utilisateur ⋈ Playlist** : **4 lignes**, une par playlist, car chaque playlist n'a qu'un utilisateur. La sélection sur l'égalité des clés élimine les 4 combinaisons absurdes.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("du-langage-courant-au-sql", "Du langage courant au SQL", [
    at(CALCUL, "facile")(one("m11-q1", "Quels sont les trois langages équivalents qui mènent du langage courant au SQL ?", "Calcul relationnel, algèbre relationnelle, SQL", ["C, Pascal, SQL", "Merise, UML, SQL", "Pseudo-code, organigramme, SQL"], "Ils ont le même pouvoir d'expression.")),
    at(CALCUL, "moyen")(one("m11-q2", "Que signifie le symbole ∧ ?", "Et", ["Ou", "Il existe", "Pour tout"], "∨ signifie ou.")),
    at(ALGEBRE, "moyen")(one("m11-q3", "Que produit σ id_playlist = 1 (Contenir) ?", "Les lignes de Contenir dont id_playlist vaut 1", ["La colonne id_playlist", "Toutes les lignes sauf la première", "Le nombre de morceaux"], "La sélection garde des lignes.")),
    at(ALGEBRE, "moyen")(one("m11-q4", "Quelle opération réunit les n-uplets de deux tables sans doublons ?", "L'union ∪", ["L'intersection ∩", "La différence −", "La jointure ⋈"], "En SQL : UNION.")),
    at(ALGEBRE, "difficile")(one("m11-q5", "Combien de lignes contient le produit cartésien d'une table de 3 lignes et d'une table de 5 lignes ?", "15", ["8", "5", "3"], "Chaque ligne est associée à chaque ligne.")),
    at(ALGEBRE, "moyen")(tf("m11-q6", "L'algèbre relationnelle est un langage procédural.", true, "Elle décompose la requête en opérations élémentaires.")),
  ]),
  exam: moduleExam("du-langage-courant-au-sql", "Du langage courant au SQL", 11, [
    at(CALCUL, "moyen")(one("m11-e1", "Dans la formule { t.titre | t ∈ Playlist ∧ ∃u ∈ Utilisateur (…) }, que signifie | ?", "Tel que", ["Ou", "Divisé par", "Appartient à"], "« l'ensemble des t.titre tels que … ».")),
    at(CALCUL, "moyen")(one("m11-e2", "Dans u.id_utilisateur = t.id_utilisateur, que reconnaît-on ?", "Une condition de jointure entre une clé primaire et une clé étrangère", ["Une projection", "Une contrainte de domaine", "Une union"], "Elle relie les lignes des deux tables.")),
    at(CALCUL, "facile")(one("m11-e3", "Pourquoi le calcul relationnel ne suffit-il pas pour obtenir la réponse ?", "Il dit quoi chercher, mais pas comment l'obtenir", ["Il est trop lent", "Il ne connaît pas les tables", "Il ne gère pas les nombres"], "Il est déclaratif.")),
    at(ALGEBRE, "moyen")(one("m11-e4", "Que garantit le théorème de Codd ?", "Toute question du calcul relationnel peut se traduire en algèbre relationnelle", ["Toute table a une clé primaire", "SQL est plus rapide que l'algèbre", "Les jointures sont toujours possibles"], "Ils ont le même pouvoir d'expression.")),
    at(ALGEBRE, "facile")(one("m11-e5", "Que produit π titre (Playlist) ?", "La colonne titre de la table Playlist", ["La ligne de titre Rock", "Le nombre de titres", "Les titres en double"], "La projection garde des colonnes.")),
    at(ALGEBRE, "moyen")(one("m11-e6", "Que garde la différence R₁ − R₂ ?", "Les n-uplets de R₁ absents de R₂", ["Les n-uplets communs", "Tous les n-uplets", "Les n-uplets de R₂ absents de R₁"], "En SQL : EXCEPT.")),
    at(ALGEBRE, "difficile")(one("m11-e7", "Que donne π titre(σ nom='Alice'(Utilisateur ⋈ Playlist)) ?", "Rock et Chill", ["Rock et Rock années 70", "Jazz / Autres", "Alice"], "Les playlists 1 et 2 appartiennent à Alice.")),
    at(ALGEBRE, "moyen")(one("m11-e8", "Sur quels attributs se fait une jointure naturelle ?", "Sur tous les attributs de même nom dans les deux tables", ["Sur les clés primaires uniquement", "Sur aucun attribut", "Sur la première colonne"], "C'est ce qui la distingue d'une jointure avec condition explicite.")),
    at(ALGEBRE, "moyen")(many("m11-e9", "Quelles sont des opérations binaires de l'algèbre relationnelle ?", ["Le produit cartésien", "L'intersection", "La jointure"], ["La projection", "La sélection"], "Projection et sélection sont unaires.")),
    at(ALGEBRE, "difficile")(one("m11-e10", "Quel mot-clé SQL correspond à la projection π ?", "SELECT", ["WHERE", "PROJECT", "FROM"], "Attention au piège : SELECT n'est pas la sélection σ.")),
  ]),
};
