import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const SGBD = "bases-de-donnees-et-sgbd";
const POURQUOI = "pourquoi-un-sgbd";
const TABLES = "tables-attributs-et-schemas";
const CLES = "cles-primaires-et-etrangeres";
const CONTRAINTES = "contraintes-d-integrite";

export const m10: SeedModule = {
  slug: "bases-de-donnees-relationnelles",
  title: "Bases de données et modèle relationnel",
  description:
    "Pourquoi et comment stocker des données : bases de données et SGBD, structure arborescente ou relationnelle, tables, attributs, clés primaires et étrangères, contraintes d'intégrité et schéma relationnel.",
  objectives: [
    "Définir une base de données et un SGBD, et citer ses exigences",
    "Comparer stockage arborescent et stockage relationnel",
    "Décrire une table : attributs, n-uplets, domaine, degré, schéma",
    "Choisir une clé primaire et relier des tables par des clés étrangères",
    "Connaître les contraintes d'intégrité",
  ],
  illustration: "relationnel-playlists",
  coverImage: "salle-serveurs",
  chapters: [
    {
      slug: "introduction-bases-de-donnees",
      title: "Introduction aux bases de données",
      description: "Bases de données, SGBD et notion de requête.",
      lessons: [
        {
          slug: SGBD,
          title: "Bases de données et SGBD",
          summary: "Pourquoi les bases de données, ce qu'est un SGBD, ce qu'on attend de lui et comment il est organisé.",
          objectives: [
            "Définir une base de données et un SGBD",
            "Citer les exigences d'un SGBD",
            "Décrire les trois niveaux d'abstraction d'un SGBD",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 4-5",
          body: `Depuis toujours, les sociétés humaines conservent des informations : archives de l'état civil, fichiers clients, inventaires, emplois du temps… Aujourd'hui, la quantité de données dépasse largement les capacités humaines : chaque école, entreprise ou site web manipule des milliers d'enregistrements. Il faut un moyen de les **stocker**, de les **organiser** et de les **retrouver efficacement**.

Prenons l'exemple d'un **festival de musique**. Des artistes participent à des concerts ; chaque concert a lieu dans une ville, à une date donnée ; des spectateurs achètent des billets. Il faut pouvoir répondre rapidement à des questions comme :

- « Quels artistes jouent au Zénith de Lyon en juillet ? »
- « Combien de billets ont été vendus pour le concert du 14 juillet ? »
- « Quels sont les concerts d'artistes français ? »

Ces questions demandent de retrouver des informations dans des **données structurées** : c'est le rôle d'une **base de données relationnelle**. Ce festival servira d'exemple tout au long de cette partie du cours.

## Les SGBD

Une **base de données** est un ensemble structuré de **tables**. Un **SGBD** (**Système de Gestion de Bases de Données**) est le **logiciel** qui permet de **stocker** les données, de les **interroger** avec un langage standardisé, et de garantir leur **cohérence** et leur **sécurité**.

Un SGBD répond à un cahier des charges précis :

- **Performance** : certaines bases sont immenses et très sollicitées ; stockage et requêtes doivent être optimisés pour répondre le plus vite possible.
- **Sûreté** : on ne peut pas perdre un dossier médical, un casier judiciaire ou un compte en banque. Les données sont stockées plusieurs fois, à des endroits et sur des supports différents (disques durs, bandes magnétiques…), et le système sait **reprendre après une panne**.
- **Accès à distance** : on doit interroger et mettre à jour les données d'où que l'on soit dans le monde ; le stockage s'inscrit dans un **service réseau**.
- **Simplicité** : formuler une requête ne doit pas demander d'écrire un programme. D'où un **langage standardisé** de très haut niveau, le **SQL** (*Structured Query Language*), et des **interfaces graphiques** (GUI, *Graphical User Interface*).
- **Transactions** : lors d'un virement, le compte crédité ne doit pas l'être si le compte débité ne l'a pas été. Sur un site marchand, si plusieurs personnes achètent en même temps le dernier article, il ne doit pas être vendu deux fois : le SGBD gère la **concurrence d'accès**.

La solution la plus courante est une base de données relationnelle, gérée par un SGBD, dans un modèle réseau **client/serveur**. Par exemple :

- **SQLite** : léger, utilisé dans les petits projets et en apprentissage ;
- **PostgreSQL**, **MySQL** : libres et puissants ;
- **Oracle**, **SQL Server** : utilisés dans les grandes entreprises.

## L'architecture d'un SGBD

Les SGBD sont des logiciels très complexes. On y distingue trois niveaux d'abstraction :

![Les trois niveaux d'un SGBD (figure 1)](illus:sgbd-niveaux)

- Au **niveau physique**, le SGBD gère la façon dont les données sont stockées sur les disques (mémoire permanente) et en RAM (mémoire volatile), pour les meilleures performances. Il y a un compromis : en gros, plus la lecture est rapide, plus l'écriture est lente.
- Au **niveau logique**, l'**administrateur** conçoit et gère la base : l'organisation des tables, les relations et les requêtes, en SQL.
- Au **niveau utilisateur**, l'accès est limité à des **vues** : chacun ne voit que la partie des données qui le concerne, le plus souvent à travers une interface web.

Sur un site de billetterie, le spectateur ne voit que ses billets : il n'a accès qu'à une **vue** de la base, sans pouvoir modifier les prix ni les dates. Aucun utilisateur ne sait comment les données sont réellement stockées.`,
          recap: `- Une **base de données** est un ensemble structuré de **tables** ; le **SGBD** est le logiciel qui la gère.
- Exigences d'un SGBD : **performance**, **sûreté** (copies, reprise sur panne), **accès réseau**, **simplicité** (SQL, interfaces), **transactions** (concurrence d'accès).
- Exemples : SQLite, PostgreSQL, MySQL, Oracle, SQL Server.
- Trois niveaux : **physique** (stockage), **logique** (administrateur, SQL), **utilisateur** (vues).`,
          definitions: [
            { term: "Base de données", definition: "Un ensemble structuré de tables qui contient des données organisées." },
            { term: "SGBD", definition: "Système de Gestion de Bases de Données : le logiciel qui stocke, interroge et protège les données." },
            { term: "SQL", definition: "Structured Query Language : le langage standardisé pour interroger et manipuler une base relationnelle." },
            { term: "Transaction", definition: "Un ensemble d'opérations qui doivent toutes réussir, ou toutes être annulées, comme un virement." },
            { term: "Vue", definition: "La partie de la base visible par un utilisateur donné." },
          ],
          examples: `**Une banque en ligne.** Vous consultez votre solde (une **vue** : vous ne voyez que vos comptes), faites un virement (une **transaction** : débit et crédit, ou rien du tout), au même moment que des milliers d'autres clients (**concurrence d'accès**). Derrière, les données sont copiées dans plusieurs centres (**sûreté**).`,
          pitfalls: `- **Confondre la base et le SGBD.** La base contient les données ; le SGBD est le logiciel qui les gère.
- **Croire que SQL est un SGBD.** SQL est un langage ; MySQL ou SQLite sont des SGBD qui le comprennent.
- **Penser que l'utilisateur voit toute la base.** Il n'en voit qu'une vue.`,
          check: [
            one("c-sgbd-1", "Que signifie SGBD ?", "Système de Gestion de Bases de Données", ["Système Général de Bureautique Distribuée", "Serveur de Gestion des Bases de Disques", "Structure Globale de Bases de Données"], "C'est le logiciel qui gère la base."),
            one("c-sgbd-2", "Lequel de ces SGBD est léger et utilisé en apprentissage ?", "SQLite", ["Oracle", "SQL Server", "Windows"], "SQLite est aussi utilisé dans ce cours."),
            tf("c-sgbd-3", "Lors d'un virement, le SGBD doit garantir que le crédit n'a pas lieu si le débit a échoué.", true, "C'est la gestion des transactions."),
          ],
          exercises: [
            ex(
              "ex-sgbd-1",
              "situation",
              "moyen",
              "Les exigences d'un SGBD en situation",
              "Relier chaque situation à une exigence d'un SGBD.",
              `Pour chaque situation, indiquez l'exigence du SGBD concernée :
1. Un serveur tombe en panne, mais aucune donnée n'est perdue.
2. Deux clients achètent en même temps la dernière place d'un concert.
3. Un professeur consulte les notes depuis chez lui.
4. Une secrétaire cherche un élève sans écrire de programme.`,
              `1. **Sûreté** : données copiées et reprise sur panne.
2. **Transactions** : gestion de la concurrence d'accès, la place n'est vendue qu'une fois.
3. **Accès à distance** : le SGBD est un service réseau.
4. **Simplicité** : une interface graphique ou une requête SQL suffit.`,
            ),
          ],
        },
        {
          slug: POURQUOI,
          title: "Pourquoi un SGBD ? Arbres et tables",
          summary: "Les limites des listes et des fichiers, le stockage arborescent, le modèle relationnel de Codd, et une première requête.",
          objectives: [
            "Expliquer pourquoi des listes ou des fichiers ne suffisent pas",
            "Repérer la redondance d'un stockage arborescent",
            "Comprendre le principe du modèle relationnel",
            "Lire une première requête SELECT",
          ],
          durationMinutes: 18,
          sourcePages: "SQL 5-8",
          body: `## Pourquoi ne pas tout ranger dans un programme ?

Pourquoi ne pas simplement stocker les données dans des **listes**, avec un langage comme Python ? Premier problème : Python est trop lent. Prenons un langage rapide, comme le C. Nouveau problème : parcourir une séquence prend un temps **O(n)**, proportionnel au nombre de données : trop lent pour des données volumineuses et très sollicitées. Utilisons alors des structures (des **arbres** spécialisés) qui permettent une recherche **dichotomique** en **O(log n)**.

Encore un problème : quelle que soit la structure, elle n'existe **qu'en RAM**, et disparaît à l'extinction de la machine. Il faut écrire les données sur le **disque**, dans des **fichiers**.

![Mémoire volatile et mémoire permanente (figure 2)](illus:ram-disque)

On pourrait stocker les données dans un tableur ou un fichier **.csv**. D'ailleurs, systèmes de fichiers et SGBD reposent sur les mêmes structures (des arbres). Mais les données deviennent **redondantes**, les recherches sont **lentes** et limitées à des cas simples, et des **incohérences** apparaissent facilement entre les fichiers.

## Stockage arborescent

Stockons les playlists des utilisateurs d'un site d'écoute de musique. À un utilisateur correspondent plusieurs playlists, à chaque playlist plusieurs titres :

![Une structure arborescente, centrée sur les utilisateurs (figure 3)](illus:arbre-playlists)

On remarque que :

- les titres « Imagine » et « Highway to Hell » apparaissent **plusieurs fois** ;
- si le titre d'un morceau change, il faut le modifier **partout** ;
- pour savoir dans combien de playlists apparaît un morceau, il faut **parcourir tout l'arbre** ;
- l'organisation est simple par utilisateur, mais pas par morceau.

C'est le principe des bases **non relationnelles** utilisées pour le **Big Data** : chaque branche de l'arbre est autonome (le sous-arbre d'un utilisateur contient tout ce qui le concerne), ce qui évite de croiser des données, impossible en pratique quand elles sont trop volumineuses. L'inconvénient : on perd énormément de place, car les données sont **redondantes**. Si deux versions d'un même titre diffèrent, la base devient **incohérente** et les réponses ne sont plus fiables.

## Le modèle relationnel

Le **modèle relationnel**, inventé par **Edgar F. Codd en 1970**, sépare les informations dans plusieurs **tables**, reliées entre elles par des relations logiques, et interrogeables avec le langage standardisé **SQL**.

Les données y sont **atomisées** : chaque donnée élémentaire est stockée **une seule fois**. Les tables sont indépendantes et liées par des **clés étrangères**. Une clé étrangère est un « **pont** » entre deux tables : elle relie une ligne d'une table à la ligne correspondante d'une autre.

![La structure relationnelle des playlists (figure 4)](illus:relationnel-playlists)

- La clé étrangère \`id_utilisateur\` de la table **Playlist** la relie à la table **Utilisateur**.
- Les clés étrangères \`id_playlist\` et \`id_morceau\` de la table **Contenir** la relient aux tables **Playlist** et **Morceau**.

Les tables sont toutes au **même niveau** : il n'y a plus de hiérarchie. Chaque donnée n'étant stockée qu'une fois, la base reste **cohérente** et économise la mémoire. Le prix à payer : il faut **croiser les données** (les **jointures**, module 13) pour répondre aux questions, ce qui devient rédhibitoire quand les données sont gigantesques.

## La notion de requête

Une **requête** est une **question posée à la base**. Elle permet de lire les données, de les filtrer, de les trier ou de les regrouper. On distingue :

- la **lecture** des données, avec la commande **SELECT** ;
- la **modification** des données, avec **INSERT**, **UPDATE** et **DELETE**.

Ce cours traite de la **lecture des données**. Par exemple, pour connaître le titre du morceau dont \`id_morceau\` vaut 3 :

\`\`\`sql-playlists
SELECT titre FROM Morceau WHERE id_morceau = 3;
\`\`\`

Les attributs affichés sont ceux qui suivent **SELECT**. Le résultat est une table d'une colonne, \`titre\`, avec la valeur « Imagine ». On peut demander plusieurs attributs :

\`\`\`sql-playlists
SELECT titre, id_utilisateur FROM Playlist WHERE id_playlist = 2;
\`\`\`

Résultat : « Chill » et l'utilisateur 1. Cliquez sur **Exécuter** pour lancer ces requêtes sur la vraie base.

:::correction
Le support annonce « le morceau dont id_morceau est 2 », mais sa requête teste \`id_morceau=3\` et obtient « Imagine ». Le morceau 3 est bien « Imagine » ; le morceau 2 est « Smoke on the Water ».
:::

![Essayez : la base des playlists](widget:sql-playlists)`,
          recap: `- Listes en RAM : lentes et **volatiles** ; fichiers : **redondance**, lenteur, **incohérences**.
- Le stockage **arborescent** (Big Data) répète les données ; le modèle **relationnel** (Codd, 1970) les stocke **une seule fois**.
- Les tables sont reliées par des **clés étrangères**, des « ponts » entre tables.
- Une **requête** est une question posée à la base : \`SELECT\` pour lire.`,
          definitions: [
            { term: "Redondance", definition: "La répétition d'une même donnée à plusieurs endroits, source de gaspillage et d'incohérences." },
            { term: "Modèle relationnel", definition: "Le modèle inventé par Codd en 1970 : des tables indépendantes, reliées par des clés, interrogées en SQL." },
            { term: "Atomiser les données", definition: "Découper les informations pour que chaque donnée élémentaire ne soit stockée qu'une fois." },
            { term: "Requête", definition: "Une question posée à la base pour lire, filtrer, trier ou regrouper des données." },
            { term: "Incohérence", definition: "Une situation où deux copies d'une même donnée ont des valeurs différentes." },
          ],
          examples: `**Le répertoire d'une classe.** Si l'adresse de l'école est recopiée sur la fiche de chaque élève, un déménagement oblige à corriger 40 fiches, et une seule oubliée suffit à créer une incohérence. Avec une table École séparée, on corrige l'adresse **une seule fois**.`,
          pitfalls: `- **Recopier une information** dans plusieurs tables « pour aller plus vite » : c'est la porte ouverte aux incohérences.
- **Croire qu'un tableur est une base de données relationnelle** : il ne gère ni clés, ni contraintes, ni transactions.
- **Oublier que le modèle relationnel a un coût** : il faut croiser les tables pour répondre.`,
          check: [
            one("c-pourquoi-1", "Qui a inventé le modèle relationnel, et en quelle année ?", "Edgar F. Codd, en 1970", ["Peter Chen, en 1976", "Tim Berners-Lee, en 1989", "Dennis Ritchie, en 1972"], "Codd l'a proposé en 1970."),
            one("c-pourquoi-2", "Quel est le principal défaut du stockage arborescent des playlists ?", "Les mêmes titres sont stockés plusieurs fois", ["Il est impossible à lire", "Il ne contient pas les utilisateurs", "Il est trop lent à écrire"], "C'est la redondance."),
            one("c-pourquoi-3", "Quelle commande SQL lit des données ?", "SELECT", ["INSERT", "UPDATE", "DELETE"], "Les trois autres modifient les données."),
          ],
          exercises: [
            ex(
              "ex-pourquoi-1",
              "manipulation",
              "facile",
              "Vos premières requêtes",
              "Exécuter et modifier une requête SELECT simple.",
              `Dans le bac à sable de la base des playlists :
1. Affichez le titre du morceau numéro 5.
2. Affichez toutes les playlists (\`SELECT * FROM Playlist;\`).
3. Affichez le nom de l'utilisateur numéro 2.`,
              `\`\`\`sql-playlists
SELECT titre FROM Morceau WHERE id_morceau = 5;
\`\`\`

Résultat : « Take Five ».

\`\`\`sql-playlists
SELECT * FROM Playlist;
\`\`\`

Résultat : les 4 playlists (Rock, Chill, Jazz / Autres, Rock années 70).

\`\`\`sql-playlists
SELECT nom FROM Utilisateur WHERE id_utilisateur = 2;
\`\`\`

Résultat : « Arnaud ».`,
            ),
          ],
        },
      ],
    },
    {
      slug: "modele-relationnel",
      title: "Le modèle relationnel",
      description: "Tables, clés et contraintes.",
      lessons: [
        {
          slug: TABLES,
          title: "Tables, attributs et schémas",
          summary: "Relation, n-uplet, attribut, domaine, degré, schéma de relation ; les règles de stockage.",
          objectives: [
            "Nommer les éléments d'une table",
            "Écrire le schéma d'une relation",
            "Appliquer les règles de stockage",
          ],
          durationMinutes: 14,
          sourcePages: "SQL 9-10",
          body: `Dans une base relationnelle, les informations sont regroupées dans des **tables**, appelées aussi **relations** (d'où le nom de base de données relationnelle). Les **lignes** sont appelées **n-uplets** (*tuples*) ou **enregistrements** ; les **colonnes** sont associées à des **attributs**.

![Une table et son vocabulaire (figure 5)](illus:anatomie-table)

Chaque table représente un **type d'entité** du monde réel : une catégorie d'objets qui partagent les mêmes caractéristiques. Le type-entité définit la **structure** de la table (ses colonnes). La table **Playlist** représente le type-entité « Playlist », défini par les attributs \`id_playlist\`, \`titre\` et \`id_utilisateur\`.

Chaque **ligne** correspond à une **entité** : une occurrence concrète de ce type, une playlist particulière. « Rock », « Chill », « Jazz / Autres » et « Rock années 70 » sont des entités du type-entité « Playlist ».

- Le **domaine** d'un attribut est l'**ensemble des valeurs** qu'il peut prendre, fini ou infini. Le domaine de \`titre\` est celui des chaînes de caractères ; celui de \`id_utilisateur\`, les entiers.
- Le **degré** d'une relation est son **nombre d'attributs** : 3 pour Playlist.

On représente une table par son nom, suivi de ses attributs entre parenthèses. C'est le **schéma de la relation** :

\`\`\`text
Playlist(id_playlist : Entier, titre : Chaîne, id_utilisateur : Entier)
\`\`\`

Le **schéma relationnel** est l'ensemble des schémas de relation d'une base. Les relations ont des attributs en commun, qui relient toutes les données entre elles.

## Les règles de stockage

1. On **atomise** les données autant que possible, pour rendre le stockage indépendant de la formulation des requêtes : pas de hiérarchie entre les données.
2. **Aucune donnée n'est stockée plusieurs fois inutilement** : chaque ligne est unique, et on évite au maximum la redondance partielle d'une ligne à l'autre.
3. **Aucune donnée ne résulte d'un calcul** qu'on pourrait faire au moment de la requête : si l'on connaît toutes les notes d'un élève, il est inutile de stocker sa moyenne.

**Exemple.** On pourrait économiser la table Contenir en ajoutant un \`id_morceau\` dans la table Playlist. Mais alors la playlist « Rock » apparaîtrait **deux fois** (une fois par morceau) : on viole la règle d'atomisation (une ligne = une entité unique), et \`id_playlist\` n'est plus unique. On revient à un stockage semi-hiérarchique, redondant et fragile.

En créant la relation séparée \`Contenir(id_playlist, id_morceau)\`, on isole la relation elle-même : « **cette playlist contient ce morceau** ».

\`\`\`sql-playlists
SELECT * FROM Contenir;
\`\`\``,
          recap: `- Table = **relation** ; ligne = **n-uplet** (enregistrement, entité) ; colonne = **attribut**.
- **Domaine** : les valeurs possibles d'un attribut ; **degré** : le nombre d'attributs.
- **Schéma de relation** : \`Playlist(id_playlist, titre, id_utilisateur)\`.
- Règles : **atomiser**, **pas de redondance**, **pas de donnée calculable**.`,
          definitions: [
            { term: "Relation", definition: "Une table d'une base de données relationnelle." },
            { term: "N-uplet", definition: "Une ligne d'une table, aussi appelée enregistrement ou tuple : une entité." },
            { term: "Attribut", definition: "Une colonne d'une table : une caractéristique des entités." },
            { term: "Domaine", definition: "L'ensemble des valeurs que peut prendre un attribut." },
            { term: "Degré", definition: "Le nombre d'attributs d'une relation." },
            { term: "Schéma de relation", definition: "Le nom d'une table suivi de ses attributs : Playlist(id_playlist, titre, id_utilisateur)." },
          ],
          examples: `**Un registre d'état civil.** Chaque ligne est une personne (un n-uplet), chaque colonne une information (nom, prénom, date de naissance : des attributs). La date de naissance a pour domaine les dates valides ; l'âge, lui, ne se stocke pas : il se calcule.`,
          pitfalls: `- **Stocker une valeur calculable** comme une moyenne ou un âge : elle devient fausse dès que les données changent.
- **Mettre plusieurs valeurs dans une case** (« Rock, Chill ») : les données ne sont plus atomiques.
- **Confondre degré et nombre de lignes** : le degré compte les colonnes.`,
          check: [
            one("c-tables-1", "Comment appelle-t-on une ligne d'une table ?", "Un n-uplet (ou enregistrement)", ["Un attribut", "Un domaine", "Un schéma"], "Les colonnes sont les attributs."),
            one("c-tables-2", "Quel est le degré de la relation Playlist(id_playlist, titre, id_utilisateur) ?", "3", ["4", "1", "2"], "Trois attributs."),
            tf("c-tables-3", "Il est conseillé de stocker la moyenne d'un élève à côté de ses notes.", false, "Une donnée calculable ne se stocke pas."),
          ],
          exercises: [
            ex(
              "ex-tables-1",
              "comprehension",
              "moyen",
              "Écrire des schémas de relation",
              "Décrire des tables par leur schéma, avec les domaines.",
              `Écrivez le schéma de relation, avec les domaines, de la table Artiste du festival (identifiant, nom, pays, style) et de la table Concert (identifiant, date, lieu, ville). Quel est le degré de chacune ?`,
              `\`\`\`text
Artiste(id_artiste : Entier, nom : Chaîne, pays : Chaîne, style : Chaîne)
Concert(id_concert : Entier, date : Date, lieu : Chaîne, ville : Chaîne)
\`\`\`

Les deux tables sont de **degré 4**.`,
            ),
          ],
        },
        {
          slug: CLES,
          title: "Clés primaires et clés étrangères",
          summary: "Identifier chaque ligne avec une clé primaire, relier les tables avec des clés étrangères, clés composites et secondaires.",
          objectives: [
            "Choisir une clé primaire valide",
            "Relier deux tables par une clé étrangère",
            "Reconnaître une clé primaire composite",
            "Distinguer clé primaire et clé secondaire (candidate)",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 11-12",
          body: `## La clé primaire

Chaque enregistrement de chaque table doit pouvoir être **identifié de façon unique**, sinon les réponses aux requêtes seraient ambiguës. On définit donc pour chaque table une **clé primaire** : un attribut (ou un ensemble d'attributs) qui identifie un enregistrement. Il y a **une seule clé primaire par table**, et dans le modèle relationnel, **elle existe toujours**.

Pour être clé primaire, un attribut doit :

- être **obligatoirement renseigné** : la valeur spéciale **NULL** n'est pas autorisée ;
- avoir une valeur **unique** dans la table.

Par convention, on **souligne** la clé primaire dans le schéma : dans Playlist(id_playlist, titre, id_utilisateur), c'est \`id_playlist\` qui est souligné.

## Les clés étrangères

Pour que les tables soient logiquement reliées, il faut qu'au moins un attribut d'une table corresponde à un attribut d'une autre, afin de pouvoir **croiser les données**. Ce lien est une **clé étrangère** : elle **référence la clé primaire d'une autre table**. Elle ne sert **pas** à identifier une ligne de sa propre table.

![Une clé étrangère référence une clé primaire (figure 8)](illus:cles)

Les tables Playlist et Utilisateur sont reliées par l'attribut \`id_utilisateur\` : c'est la **clé primaire** de Utilisateur et une **clé étrangère** de Playlist. Par convention, on la souligne **en pointillés** :

\`\`\`text
Playlist(id_playlist, titre, id_utilisateur)   id_playlist souligné ; id_utilisateur en pointillés
Utilisateur(id_utilisateur, nom)               id_utilisateur souligné
\`\`\`

Une table peut avoir **plusieurs** clés étrangères, comme la table Contenir.

## La clé primaire composite

Une clé primaire peut être **simple** (un attribut) ou **composite** (plusieurs attributs). Dans \`Etudiant(Nom, Prenom, Date_naissance, Adresse, Nom_ville)\`, choisir \`Nom\` comme clé n'est pas judicieux : deux étudiants peuvent porter le même nom. On peut choisir le **doublet (Nom, Prenom)** : c'est une **clé primaire composite**.

Dans la table **Contenir** :

- \`id_playlist\` est une clé étrangère vers \`Playlist(id_playlist)\` ;
- \`id_morceau\` est une clé étrangère vers \`Morceau(id_morceau)\` ;
- le couple **(id_playlist, id_morceau)** est une **clé primaire composite** : (1, 1), (1, 2), (3, 3)… sont tous uniques.

En pratique, pour éviter tout risque de doublon, on ajoute souvent un attribut **identifiant** (un grand entier) comme clé primaire : c'est l'origine des numéros de sécurité sociale, de l'identifiant national étudiant (**INE**), des plaques d'immatriculation… : \`Etudiant(INE, Nom, Prenom, Date_naissance, Adresse, Nom_ville)\`.

## Les clés secondaires

D'autres attributs (ou groupes d'attributs) uniques et toujours renseignés pourraient identifier une ligne : ce sont des **clés secondaires**, ou **clés candidates**, potentiellement éligibles pour devenir clé primaire.

| id_utilisateur | nom | email |
| --- | --- | --- |
| 1 | Alice | alice@mail.com |
| 2 | Arnaud | arnaud@mail.com |

\`id_utilisateur\` et \`email\` sont uniques pour chaque utilisateur. Si l'on choisit \`id_utilisateur\` comme clé primaire, \`email\` devient une **clé secondaire**.`,
          recap: `- La **clé primaire** identifie chaque ligne : **unique** et **jamais NULL** ; une seule par table ; soulignée.
- La **clé étrangère** référence la clé primaire d'une autre table ; soulignée en pointillés.
- Une clé **composite** est formée de plusieurs attributs : (id_playlist, id_morceau).
- Une **clé secondaire** (candidate) pourrait servir de clé primaire mais n'a pas été choisie.`,
          definitions: [
            { term: "Clé primaire", definition: "L'attribut (ou les attributs) qui identifie chaque ligne : valeur unique et jamais NULL." },
            { term: "Clé étrangère", definition: "Un attribut qui référence la clé primaire d'une autre table, pour relier les tables." },
            { term: "Clé composite", definition: "Une clé formée de plusieurs attributs, comme le couple (id_playlist, id_morceau)." },
            { term: "Clé secondaire (candidate)", definition: "Un attribut unique et toujours renseigné qui aurait pu être choisi comme clé primaire." },
            { term: "NULL", definition: "La valeur spéciale qui signifie « inconnue » ou « non renseignée »." },
          ],
          examples: `**Le numéro de carte d'étudiant.** Deux étudiants peuvent s'appeler Mohamed Benali, mais ils n'ont jamais le même numéro de carte : c'est une clé primaire. Sur la fiche d'inscription à un examen, ce numéro renvoie à l'étudiant : c'est une clé étrangère.`,
          pitfalls: `- **Choisir le nom comme clé primaire** : des homonymes existent.
- **Laisser une clé primaire vide** : NULL est interdit.
- **Croire qu'une clé étrangère doit être unique dans sa table** : un utilisateur peut avoir plusieurs playlists, donc \`id_utilisateur\` se répète dans Playlist.`,
          check: [
            many("c-cles-1", "Quelles conditions une clé primaire doit-elle respecter ?", ["Être unique dans la table", "Ne jamais être NULL"], ["Être une chaîne de caractères", "Apparaître dans plusieurs tables"], "Unique et obligatoirement renseignée."),
            one("c-cles-2", "Dans la table Contenir, quelle est la clé primaire ?", "Le couple (id_playlist, id_morceau)", ["id_playlist seul", "id_morceau seul", "Il n'y en a pas"], "C'est une clé primaire composite."),
            tf("c-cles-3", "Une table peut avoir plusieurs clés étrangères.", true, "Contenir en a deux."),
          ],
          exercises: [
            ex(
              "ex-cles-1",
              "identification",
              "moyen",
              "Repérer les clés du festival",
              "Identifier les clés primaires et étrangères d'un schéma.",
              `Dans la base du festival, \`Participation(id_artiste, id_concert, cachet)\` indique quel artiste joue dans quel concert et pour quel cachet. Quelle est sa clé primaire ? Quelles sont ses clés étrangères ? Vérifiez en exécutant la requête ci-dessous.

\`\`\`sql
SELECT * FROM Participation WHERE id_artiste = 8;
\`\`\``,
              `- **Clé primaire** : le couple **(id_artiste, id_concert)**, une clé composite : un artiste ne participe qu'une fois à un concert donné.
- **Clés étrangères** : \`id_artiste\` (vers Artiste) et \`id_concert\` (vers Concert).

La requête montre que l'artiste 8 (David Guetta) apparaît **deux fois** : \`id_artiste\` seul n'est donc pas unique, mais le couple l'est.`,
            ),
          ],
        },
        {
          slug: CONTRAINTES,
          title: "Contraintes d'intégrité et schéma relationnel",
          summary: "Contrainte référentielle, schéma relationnel d'une base, contraintes de domaine, d'unicité et de table, types SQL.",
          objectives: [
            "Expliquer la contrainte référentielle",
            "Lire un schéma relationnel",
            "Citer les quatre types de contraintes d'intégrité",
            "Connaître les principaux types de données SQL",
          ],
          durationMinutes: 16,
          sourcePages: "SQL 13-15",
          body: `## La contrainte référentielle

Dans la base des playlists, on ne doit pas pouvoir créer une playlist pour un **utilisateur qui n'existe pas** : une commande SQL qui le tente doit provoquer une erreur.

Une **contrainte référentielle** est une règle imposée par la base pour garantir la **cohérence entre des tables reliées par une clé étrangère** : la clé étrangère correspond **toujours à une clé primaire existante**. Ici : « chaque valeur de \`id_utilisateur\` dans Playlist doit exister dans la table Utilisateur ».

Essayez d'ajouter une playlist pour l'utilisateur 9, qui n'existe pas :

\`\`\`sql-playlists-erreur
INSERT INTO Playlist VALUES (5, 'Rap', 9);
\`\`\`

Le SGBD refuse : la contrainte référentielle est violée. Avec l'utilisateur 1, l'insertion est acceptée.

## Le schéma relationnel d'une base

Le graphe formé par les schémas de relation et leurs contraintes référentielles (représentées par des **flèches**) est le **schéma relationnel de la base**. Sa représentation n'est pas unique, et des flèches se croisent parfois, mais il montre d'un coup d'œil les liens logiques entre les tables. Voici celui de la base du festival, utilisée dans la suite du cours :

![Le schéma relationnel de festival.db (figure 16)](illus:schema-festival)

## Les contraintes d'intégrité

Les **contraintes d'intégrité** sont les règles imposées par la base pour garantir la **cohérence** et la **validité** des données :

| Contrainte | Elle garantit que… | Exemple |
| --- | --- | --- |
| **de domaine** | chaque valeur respecte un type ou une condition | un âge est positif |
| **d'unicité** | deux lignes ne sont pas identiques | deux utilisateurs n'ont pas le même id_utilisateur |
| **référentielle** | les liens entre tables sont cohérents | pas de playlist pour un utilisateur inexistant |
| **de table** (d'ensemble) | une combinaison de colonnes respecte une condition | une salle n'accueille pas deux cours au même horaire |

## Les contraintes de domaine

La notion de **domaine** réunit le **type** (comme les types des variables en programmation), le **domaine de définition** des mathématiques et éventuellement un **format**. Si l'attribut \`titre\` est de type TEXT, une insertion d'une valeur d'un autre type est refusée.

Quelques types SQL (la liste complète dépend du SGBD) :

- les **chaînes de caractères** : \`CHAR(n)\` (taille fixe n) ou \`VARCHAR(n)\` (taille au plus n), notées entre **quotes simples** : \`'Savigny'\` ;
- les **entiers** : \`INT\` et ses dérivés (\`SMALLINT\`, \`BIGINT\`…) ;
- les **réels** : \`FLOAT\` et ses dérivés (\`DOUBLE\`…) ;
- les **dates** : des chaînes au format particulier, par exemple \`'2023-10-23'\` (le format dépend du SGBD).

On peut aussi imposer :

- un **intervalle** de valeurs correctes (une date comprise entre deux limites) ;
- une **liste finie** de valeurs (\`'M'\` ou \`'Mme'\`), fréquent dans un formulaire web ;
- une contrainte de **non-nullité** (\`NOT NULL\`) : l'attribut doit obligatoirement avoir une valeur, par exemple le titre d'une playlist ;
- une **valeur par défaut**, utilisée si on ne précise rien lors de l'insertion.

Dans la base du festival, \`nom\` est déclaré \`NOT NULL\` dans les tables Artiste et Spectateur : essayez d'insérer un artiste sans nom.

\`\`\`sql-erreur
INSERT INTO Artiste (id_artiste, pays, style) VALUES (13, 'Togo', 'afrobeat');
\`\`\`

:::info
Dans le bac à sable, les modifications ne touchent qu'une copie de la base, dans votre navigateur. Le bouton « Réinitialiser la base » rétablit les données d'origine.
:::`,
          recap: `- **Contrainte référentielle** : une clé étrangère désigne toujours une clé primaire existante.
- Le **schéma relationnel** : les tables et leurs liens (flèches de la clé étrangère vers la clé primaire).
- Quatre contraintes d'intégrité : **domaine**, **unicité**, **référentielle**, **de table**.
- Types SQL : \`CHAR(n)\`, \`VARCHAR(n)\`, \`INT\`, \`FLOAT\`, dates ; contraintes \`NOT NULL\`, valeur par défaut, intervalle, liste.`,
          definitions: [
            { term: "Contrainte d'intégrité", definition: "Une règle imposée par la base pour garantir la cohérence et la validité des données." },
            { term: "Contrainte référentielle", definition: "La règle qui impose qu'une clé étrangère désigne une clé primaire existante." },
            { term: "Schéma relationnel", definition: "L'ensemble des schémas de relation d'une base et de leurs liens, représenté par un graphe." },
            { term: "NOT NULL", definition: "La contrainte qui interdit de laisser une colonne vide." },
            { term: "VARCHAR(n)", definition: "Le type SQL des chaînes de caractères de longueur au plus n." },
          ],
          examples: `**Un formulaire d'inscription en ligne.** Le champ « Civilité » propose une liste (M, Mme) : contrainte de domaine. L'adresse email ne peut servir qu'une fois : contrainte d'unicité. Le champ « Nom » est obligatoire : NOT NULL. Le pays choisi doit exister dans la liste des pays : contrainte référentielle.`,
          pitfalls: `- **Écrire une chaîne entre guillemets doubles** : en SQL, les chaînes s'écrivent entre **quotes simples**.
- **Supprimer une ligne référencée** sans prévoir les conséquences : les clés étrangères qui la désignent deviennent orphelines (d'où ON DELETE CASCADE ou SET NULL).
- **Confondre unicité et non-nullité** : une clé primaire exige les deux.`,
          check: [
            one("c-contr-1", "Quelle contrainte empêche d'ajouter une playlist pour un utilisateur inexistant ?", "La contrainte référentielle", ["La contrainte de domaine", "La contrainte d'unicité", "La valeur par défaut"], "La clé étrangère doit désigner une clé primaire existante."),
            one("c-contr-2", "Comment écrit-on une chaîne de caractères en SQL ?", "Entre quotes simples : 'Savigny'", ["Entre guillemets doubles", "Entre crochets", "Sans délimiteur"], "Les guillemets doubles servent à d'autres usages selon les SGBD."),
            tf("c-contr-3", "« Un âge doit être positif » est une contrainte de domaine.", true, "Elle porte sur une valeur individuelle."),
          ],
          exercises: [
            ex(
              "ex-contr-1",
              "classement",
              "moyen",
              "Classer des contraintes",
              "Reconnaître les quatre types de contraintes d'intégrité.",
              `Classez chaque règle : domaine, unicité, référentielle ou de table.
1. Le prix d'un billet est supérieur à 0.
2. Deux billets n'ont pas le même id_billet.
3. Un billet concerne un concert qui existe.
4. Un artiste ne joue pas deux concerts le même jour.
5. Le style d'un artiste est 'pop', 'rap', 'rock' ou 'electro'.`,
              `1. **Domaine** (une valeur individuelle).
2. **Unicité**.
3. **Référentielle** (id_concert doit exister dans Concert).
4. **De table** (une combinaison de colonnes : artiste et date).
5. **Domaine** (une liste finie de valeurs).`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("bases-de-donnees-relationnelles", "Bases de données et modèle relationnel", [
    at(SGBD, "facile")(one("m10-q1", "Quel langage standardisé permet d'interroger une base relationnelle ?", "SQL", ["HTML", "C", "Python"], "Structured Query Language.")),
    at(SGBD, "moyen")(one("m10-q2", "À quel niveau de l'architecture d'un SGBD l'administrateur conçoit-il les tables ?", "Le niveau logique", ["Le niveau physique", "Le niveau utilisateur", "Le niveau réseau"], "En SQL.")),
    at(POURQUOI, "moyen")(one("m10-q3", "Pourquoi des données rangées seulement en RAM ne suffisent-elles pas ?", "Elles disparaissent à l'extinction de la machine", ["Elles sont trop lentes à lire", "Elles sont redondantes", "Elles ne sont pas en binaire"], "La RAM est volatile.")),
    at(TABLES, "facile")(one("m10-q4", "Comment appelle-t-on une colonne d'une table ?", "Un attribut", ["Un n-uplet", "Une relation", "Un domaine"], "Les lignes sont des n-uplets.")),
    at(CLES, "moyen")(one("m10-q5", "Pourquoi le nom d'un étudiant est-il une mauvaise clé primaire ?", "Deux étudiants peuvent avoir le même nom", ["Il est trop long", "C'est une chaîne de caractères", "Il peut changer d'orthographe"], "La clé primaire doit être unique.")),
    at(CLES, "moyen")(tf("m10-q6", "Une clé étrangère référence la clé primaire d'une autre table.", true, "C'est le « pont » entre deux tables.")),
    at(CONTRAINTES, "moyen")(one("m10-q7", "Que garantit la contrainte NOT NULL ?", "Que la colonne a toujours une valeur", ["Que la valeur est unique", "Que la valeur est positive", "Que la valeur existe dans une autre table"], "Elle interdit de laisser la colonne vide.")),
  ]),
  exam: moduleExam("bases-de-donnees-relationnelles", "Bases de données et modèle relationnel", 10, [
    at(SGBD, "facile")(one("m10-e1", "Qu'est-ce qu'un SGBD ?", "Le logiciel qui stocke, interroge et protège une base de données", ["Un langage de programmation", "Une table de données", "Un disque dur"], "Système de Gestion de Bases de Données.")),
    at(SGBD, "moyen")(one("m10-e2", "Quelle exigence d'un SGBD empêche qu'un même objet soit vendu deux fois ?", "La gestion des transactions et de la concurrence d'accès", ["La sûreté du stockage", "L'accès à distance", "La simplicité des requêtes"], "Plusieurs personnes peuvent acheter en même temps.")),
    at(POURQUOI, "moyen")(one("m10-e3", "Quel est l'avantage principal du modèle relationnel sur le stockage arborescent ?", "Chaque donnée n'est stockée qu'une seule fois", ["Il n'a jamais besoin de croiser les données", "Il est adapté aux données gigantesques", "Il n'utilise pas de clés"], "La base reste cohérente.")),
    at(POURQUOI, "difficile")(one("m10-e4", "Pourquoi les bases non relationnelles sont-elles utilisées pour le Big Data ?", "Chaque branche est autonome : on évite de croiser des données trop volumineuses", ["Elles évitent toute redondance", "Elles sont plus cohérentes", "Elles utilisent le langage SQL"], "Le croisement de données gigantesques prend trop de temps.")),
    at(POURQUOI, "moyen")(one("m10-e5", "Quel titre renvoie SELECT titre FROM Morceau WHERE id_morceau = 3; dans la base des playlists ?", "Imagine", ["Smoke on the Water", "Take Five", "Let it Be"], "Le morceau 3 est Imagine.")),
    at(TABLES, "moyen")(one("m10-e6", "Que désigne le domaine d'un attribut ?", "L'ensemble des valeurs qu'il peut prendre", ["Le nom de sa table", "Son nombre de lignes", "Sa position dans la table"], "Par exemple, les entiers pour id_utilisateur.")),
    at(TABLES, "difficile")(one("m10-e7", "Pourquoi ne pas ajouter un id_morceau dans la table Playlist au lieu de créer Contenir ?", "Chaque playlist serait répétée et id_playlist ne serait plus unique", ["Parce que SQL l'interdit", "Parce qu'une table ne peut avoir que deux colonnes", "Parce que les morceaux n'ont pas d'identifiant"], "On reviendrait à un stockage redondant.")),
    at(CLES, "moyen")(one("m10-e8", "Comment représente-t-on une clé étrangère dans un schéma de relation ?", "Soulignée en pointillés", ["Soulignée d'un trait plein", "En gras", "Entre crochets"], "La clé primaire est soulignée d'un trait plein.")),
    at(CLES, "moyen")(one("m10-e9", "Si id_utilisateur est la clé primaire, comment appelle-t-on email, qui est aussi unique ?", "Une clé secondaire (candidate)", ["Une clé étrangère", "Une clé composite", "Un domaine"], "Elle aurait pu être choisie comme clé primaire.")),
    at(CONTRAINTES, "moyen")(one("m10-e10", "« Une salle ne peut pas accueillir deux cours au même horaire » est une contrainte :", "De table", ["De domaine", "D'unicité", "Référentielle"], "Elle porte sur une combinaison de colonnes.")),
    at(CONTRAINTES, "difficile")(one("m10-e11", "Que fait le SGBD si l'on insère une playlist pour un utilisateur inexistant ?", "Il refuse l'insertion", ["Il crée l'utilisateur", "Il insère la playlist avec un id_utilisateur NULL", "Il ignore la clé étrangère"], "La contrainte référentielle est violée.")),
  ]),
};
