import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const EA = "modele-entite-association";
const CONVENTIONS = "conventions-merise-chen-uml";
const TABLES = "du-modele-conceptuel-aux-tables";
const LIAISON = "associations-plusieurs-a-plusieurs";

export const m15: SeedModule = {
  slug: "concevoir-une-base",
  title: "Concevoir une base : du modèle conceptuel aux tables",
  description:
    "Réfléchir avant de créer les tables : le modèle entité-association, les cardinalités selon les conventions Merise, Chen et UML, puis la traduction en tables, clés et tables de liaison.",
  objectives: [
    "Identifier les entités, les associations et leurs attributs",
    "Écrire et lire des cardinalités (Merise) et des multiplicités (UML)",
    "Reconnaître les associations 1 – 1, 1 – * et * – *",
    "Traduire un modèle conceptuel en tables avec clés et tables de liaison",
  ],
  illustration: "mcd-festival",
  coverImage: "bureau-plantes",
  chapters: [
    {
      slug: "modele-conceptuel",
      title: "Le modèle conceptuel de données",
      description: "Entités, associations et cardinalités.",
      lessons: [
        {
          slug: EA,
          title: "Le modèle entité-association",
          summary: "Les entités, les associations et les cardinalités de la base du festival.",
          objectives: [
            "Définir entité et association",
            "Lister les entités de la base du festival",
            "Lire une cardinalité (min, max)",
          ],
          durationMinutes: 12,
          sourcePages: "SQL 54",
          body: `Avant de créer une base dans un langage comme SQL, il est essentiel de **réfléchir à la structure logique** des informations à stocker.

Le **modèle conceptuel des données** (**MCD**), ou modèle **entité-association** (EA), représente de manière simple et visuelle les **objets du monde réel** (les **entités**) et les **liens** qui les unissent (les **associations**). Il a été inventé par l'informaticien américain d'origine taïwanaise **Peter Chen**. C'est lui qui a inspiré **Merise**, **UML** et presque toutes les méthodes actuelles de conception de bases de données.

Chaque **entité** correspond à un objet concret (un artiste, un concert, un spectateur), et chaque **association** exprime un lien entre ces objets (un artiste **participe** à un concert). Ce modèle est la **première étape** de la conception : il aide à comprendre les relations entre les données **avant** leur mise en œuvre technique.

## Les entités du festival

Une **entité** représente un objet ou une notion que l'on veut stocker dans la base.

| Entité | Description | Attributs |
| --- | --- | --- |
| Artiste | personne ou groupe qui se produit au festival | id_artiste, nom, style |
| Concert | événement organisé dans une ville, à une date | id_concert, date, ville |
| Spectateur | personne qui assiste à un concert | id_spectateur, nom, ville, âge |
| Identité | données administratives d'un artiste | id_identité, numéro_sécu |
| Participation | relation entre Artiste et Concert | cachet |
| Parrainage | relation entre spectateurs | auto-référence (id_parrain) |

## Associations et cardinalités

Une **association** relie deux entités (ou plus) par un **verbe** (ou un nom de relation) qui exprime le lien. Elle indique, avec les **cardinalités**, combien d'occurrences d'une entité peuvent être liées à une autre.

Les cardinalités se lisent de chaque côté du verbe, sous la forme **(min, max)** :

| Notation | Lecture |
| --- | --- |
| (1,1) | exactement un |
| (0,1) | zéro ou un (au plus un) |
| (1,n) | au moins un |
| (0,n) | zéro, un ou plusieurs |

![Un extrait du modèle entité-association du festival](illus:mcd-festival)

Le **minimum** dit si la participation est **obligatoire** (1) ou **facultative** (0) ; le **maximum** dit si elle est **unique** (1) ou **multiple** (n).`,
          recap: `- Le **MCD** (modèle **entité-association**) représente les **entités** et leurs **associations**, avant toute table. Il a été inventé par **Peter Chen**.
- Une **association** est un verbe qui relie des entités ; elle peut porter des attributs (le cachet de « participe »).
- Cardinalités **(min, max)** : (1,1), (0,1), (1,n), (0,n).`,
          definitions: [
            { term: "MCD", definition: "Modèle conceptuel des données : la représentation des entités et de leurs associations, indépendante du SGBD." },
            { term: "Entité", definition: "Un objet ou une notion du monde réel que l'on veut stocker : un artiste, un concert." },
            { term: "Association", definition: "Un lien entre entités, nommé par un verbe : un artiste participe à un concert." },
            { term: "Cardinalité", definition: "Le couple (min, max) qui indique combien de fois une entité participe à une association." },
          ],
          examples: `**Une bibliothèque.** Les entités : Livre, Lecteur. L'association : « emprunte ». Un lecteur emprunte 0 à 5 livres (0,5) ; un livre est emprunté par 0 ou 1 lecteur à un instant donné (0,1). Ces règles de gestion deviennent des cardinalités.`,
          pitfalls: `- **Commencer par les tables** sans réfléchir aux entités et aux associations : on oublie des liens ou on crée de la redondance.
- **Confondre entité et attribut** : la ville d'un concert est un attribut ; une ville avec son maire et sa population serait une entité.
- **Oublier le minimum** : (0,n) et (1,n) ne disent pas la même chose.`,
          check: [
            one("c-ea-1", "Qui a inventé le modèle entité-association ?", "Peter Chen", ["Edgar F. Codd", "Dennis Ritchie", "Tim Berners-Lee"], "Il a inspiré Merise et UML."),
            one("c-ea-2", "Que signifie la cardinalité (0,n) ?", "Zéro, un ou plusieurs", ["Exactement un", "Au moins un", "Au plus un"], "Le minimum 0 rend la participation facultative."),
            tf("c-ea-3", "Une association peut porter un attribut, comme le cachet de « participe ».", true, "Le cachet dépend à la fois de l'artiste et du concert."),
          ],
          exercises: [
            ex(
              "ex-ea-1",
              "situation",
              "moyen",
              "Le MCD d'une école",
              "Identifier entités, associations et cardinalités dans une situation.",
              `Une école : des étudiants s'inscrivent dans une filière ; chaque étudiant appartient à une seule filière ; une filière accueille au moins un étudiant ; des enseignants enseignent des modules ; un module est enseigné par un ou plusieurs enseignants ; un enseignant peut n'enseigner aucun module. Identifiez les entités, les associations et les cardinalités.`,
              `- **Entités** : Étudiant, Filière, Enseignant, Module.
- **Étudiant – (1,1) – s'inscrit – (1,n) – Filière** : un étudiant appartient à exactement une filière ; une filière accueille au moins un étudiant.
- **Enseignant – (0,n) – enseigne – (1,n) – Module** : un enseignant enseigne zéro, un ou plusieurs modules ; un module est enseigné par au moins un enseignant.`,
            ),
          ],
        },
        {
          slug: CONVENTIONS,
          title: "Les conventions Merise, Chen et UML",
          summary: "Les associations du festival, la lecture des cardinalités selon chaque convention, les multiplicités UML et les trois classes d'associations.",
          objectives: [
            "Lire une cardinalité en convention Merise",
            "Savoir que Chen et UML lisent les cardinalités dans l'autre sens",
            "Traduire des cardinalités en multiplicités UML",
            "Reconnaître les classes 1 – 1, 1 – * et * – *",
          ],
          durationMinutes: 18,
          sourcePages: "SQL 55-58",
          body: `## Les associations du festival

- **Artiste – Identité** : chaque artiste possède **exactement une** identité, et une identité est associée à **exactement un** artiste.
- **Ville – Concert** : un concert se déroule dans **une seule** ville (pas de tournée), mais une ville peut accueillir **plusieurs** concerts.
- **Artiste – Concert** (participation) : un artiste joue dans **0, un ou plusieurs** concerts, et un concert réunit **un ou plusieurs** artistes.
- **Spectateur – Spectateur** (parrainage) : un spectateur peut parrainer **0, un ou plusieurs** spectateurs, et un spectateur est le filleul d'**au plus un** spectateur.
- **Spectateur – Concert** (billets) : un spectateur assiste à **0, un ou plusieurs** concerts ; un concert reçoit **0, un ou plusieurs** spectateurs (il est annulé si personne n'y assiste). Un billet appartient à **exactement un** spectateur et donne droit à **exactement un** concert.

## La convention Merise

**Merise** est une méthode française apparue vers **1980**, développée à la demande du ministère de l'Industrie pour concevoir rigoureusement les systèmes d'information. Son nom signifie « **Méthode d'Étude et de Réalisation Informatique par les Sous-Ensembles** ». Elle reprend les idées de Chen en les adaptant ; c'est la convention classiquement enseignée en France.

En Merise, la cardinalité placée **près d'une entité** indique **combien de fois cette entité** participe à l'association :

- côté **Ville** : (0,n), une ville accueille 0, un ou plusieurs concerts ;
- côté **Concert** : (1,1), un concert se déroule dans une seule ville.

D'autres exemples, en Merise :

- un artiste participe à 0, un ou plusieurs concerts : **(0,n)** côté Artiste ;
- un concert reçoit un ou plusieurs artistes : **(1,n)** côté Concert ;
- un artiste a exactement une identité : **(1,1)** côté Artiste, et **(1,1)** côté Identité ;
- un spectateur assiste à 0, un ou plusieurs concerts : **(0,n)** côté Spectateur ; un concert accueille 0, un ou plusieurs spectateurs : **(0,n)** côté Concert ;
- un spectateur parraine 0, un ou plusieurs spectateurs : **(0,n)** ; il a au plus un parrain : **(0,1)**.

## La convention de Chen

La convention de **Chen** est plus internationale. Les cardinalités d'une entité se lisent **à partir des autres entités** de l'association : la cardinalité placée près d'une entité indique **combien de fois l'autre entité** peut participer à l'association.

- côté **Ville** : (1,1), un concert se déroule dans une seule ville ;
- côté **Concert** : (0,n), une ville peut accueillir 0, un ou plusieurs concerts.

Les cardinalités sont donc **inversées** par rapport à Merise. Dans la base, Bordeaux est reliée à plusieurs concerts (les concerts 2 et 8), et chaque concert est relié à une seule ville.

\`\`\`sql
SELECT id_concert, ville FROM Concert WHERE ville = 'Bordeaux';
\`\`\`

## La convention UML

**UML** (*Unified Modeling Language*), créé dans les années 1990, est un langage graphique unifié qui décrit tout système informatique, en particulier les logiciels orientés objet. Il hérite des idées de Chen, à travers des méthodes intermédiaires comme Merise : Chen a posé les bases des relations et des cardinalités, Merise les a formalisées pour les systèmes d'information, et UML les a intégrées dans un langage global de modélisation objet.

En UML, la convention de lecture est **identique à celle de Chen**. Les cardinalités sont remplacées par des **multiplicités**, et le verbe de l'association n'est pas obligatoire :

| Cardinalité | Multiplicité UML |
| --- | --- |
| (0,1) | 0..1 |
| (1,1) | 1 (ou rien) |
| (0,n) | 0..* ou * |
| (1,n) | 1..* |

![La même association selon les trois conventions](illus:cardinalites)

## Les trois classes d'associations

La plupart des associations sont **binaires** (deux entités) et appartiennent à l'une de ces trois classes :

- **1 – 1** (un-à-un) : Artiste – Identité ;
- **1 – \\*** ou **\\* – 1** (un-à-plusieurs) : Ville – Concert, Spectateur – Billet ;
- **\\* – \\*** (plusieurs-à-plusieurs) : Spectateur – Concert, Artiste – Concert.

![Les associations 1 – 1, 1 – * et * – *](illus:classes-associations)

L'auto-association **Spectateur – Spectateur** (le parrainage) est de type **1 – \\*** : un parrain a plusieurs filleuls, un filleul a au plus un parrain.`,
          recap: `- **Merise** (France, vers 1980) : la cardinalité près d'une entité dit combien de fois **cette entité** participe.
- **Chen** et **UML** : elle dit combien de fois **l'autre entité** participe (lecture inversée).
- Multiplicités UML : **0..1**, **1**, **0..\\*** (ou \\*), **1..\\***.
- Trois classes : **1 – 1**, **1 – \\***, **\\* – \\***.`,
          definitions: [
            { term: "Merise", definition: "Une méthode française de conception des systèmes d'information (vers 1980) : Méthode d'Étude et de Réalisation Informatique par les Sous-Ensembles." },
            { term: "UML", definition: "Unified Modeling Language : un langage graphique de modélisation des systèmes informatiques, créé dans les années 1990." },
            { term: "Multiplicité", definition: "L'équivalent UML d'une cardinalité : 0..1, 1, 0..*, 1..*." },
            { term: "Auto-association", definition: "Une association d'une entité avec elle-même, comme le parrainage entre spectateurs." },
          ],
          examples: `**Une mère et ses enfants.** En Merise, on écrit (0,n) côté Mère (une mère a zéro ou plusieurs enfants) et (1,1) côté Enfant (un enfant a exactement une mère). En UML, on lit dans l'autre sens : 1 près de Mère et 0..* près d'Enfant. Le monde décrit est le même.`,
          pitfalls: `- **Mélanger les conventions** dans un même schéma : la lecture devient fausse.
- **Oublier que UML se lit comme Chen** : les multiplicités sont placées à l'opposé des cardinalités Merise.
- **Croire qu'une association * – * peut s'implanter directement** en SQL : il faut une table de liaison (leçon 4).`,
          check: [
            one("c-conv-1", "En Merise, que signifie (1,1) côté Concert dans « Concert se déroule dans Ville » ?", "Un concert se déroule dans exactement une ville", ["Une ville accueille un seul concert", "Il y a un seul concert", "Une ville accueille au moins un concert"], "En Merise, on lit du côté de l'entité concernée."),
            one("c-conv-2", "Quelle multiplicité UML correspond à la cardinalité (0,n) ?", "0..*", ["1..*", "0..1", "1"], "Ou simplement *."),
            one("c-conv-3", "De quelle classe est l'association Artiste – Identité ?", "1 – 1", ["1 – *", "* – *", "0 – n"], "Un artiste a exactement une identité, et inversement."),
          ],
          exercises: [
            ex(
              "ex-conv-1",
              "comprehension",
              "moyen",
              "Traduire en UML",
              "Passer des cardinalités Merise aux multiplicités UML.",
              `En Merise : Spectateur (0,n) — achète — (1,1) Billet. Écrivez la même association en convention UML, et donnez sa classe.`,
              `En UML, on lit comme Chen : la multiplicité près d'une entité dit combien de fois **l'autre** participe.

- Près de **Spectateur** : **1** (un billet appartient à exactement un spectateur).
- Près de **Billet** : **0..\\*** (un spectateur achète zéro, un ou plusieurs billets).

C'est une association **1 – \\***.`,
            ),
          ],
        },
      ],
    },
    {
      slug: "modele-relationnel-sql",
      title: "Du modèle conceptuel au modèle relationnel",
      description: "Traduire entités et associations en tables et en clés.",
      lessons: [
        {
          slug: TABLES,
          title: "Des entités aux tables : associations 1 – 1 et 1 – *",
          summary: "Chaque entité devient une table ; une association 1 – 1 ou 1 – * devient une clé étrangère.",
          objectives: [
            "Traduire une entité en table",
            "Implanter une association 1 – 1",
            "Implanter une association 1 – * avec une clé étrangère du côté *",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 59-61",
          body: `Le modèle entité-association donne une vision claire des entités du monde réel et de leurs liens. Pour qu'un **SGBD** puisse l'exploiter, il faut le traduire en une forme opérationnelle : le **modèle relationnel**.

Ce modèle, utilisé par SQL, ne travaille plus avec des entités et des verbes, mais avec des **tables**, des **colonnes** et des **contraintes** :

- chaque **entité** devient une **table** ;
- chaque **association** se traduit par une **clé** ou une **table de liaison** ;
- les **cardinalités** sont mises en œuvre par les **contraintes d'intégrité** du SGBD.

## De l'entité à la table

Chaque entité est représentée par une **table**, qui porte le nom du type d'entité (ou parfois par un simple attribut d'une table). Voilà pourquoi les noms de tables sont au **singulier** (Artiste, et non Artistes) : une table correspond à un **type d'entité**, plus qu'à un ensemble d'instances.

## De la cardinalité à la structure

Passer du modèle EA au modèle SQL, c'est changer de **niveau d'abstraction**. Les cardinalités (1,1), (0,1), (1,n), (0,n) décrivent des contraintes logiques ; en SQL, on ne parle plus de verbes ni de minimum et maximum, mais de la façon dont les liens sont **mis en œuvre** : des **clés** avec leurs contraintes (obligatoires ou facultatives), ou des **tables associatives**.

## La classe 1 – 1

L'association **Artiste – Identité**, de type (1,1) – (1,1) en Merise, est un lien **exclusif** : aucune identité sans artiste, aucun artiste sans identité.

En SQL, on l'implante avec une **clé primaire** d'un côté et une **clé étrangère** de l'autre. Dans la base, la clé primaire est du côté d'Artiste et la clé étrangère du côté d'Identite (l'inverse aurait été possible). La clé étrangère \`id_artiste\` de Identite est déclarée **UNIQUE** : un artiste ne peut avoir qu'une identité.

\`\`\`sql
SELECT a.id_artiste, a.nom, i.id_identite, i.numero_secu
FROM Artiste a
JOIN Identite i ON a.id_artiste = i.id_artiste;
\`\`\`

:::info
Dans la base reconstituée, seuls les 5 premiers artistes ont une identité enregistrée : les données ne respectent pas entièrement la règle « aucun artiste sans identité ». Le SGBD ne peut pas l'imposer avec une simple clé étrangère : il faudrait une contrainte supplémentaire.
:::

## La classe 1 – *

L'association **Spectateur – Billet**, de type (0,n) – (1,1) en Merise, s'implante avec une **clé étrangère du côté « \\* »**, dans **Billet**.

Mettre une clé étrangère dans Spectateur est **impossible** : il faudrait y ranger **plusieurs valeurs** dans une même cellule (tous les billets d'un spectateur), ce qui violerait la règle des **valeurs atomiques**.

\`\`\`sql
SELECT s.nom, b.id_billet, b.id_concert, b.prix
FROM Spectateur s
JOIN Billet b ON s.id_spectateur = b.id_spectateur
ORDER BY s.nom;
\`\`\`

C'est le **cas standard**, et une solution **flexible** : un spectateur peut avoir 0, 1 ou plusieurs billets, et les billets ont leurs propres attributs (prix, id_concert).

On peut aussi réaliser une association 1 – * **dans une seule table**, si la relation est très contrainte. C'est le cas de **Ville – Concert** : la ville est un simple **attribut** de la table Concert. Mais cette implantation n'offre **aucune flexibilité** : impossible de décrire une ville (sa région, sa capacité…) ou de lui ajouter des attributs.`,
          recap: `- Entité → **table** (nom au singulier) ; association → **clé** ou **table de liaison** ; cardinalités → **contraintes**.
- **1 – 1** : clé primaire d'un côté, clé étrangère (UNIQUE) de l'autre.
- **1 – \\*** : la clé étrangère va **du côté « \\* »** (dans Billet, pas dans Spectateur).
- Une association très simple peut devenir un **attribut** (la ville dans Concert), au prix de la flexibilité.`,
          definitions: [
            { term: "Modèle relationnel", definition: "La mise en œuvre technique du modèle conceptuel : des tables, des colonnes et des contraintes." },
            { term: "Valeur atomique", definition: "Une seule valeur par cellule : on ne range jamais une liste dans une case." },
            { term: "UNIQUE", definition: "La contrainte qui interdit deux fois la même valeur dans une colonne, sans en faire une clé primaire." },
          ],
          examples: `**Un client et ses factures.** Un client a plusieurs factures, une facture appartient à un seul client : 1 – *. On met le numéro du client **sur chaque facture** (la clé étrangère du côté *), et non la liste des factures sur la fiche du client, qui n'aurait jamais assez de place.`,
          pitfalls: `- **Mettre la clé étrangère du côté « 1 »** dans une association 1 – * : il faudrait plusieurs valeurs par cellule.
- **Oublier UNIQUE** sur la clé étrangère d'une association 1 – 1 : elle devient une 1 – *.
- **Nommer les tables au pluriel** : la convention est le singulier, le point de vue du type d'entité.`,
          check: [
            one("c-tables15-1", "Dans une association 1 – *, de quel côté place-t-on la clé étrangère ?", "Du côté « * »", ["Du côté « 1 »", "Des deux côtés", "Dans une table séparée obligatoirement"], "Sinon une cellule devrait contenir plusieurs valeurs."),
            one("c-tables15-2", "Pourquoi les noms de tables sont-ils au singulier ?", "Une table représente un type d'entité", ["C'est une règle de SQL", "Pour gagner de la place", "Parce qu'une table n'a qu'une ligne"], "Artiste, et non Artistes."),
            tf("c-tables15-3", "Dans la base, la ville est un attribut de la table Concert.", true, "Une implantation simple, mais peu flexible."),
          ],
          exercises: [
            ex(
              "ex-tables15-1",
              "situation",
              "moyen",
              "Traduire un petit MCD",
              "Transformer des entités et une association 1 – * en tables.",
              `MCD : Filière (id_filiere, nom) — (1,n) accueille (1,1) — Étudiant (id_etudiant, nom, prenom). Écrivez les schémas de relation, en indiquant les clés primaires et étrangères.`,
              `\`\`\`text
Filiere(id_filiere, nom)                         clé primaire : id_filiere
Etudiant(id_etudiant, nom, prenom, id_filiere)   clé primaire : id_etudiant
                                                 clé étrangère : id_filiere → Filiere
\`\`\`

L'association est **1 – \\*** (une filière, plusieurs étudiants) : la clé étrangère va du côté « \\* », dans Etudiant. Le minimum 1 côté Étudiant se traduit par \`id_filiere NOT NULL\`.`,
            ),
          ],
        },
        {
          slug: LIAISON,
          title: "Les associations plusieurs-à-plusieurs et la table de liaison",
          summary: "Une association * – * n'existe pas en SQL : on la décompose en deux associations 1 – * grâce à une table de liaison.",
          objectives: [
            "Expliquer pourquoi une association * – * ne s'implante pas directement",
            "Créer une table de liaison",
            "Décomposer une association * – * en deux associations 1 – *",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 61-63",
          body: `Intéressons-nous à la classe **\\* – \\***, avec l'association **Spectateur – Concert** : plusieurs spectateurs peuvent assister à plusieurs concerts, et inversement.

Il faudrait pour cela que la clé d'une des tables puisse enregistrer **plusieurs valeurs** dans une même cellule, ou qu'une clé primaire contienne des **doublons** : c'est contradictoire avec la nature des clés primaires, qui ne contiennent que des valeurs **uniques**.

:::correction
Le support annonce l'association « Artiste – Concert », puis traite les spectateurs et les billets. Les deux associations sont bien de type \\* – \\* : **Spectateur – Concert** est implantée par la table de liaison **Billet**, et **Artiste – Concert** par la table de liaison **Participation**.
:::

## La table de liaison

La solution est une **table de liaison** (ou table associative), ici **Billet**. On ne touche pas aux clés primaires de Spectateur et de Concert : elles sont référencées par **deux clés étrangères** de la table Billet. Comme ce ne sont pas des clés primaires, ces clés étrangères **peuvent se répéter**.

![Une table de liaison décompose une association * – * (figure 51)](illus:table-liaison)

L'association \\* – \\* est ainsi **décomposée en deux associations 1 – \\*** :

- **côté Spectateur** : un spectateur peut avoir **plusieurs billets**, et un billet appartient à **exactement un** spectateur ;
- **côté Concert** : un concert peut être lié à **plusieurs billets**, et un billet ne donne droit qu'à **un seul** concert.

Dans la base, le spectateur 1 (Alice) est lié à plusieurs concerts (1 et 6), et le concert 9 à plusieurs spectateurs (4 et 8) :

\`\`\`sql
SELECT id_billet, id_spectateur, id_concert
FROM Billet
WHERE id_spectateur = 1 OR id_concert = 9;
\`\`\`

La table de liaison peut porter ses **propres attributs** : le **prix** d'un billet ne dépend ni du spectateur seul, ni du concert seul. De même, Participation porte le **cachet** d'un artiste pour un concert.

\`\`\`sql
SELECT s.nom, c.ville, c.date, b.prix
FROM Spectateur s
JOIN Billet b ON s.id_spectateur = b.id_spectateur
JOIN Concert c ON c.id_concert = b.id_concert
ORDER BY s.nom, c.date;
\`\`\`

:::info
En conclusion : une association de type \\* – \\* **ne peut pas être représentée directement** dans une base relationnelle. Elle est décomposée en **deux associations 1 – \\*** grâce à une **table d'association**, qui contient les **clés étrangères** des deux entités principales.
:::

![Le schéma relationnel complet du festival](illus:schema-festival)`,
          recap: `- Une association **\\* – \\*** ne s'implante pas directement : une cellule ne contient qu'une valeur, une clé primaire est unique.
- On crée une **table de liaison** (Billet, Participation) qui contient les **deux clés étrangères**.
- L'association \\* – \\* devient **deux associations 1 – \\***.
- La table de liaison porte les attributs de l'association : prix, cachet.`,
          definitions: [
            { term: "Table de liaison", definition: "Une table qui implante une association * – * : elle contient les clés étrangères des deux tables reliées." },
            { term: "Association plusieurs-à-plusieurs", definition: "Une association * – * : chaque occurrence de chaque entité peut être liée à plusieurs occurrences de l'autre." },
            { term: "Décomposition", definition: "Le remplacement d'une association * – * par deux associations 1 – * autour d'une table de liaison." },
          ],
          examples: `**Des étudiants et des cours.** Un étudiant suit plusieurs cours, un cours accueille plusieurs étudiants. La table de liaison **Inscription(id_etudiant, id_cours, note)** contient une ligne par inscription, et la note y trouve naturellement sa place : elle dépend à la fois de l'étudiant et du cours.`,
          pitfalls: `- **Mettre une liste d'identifiants dans une cellule** (« 1, 6 ») pour éviter la table de liaison : les données ne sont plus atomiques et ne peuvent plus être jointes.
- **Placer l'attribut de l'association dans la mauvaise table** : le prix d'un billet ne va ni dans Spectateur ni dans Concert.
- **Oublier une des deux clés étrangères** de la table de liaison.`,
          check: [
            one("c-liaison-1", "Comment implante-t-on une association * – * en SQL ?", "Avec une table de liaison qui contient deux clés étrangères", ["Avec une clé étrangère dans chaque table", "Avec une seule clé primaire composite dans l'une des tables", "C'est impossible"], "On la décompose en deux associations 1 – *."),
            one("c-liaison-2", "Quelle table de liaison implante l'association Artiste – Concert ?", "Participation", ["Billet", "Identite", "Spectateur"], "Elle porte le cachet."),
            tf("c-liaison-3", "Les clés étrangères d'une table de liaison peuvent contenir des valeurs répétées.", true, "Un spectateur peut avoir plusieurs billets."),
          ],
          exercises: [
            ex(
              "ex-liaison-1",
              "situation",
              "difficile",
              "Une table de liaison pour une médiathèque",
              "Concevoir une table de liaison et ses attributs.",
              `Dans une médiathèque, un lecteur emprunte plusieurs livres au fil du temps, et un livre est emprunté par plusieurs lecteurs. On veut connaître la date d'emprunt et la date de retour. Proposez les tables, avec leurs clés.`,
              `\`\`\`text
Lecteur(id_lecteur, nom, prenom)                              clé primaire : id_lecteur
Livre(id_livre, titre, auteur)                                clé primaire : id_livre
Emprunt(id_emprunt, id_lecteur, id_livre, date_emprunt, date_retour)
                                                              clé primaire : id_emprunt
                                                              clés étrangères : id_lecteur → Lecteur, id_livre → Livre
\`\`\`

L'association \\* – \\* est décomposée par la table de liaison **Emprunt**, qui porte les dates. On ajoute un identifiant id_emprunt, car un même lecteur peut emprunter le même livre plusieurs fois : le couple (id_lecteur, id_livre) ne serait pas unique.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("concevoir-une-base", "Concevoir une base", [
    at(EA, "facile")(one("m15-q1", "Que signifie MCD ?", "Modèle conceptuel des données", ["Méthode de conception distribuée", "Modèle de calcul des données", "Module de contrôle des disques"], "C'est le modèle entité-association.")),
    at(EA, "moyen")(one("m15-q2", "Que signifie la cardinalité (1,n) ?", "Au moins un", ["Exactement un", "Zéro ou un", "Zéro, un ou plusieurs"], "Minimum 1, maximum plusieurs.")),
    at(CONVENTIONS, "moyen")(one("m15-q3", "Quelle convention est classiquement enseignée en France ?", "Merise", ["Chen", "UML", "SQL"], "Une méthode française des années 1980.")),
    at(CONVENTIONS, "moyen")(one("m15-q4", "Quelle multiplicité UML correspond à (1,n) ?", "1..*", ["0..*", "1", "0..1"], "Au moins un.")),
    at(TABLES, "moyen")(one("m15-q5", "Dans l'association Spectateur – Billet, où se trouve la clé étrangère ?", "Dans Billet", ["Dans Spectateur", "Dans les deux tables", "Dans une table de liaison"], "Du côté « * ».")),
    at(LIAISON, "moyen")(one("m15-q6", "Que devient une association * – * en SQL ?", "Deux associations 1 – * autour d'une table de liaison", ["Une seule table", "Deux clés primaires", "Une association 1 – 1"], "La table de liaison contient les deux clés étrangères.")),
    at(LIAISON, "facile")(tf("m15-q7", "Le prix d'un billet est un attribut de la table de liaison Billet.", true, "Il dépend du spectateur et du concert.")),
  ]),
  exam: moduleExam("concevoir-une-base", "Concevoir une base", 15, [
    at(EA, "facile")(one("m15-e1", "Qu'est-ce qu'une entité ?", "Un objet ou une notion du monde réel que l'on veut stocker", ["Une colonne", "Une requête", "Un verbe qui relie deux objets"], "Un artiste, un concert, un spectateur.")),
    at(EA, "moyen")(one("m15-e2", "Qu'indique le minimum d'une cardinalité ?", "Si la participation est obligatoire (1) ou facultative (0)", ["Le nombre de colonnes", "Le nombre de tables", "Si la participation est unique ou multiple"], "Le maximum dit si elle est unique ou multiple.")),
    at(CONVENTIONS, "difficile")(one("m15-e3", "En convention Chen, que signifie (1,1) côté Ville dans « Concert se déroule dans Ville » ?", "Un concert se déroule dans une seule ville", ["Une ville accueille un seul concert", "Il n'y a qu'une ville", "Une ville accueille au moins un concert"], "Chen lit les cardinalités à partir de l'autre entité.")),
    at(CONVENTIONS, "moyen")(one("m15-e4", "Que signifie le nom Merise ?", "Méthode d'Étude et de Réalisation Informatique par les Sous-Ensembles", ["Modèle Entité-Relation Informatique Standard Européen", "Méthode des Relations Informatiques en SQL", "Ce n'est pas un acronyme"], "Une méthode française vers 1980.")),
    at(CONVENTIONS, "moyen")(one("m15-e5", "De quelle classe est l'auto-association de parrainage ?", "1 – *", ["1 – 1", "* – *", "0 – 0"], "Un parrain a plusieurs filleuls, un filleul au plus un parrain.")),
    at(CONVENTIONS, "moyen")(many("m15-e6", "Quelles associations du festival sont de type * – * ?", ["Spectateur – Concert", "Artiste – Concert"], ["Artiste – Identité", "Ville – Concert"], "Artiste – Identité est 1 – 1, Ville – Concert est 1 – *.")),
    at(TABLES, "moyen")(one("m15-e7", "Pourquoi ne peut-on pas mettre la clé étrangère des billets dans la table Spectateur ?", "Il faudrait plusieurs valeurs dans une même cellule", ["Parce que Spectateur n'a pas de clé primaire", "Parce que SQL l'interdit pour les nombres", "Parce que les billets n'ont pas d'identifiant"], "Les valeurs doivent être atomiques.")),
    at(TABLES, "difficile")(one("m15-e8", "Comment garantir qu'un artiste n'a qu'une seule identité ?", "En déclarant UNIQUE la clé étrangère id_artiste de Identite", ["En supprimant la clé étrangère", "En ajoutant une table de liaison", "En utilisant ORDER BY"], "Sans UNIQUE, l'association deviendrait 1 – *.")),
    at(LIAISON, "moyen")(one("m15-e9", "Dans la base, à quels concerts la spectatrice 1 (Alice) a-t-elle des billets ?", "Aux concerts 1 et 6", ["Aux concerts 9 et 10", "Au concert 1 seulement", "Aux concerts 2 et 8"], "Deux billets : la relation est * – *.")),
    at(LIAISON, "difficile")(one("m15-e10", "Pourquoi ajouter un identifiant id_emprunt dans une table Emprunt(id_lecteur, id_livre, date) ?", "Parce qu'un lecteur peut emprunter le même livre plusieurs fois", ["Parce qu'une table de liaison n'a jamais de clé composite", "Pour trier les emprunts", "Parce que id_livre n'est pas unique dans Livre"], "Le couple (id_lecteur, id_livre) ne serait pas unique.")),
  ]),
};
