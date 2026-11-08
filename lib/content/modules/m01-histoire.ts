import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const INFO = "qu-est-ce-que-l-informatique";
const DATES = "grandes-dates-informatique";
const ALGO = "histoire-algorithmique";

export const m01: SeedModule = {
  slug: "histoire-informatique-algorithmique",
  title: "Histoire de l'informatique et de l'algorithmique",
  description:
    "D'où viennent l'informatique et les algorithmes : les cinq générations d'ordinateurs, les grandes dates, d'Al Khwarizmi à l'intelligence artificielle générative.",
  objectives: [
    "Définir l'informatique et l'origine de ce mot",
    "Situer les cinq générations d'ordinateurs et leur innovation majeure",
    "Associer les grandes inventions à leurs auteurs",
    "Connaître l'origine du mot algorithme et la définition retenue dans ce cours",
  ],
  illustration: "generations",
  coverImage: "bibliotheque",
  chapters: [
    {
      slug: "naissance-informatique",
      title: "La naissance de l'informatique",
      description: "Le mot, les générations de machines et les dates qui ont marqué l'histoire.",
      lessons: [
        {
          slug: INFO,
          title: "Qu'est-ce que l'informatique ?",
          summary: "L'origine du mot, et les cinq générations d'ordinateurs, des tubes à vide à l'IA générative.",
          objectives: [
            "Expliquer l'origine du mot informatique",
            "Citer les cinq générations d'ordinateurs et leur innovation",
            "Situer les chatbots et les grands modèles de langage dans cette histoire",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 5-6",
          body: `> « L'informatique est une science qui se nourrit de la logique, de l'algorithmique et de la programmation. » (Philippe Dreyfus)

Le mot **informatique** est formé à partir de deux mots : **information** et **automatique**. Il désigne le **traitement automatique de l'information**. En anglais, on parle de *computer science* ou de *data processing*.

Le mot est né en **Allemagne en 1957** (*Informatik*), avant d'être repris en France. Il y a été employé pour la première fois en **1962** par **Philippe Dreyfus** (1945-2018), ancien directeur du Centre national de calcul électronique de Bull, pour son entreprise, la Société d'Informatique Appliquée (SIA).

Depuis ses débuts, l'informatique a profondément changé : ses principes de base, ses langages de programmation et son matériel. On distingue dans la littérature **cinq générations** d'ordinateurs, chacune marquée par une innovation technologique majeure.

![Les cinq générations d'ordinateurs](illus:generations)

## Les cinq générations

| Génération | Période | Innovation majeure | Ce qu'il faut retenir |
| --- | --- | --- | --- |
| 1re | 1945-1955 | Des relais aux **tubes à vide** (lampes électroniques) | Machines énormes (ENIAC, UNIVAC I), à très forte consommation d'énergie |
| 2e | 1955-1965 | Les **transistors** | Ordinateurs plus petits, plus rapides, plus sobres ; premiers langages de haut niveau (COBOL, FORTRAN) |
| 3e | 1966-1973 | Les **circuits intégrés** (puces) | Miniaturisation, systèmes d'exploitation, multiprogrammation, premiers chatbots à règles |
| 4e | 1974-1979 | Les **microprocesseurs** | Intel 4004 (1971) ; naissance de l'ordinateur personnel (Apple II, IBM PC) |
| 5e | 1980-2014 | **Interfaces graphiques et réseaux** | Internet, logiciels grand public, IA, cybersécurité, smartphones, big data, cloud, Internet des objets |

## L'ère de l'intelligence artificielle générative

Depuis **2022-2023** environ, on parle de l'ère de l'**IA générative**. Les chatbots et les **LLM** (*Large Language Models*, grands modèles de langage) en font partie. Leur histoire compte trois vagues :

1. **Années 1960 à 2000** : des chatbots à règles, comme **ELIZA** (1966), qui reconnaissaient des mots-clés. Ils étaient très limités.
2. **Années 2000 à 2010** : grâce à l'**apprentissage automatique** (*machine learning*), les chatbots deviennent plus sophistiqués et apprennent des conversations.
3. **À partir de 2017** : l'architecture **Transformer** marque un tournant. Les LLM comprennent et génèrent du langage naturel, raisonnent sur des problèmes complexes, écrivent du code et analysent des données. L'échange homme-machine se fait désormais en langage courant.

:::info
Nous vivons une phase de transition. L'avenir sera probablement marqué par l'**informatique quantique** arrivée à maturité, les **interfaces cerveau-machine** et l'**informatique neuromorphique** (des circuits inspirés du cerveau).
:::

![Une salle de serveurs : les ordinateurs d'aujourd'hui sont souvent interconnectés](photo:salle-serveurs)`,
          recap: `- **Informatique** = information + automatique : le traitement automatique de l'information.
- Le mot naît en Allemagne en 1957 ; Philippe Dreyfus l'utilise en France en 1962.
- Cinq générations : **tubes à vide**, **transistors**, **circuits intégrés**, **microprocesseurs**, **interfaces graphiques et réseaux**.
- Depuis 2022-2023 : l'ère de l'**IA générative** et des grands modèles de langage.`,
          definitions: [
            { term: "Informatique", definition: "Le traitement automatique de l'information. Le mot assemble « information » et « automatique »." },
            { term: "Génération d'ordinateurs", definition: "Une période de l'histoire de l'informatique marquée par une innovation technologique majeure." },
            { term: "Transistor", definition: "Composant électronique qui a remplacé le tube à vide à partir de 1955 : plus petit, plus rapide et plus économe." },
            { term: "Microprocesseur", definition: "Processeur complet gravé sur une seule puce. Le premier est l'Intel 4004, en 1971." },
            { term: "LLM", definition: "Large Language Model, grand modèle de langage : une IA capable de comprendre et de produire du langage naturel." },
          ],
          examples: `**Votre téléphone est un ordinateur de 5e génération.** Il contient un microprocesseur (4e génération), communique en réseau, possède une interface graphique tactile, et peut dialoguer avec un assistant fondé sur un grand modèle de langage. Il est des milliers de fois plus puissant que l'ENIAC, qui pesait 30 tonnes.`,
          pitfalls: `- **Confondre informatique et ordinateur.** L'informatique est une science ; l'ordinateur n'est que la machine qui exécute les traitements.
- **Croire que les chatbots sont récents.** ELIZA date de 1966 : ce qui est récent, ce sont les grands modèles de langage, nés avec l'architecture Transformer (2017).
- **Mélanger l'ordre des innovations.** Tube à vide, puis transistor, puis circuit intégré, puis microprocesseur : chacune miniaturise la précédente.`,
          check: [
            one("c-info-1", "De quels mots le mot « informatique » est-il formé ?", "Information et automatique", ["Information et mathématique", "Informer et technique", "Intelligence et automatique"], "Informatique = information + automatique : le traitement automatique de l'information."),
            one("c-info-2", "Quelle innovation caractérise la deuxième génération d'ordinateurs ?", "Le transistor", ["Le tube à vide", "Le microprocesseur", "Internet"], "Le transistor remplace le tube à vide entre 1955 et 1965."),
            tf("c-info-3", "Le premier chatbot, ELIZA, date de 1966.", true, "ELIZA fonctionnait avec des règles et des mots-clés : c'est la première vague des chatbots."),
          ],
          exercises: [
            ex(
              "ex-generations-1",
              "classement",
              "facile",
              "Remettre les générations dans l'ordre",
              "Situer chaque innovation dans la bonne génération.",
              `Associez chaque innovation à sa génération (1re à 5e) : **microprocesseur**, **tube à vide**, **interface graphique et réseaux**, **transistor**, **circuit intégré**.`,
              `1. **Tube à vide** (1945-1955)
2. **Transistor** (1955-1965)
3. **Circuit intégré** (1966-1973)
4. **Microprocesseur** (1974-1979)
5. **Interface graphique et réseaux** (1980-2014)

Chaque innovation miniaturise la précédente : c'est le fil conducteur de cette histoire.`,
            ),
            ex(
              "ex-generations-2",
              "comprehension",
              "moyen",
              "Expliquer les trois vagues des chatbots",
              "Distinguer les chatbots à règles des grands modèles de langage.",
              `Expliquez en quelques lignes ce qui distingue ELIZA (1966) d'un assistant conversationnel actuel fondé sur un grand modèle de langage.`,
              `**ELIZA** suivait des **règles écrites à la main** : elle repérait des mots-clés et renvoyait des phrases toutes faites. Elle ne comprenait rien et ne savait rien faire d'autre.

Un **grand modèle de langage** (architecture Transformer, depuis 2017) a **appris** à partir d'immenses quantités de textes. Il comprend et produit du langage naturel, raisonne, écrit du code et analyse des données. Entre les deux, la deuxième vague (2000-2010) a introduit l'**apprentissage automatique**.`,
            ),
          ],
        },
        {
          slug: DATES,
          title: "Les grandes dates de l'informatique",
          summary: "Du boulier chinois au Web : les inventions et les personnes qui ont fait l'informatique.",
          objectives: [
            "Associer les grandes inventions à leurs auteurs et à leur date",
            "Comprendre le rôle des cartes perforées dans la naissance de la programmation",
            "Situer l'apparition des principaux langages de programmation",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 6-12",
          body: `Les premières traces de l'informatique remontent au **boulier chinois**, un instrument de calcul. Depuis, des inventions décisives se sont succédé.

![Quelques dates du chapitre 1](illus:frise-informatique)

## Du calcul mécanique à la machine programmable

| Date | Événement |
| --- | --- |
| 1614 | **John Napier** publie sa théorie des **logarithmes** : les multiplications deviennent des additions |
| 1620 | Invention de la **règle à calcul**, fondée sur les tables de Napier |
| 1624 | **Wilhelm Schickard** imagine une machine à calculer à roues dentées, pour les quatre opérations |
| 1642 | **Blaise Pascal** construit la **Pascaline**, qui additionne et soustrait des nombres de huit chiffres. Il l'invente pour son père, percepteur d'impôts. Le langage Pascal porte son nom |
| 1671 | **Leibniz** améliore la Pascaline : elle multiplie et divise. Il développe aussi le **calcul binaire**, adopté par les ordinateurs modernes |
| 1725 | **Basile Bouchon** et **Jean-Baptiste Falcon** réalisent un métier à tisser commandé par des planchettes de bois trouées |
| 1805 | **Joseph-Marie Jacquard** les remplace par des **cartes perforées** : c'est le début de l'ère de la programmation |
| 1833 | **Charles Babbage** imagine la **machine analytique**, avec la mathématicienne **Ada Lovelace**. Faute de moyens, elle ne sera pas construite. Le langage Ada porte le nom de Lovelace |
| 1847 | **George Boole** définit les opérateurs logiques à deux valeurs, 0 et 1 (vrai et faux) |
| 1890 | **Hermann Hollerith** dépouille le recensement américain en deux ans grâce à une machine à cartes perforées. Sa société deviendra **IBM** en 1924 |

## L'ère électronique

| Date | Événement |
| --- | --- |
| 1936 | **Alan Turing** définit la **machine de Turing**, première machine universelle ; **Alonzo Church** invente le lambda-calcul, de même pouvoir de calcul |
| 1941 | **Konrad Zuse** fait fonctionner le **Z3**, premier ordinateur en binaire |
| 1943 | Le **Mark I** de Howard Aiken (Harvard, avec IBM) : 5 tonnes, 17 m de long |
| 1945 | **John von Neumann** décrit l'architecture interne des ordinateurs modernes |
| 1946 | L'**ENIAC** de Mauchly et Eckert : 30 tonnes, 18 000 lampes, programmé à la main par des câbles |
| 1947 | Invention du **transistor** |
| 1948 | **Claude Shannon** publie la théorie de l'information et sa mesure en **bits** |
| 1954 | Le langage **FORTRAN**, pour le calcul scientifique |
| 1956 | Le terme **intelligence artificielle** naît à la conférence de Dartmouth |
| 1958 | Premier circuit intégré (Texas Instruments) ; **John McCarthy** invente **LISP** |
| 1959-1960 | **COBOL** (gestion) et **ALGOL** (calcul scientifique) |
| 1964 | Le code **ASCII** |
| 1969 | **ARPANET**, ancêtre d'Internet, relie 4 nœuds |
| 1971 | **Unix** et le premier microprocesseur, l'**Intel 4004** |
| 1972 | Le **langage C**, conçu pour programmer les systèmes d'exploitation |
| 1973 | Le **Micral**, premier micro-ordinateur ; **PROLOG** (Alain Colmerauer, Marseille) |
| 1975 | **Bill Gates** et **Paul Allen** fondent **Microsoft** |
| 1976-1977 | **Apple** (Jobs, Wozniak, Wayne) ; l'**Apple II** est vendu à grande échelle |
| 1981 | L'**IBM PC** et son système **MS-DOS** |
| 1983-1984 | Le langage **Ada**, le mot **Internet** devient officiel, le langage **C++** |
| 1984-1985 | Le **Macintosh**, avec souris et interface graphique ; la première version de **Windows** |
| 1989 | **Tim Berners-Lee** invente le **World Wide Web** au CERN |
| 1991 | Naissance de **Linux** ; premier site web, au CERN |
| 1997 | L'ordinateur **Deep Blue** d'IBM bat le champion d'échecs Garry Kasparov |
| 1998 | **Google** est créé par Sergey Brin et Larry Page |

:::info
Le support d'origine détaille aussi les années 2000 à 2025 : clés USB (2000), Wikipédia (2001), Facebook (2004), YouTube (2005), iPhone (2007), iPad (2010), ordinateurs quantiques d'IBM (2017) et de Google (2018), essor du cloud et de la visioconférence (2020), ChatGPT et ses 100 millions d'utilisateurs (2023), panne informatique mondiale du 19 juillet 2024 provoquée par une mise à jour défectueuse.
:::

:::astuce
Pour retenir l'essentiel, suivez le fil : **calculer** (Pascal, Leibniz), **programmer** (Jacquard, Babbage, Lovelace), **formaliser** (Boole, Turing, Shannon), **construire** (ENIAC, von Neumann), **miniaturiser** (transistor, circuit intégré, microprocesseur), **relier** (ARPANET, Web).
:::`,
          recap: `- **Pascal** (1642) et **Leibniz** (1671) : les premières machines à calculer ; Leibniz développe le calcul binaire.
- **Jacquard** (1805) : les cartes perforées, début de la programmation ; **Babbage** et **Ada Lovelace** (1833) : la machine analytique.
- **Boole** (1847) : la logique à deux valeurs ; **Turing** (1936) : la machine universelle ; **Shannon** (1948) : le bit.
- **von Neumann** (1945) : l'architecture des ordinateurs ; **ENIAC** (1946) ; **langage C** (1972) ; **Web** (1989).`,
          definitions: [
            { term: "Carte perforée", definition: "Carte dont les trous codent des instructions ou des données. Jacquard l'utilise dès 1805 pour commander un métier à tisser." },
            { term: "Machine de Turing", definition: "Modèle mathématique de calcul proposé par Alan Turing en 1936 : la première machine universelle." },
            { term: "Logique de Boole", definition: "Logique fondée sur deux valeurs, 0 et 1 (faux et vrai), publiée par George Boole en 1847." },
            { term: "Architecture de von Neumann", definition: "Organisation d'un ordinateur où programmes et données sont rangés dans la même mémoire. Elle est utilisée par les ordinateurs modernes." },
            { term: "ARPANET", definition: "Le réseau lancé en 1969 avec 4 nœuds, ancêtre d'Internet." },
          ],
          examples: `**Le métier Jacquard est un programme.** Changer la série de cartes perforées, c'est changer le motif tissé sans toucher à la machine. C'est exactement l'idée d'un ordinateur : une même machine, des programmes différents.`,
          pitfalls: `- **Attribuer l'ordinateur à une seule personne.** L'informatique est le fruit de nombreuses contributions : Pascal, Jacquard, Babbage, Boole, Turing, von Neumann…
- **Confondre Internet et le Web.** Internet est le réseau (issu d'ARPANET, 1969) ; le Web est un service qui relie des pages par des liens (Berners-Lee, 1989).
- **Oublier les femmes de cette histoire.** Ada Lovelace est souvent présentée comme la première personne à avoir écrit un programme.`,
          check: [
            one("c-dates-1", "Qui a inventé la Pascaline en 1642 ?", "Blaise Pascal", ["Leibniz", "Charles Babbage", "Alan Turing"], "Pascal la construit pour aider son père, percepteur d'impôts."),
            one("c-dates-2", "Qu'a apporté Joseph-Marie Jacquard en 1805 ?", "Des cartes perforées pour commander un métier à tisser", ["La logique binaire", "Le premier ordinateur électronique", "Le langage C"], "Ses cartes perforées marquent le début de l'ère de la programmation."),
            one("c-dates-3", "En quelle année le langage C a-t-il été conçu ?", "1972", ["1946", "1984", "1991"], "Le C a été conçu en 1972 aux Bell Labs, pour écrire le système Unix."),
          ],
          exercises: [
            ex(
              "ex-dates-1",
              "classement",
              "moyen",
              "Associer chaque invention à son auteur",
              "Mémoriser les grandes contributions de l'histoire de l'informatique.",
              `Associez chaque personne à sa contribution : **George Boole**, **Alan Turing**, **John von Neumann**, **Tim Berners-Lee**, **Claude Shannon**, **Ada Lovelace**.

Contributions : le World Wide Web ; la machine universelle ; la logique à deux valeurs ; la théorie de l'information ; l'architecture des ordinateurs modernes ; la machine analytique.`,
              `- **George Boole** : la logique à deux valeurs (1847).
- **Alan Turing** : la machine universelle (1936).
- **John von Neumann** : l'architecture des ordinateurs modernes (1945).
- **Tim Berners-Lee** : le World Wide Web (1989).
- **Claude Shannon** : la théorie de l'information et le bit (1948).
- **Ada Lovelace** : la machine analytique, avec Charles Babbage (1833).`,
            ),
            ex(
              "ex-dates-2",
              "classement",
              "moyen",
              "Remettre des événements dans l'ordre",
              "Situer les grandes étapes les unes par rapport aux autres.",
              `Classez du plus ancien au plus récent : naissance de Linux ; ENIAC ; cartes perforées de Jacquard ; langage C ; machine de Turing ; ARPANET.`,
              `1. Cartes perforées de Jacquard (**1805**)
2. Machine de Turing (**1936**)
3. ENIAC (**1946**)
4. ARPANET (**1969**)
5. Langage C (**1972**)
6. Naissance de Linux (**1991**)`,
            ),
          ],
        },
      ],
    },
    {
      slug: "naissance-algorithmique",
      title: "La naissance de l'algorithmique",
      description: "D'où vient le mot algorithme, et ce qu'il désigne.",
      lessons: [
        {
          slug: ALGO,
          title: "Brève histoire de l'algorithmique",
          summary: "Al Khwarizmi, Euclide, Archimède… et la définition d'un algorithme retenue dans ce cours.",
          objectives: [
            "Connaître l'origine du mot algorithme",
            "Citer des algorithmes très anciens",
            "Donner la définition d'un algorithme",
          ],
          durationMinutes: 10,
          sourcePages: "ASD1 13",
          body: `En informatique, on est passé des **algorithmes** aux **machines à calculer**, puis aux machines « pensantes ». L'**algorithmique** consiste à **concevoir et optimiser des méthodes de calcul** pour résoudre des problèmes.

## L'origine du mot

Le mot **algorithme** vient du nom du mathématicien, géographe et astronome perse **Abu Jaafar Mohammed Ibn Moussa Al Khwarizmi** (vers 780-850), qui a vécu à **Bagdad**. Dans son célèbre traité d'algèbre, *Hisab al-jabr w'al-muqabala*, il décrit des méthodes de résolution des équations du premier et du second degré. On lui doit aussi la diffusion des **chiffres arabes**. Le mot *algèbre* vient d'ailleurs du titre de ce traité.

![Al Khwarizmi (vers 780-850)](figure:al-khwarizmi)

## Des algorithmes très anciens

- Les **Babyloniens** utilisaient déjà des algorithmes rudimentaires pour le commerce et les impôts, à l'époque du **code d'Hammourabi** (vers 1750 av. J.-C.).
- En Grèce, la logique et l'art de la démonstration se développent avec **Aristote** (vers 330 av. J.-C.).
- L'**algorithme d'Euclide** (vers 300 av. J.-C.) calcule le plus grand commun diviseur (**PGCD**) de deux nombres. Vous le programmerez dans le module sur les boucles.
- **Archimède** propose une méthode de calcul de la valeur de **π**.

Au XXe siècle, l'algorithme trouve des fondements mathématiques rigoureux avec **Alan Turing** (1912-1954) et sa machine universelle. L'informaticien **Donald Knuth** publie à partir de 1968 *The Art of Computer Programming*, qui décrit de très nombreux algorithmes et pose les bases de leur analyse.

:::correction
Le support d'origine attribue *The Art of Computer Programming* à Alan Turing : cet ouvrage est en réalité de **Donald Knuth**. Il situe aussi Babylone en Iran : la cité se trouvait en **Mésopotamie, dans l'Irak actuel**.
:::

## La définition retenue

Il existe plusieurs définitions d'un algorithme. Celle que nous retenons :

> Un **algorithme** est un **ensemble de règles** permettant la **résolution d'un problème donné**. Ces règles se présentent sous la forme d'une **suite d'opérations élémentaires** obéissant à un **enchaînement déterminé**.

![Un algorithme transforme des données en résultat](illus:algorithme-principe)`,
          recap: `- Le mot **algorithme** vient d'**Al Khwarizmi** (vers 780-850, Bagdad), auteur d'un traité d'algèbre.
- Des algorithmes existent depuis l'Antiquité : Babyloniens, **Euclide** (PGCD), **Archimède** (π).
- **Turing** et **Knuth** ont donné à l'algorithmique ses fondements modernes.
- Un algorithme est un **ensemble de règles** : une **suite d'opérations élémentaires** dans un **ordre déterminé**, pour résoudre un problème.`,
          definitions: [
            { term: "Algorithme", definition: "Un ensemble de règles permettant de résoudre un problème donné : une suite d'opérations élémentaires obéissant à un enchaînement déterminé." },
            { term: "Algorithmique", definition: "La discipline qui conçoit et optimise des méthodes de calcul pour résoudre des problèmes." },
            { term: "PGCD", definition: "Le plus grand commun diviseur de deux nombres. L'algorithme d'Euclide le calcule depuis plus de 2 300 ans." },
          ],
          examples: `**Une recette de cuisine est un algorithme.** Les ingrédients sont les données d'entrée, les étapes sont des opérations élémentaires dans un ordre précis, et le plat est le résultat. Si on inverse deux étapes (cuire avant de mélanger), le résultat change : l'ordre fait partie de l'algorithme.`,
          pitfalls: `- **Croire qu'un algorithme a besoin d'un ordinateur.** Euclide n'en avait pas : un algorithme est une méthode, que l'on peut suivre à la main.
- **Oublier l'ordre des opérations.** Une liste d'actions sans ordre déterminé n'est pas un algorithme.
- **Confondre algorithme et programme.** Le programme est la traduction d'un algorithme dans un langage que la machine comprend (module 4).`,
          check: [
            one("c-histalgo-1", "De quel savant vient le mot « algorithme » ?", "Al Khwarizmi", ["Euclide", "Archimède", "Alan Turing"], "Le mot vient du nom d'Al Khwarizmi, mathématicien perse du IXe siècle."),
            one("c-histalgo-2", "Que calcule l'algorithme d'Euclide ?", "Le PGCD de deux nombres", ["La valeur de π", "Les solutions d'une équation", "La racine carrée"], "Euclide calcule le plus grand commun diviseur, vers 300 av. J.-C."),
            tf("c-histalgo-3", "Un algorithme est une suite d'opérations élémentaires dans un ordre déterminé.", true, "C'est la définition retenue dans ce cours."),
          ],
          exercises: [
            ex(
              "ex-histalgo-1",
              "comprehension",
              "facile",
              "Reconnaître un algorithme",
              "Appliquer la définition d'un algorithme à des situations de la vie courante.",
              `Parmi ces situations, lesquelles décrivent un algorithme ? Justifiez.

1. Le mode d'emploi pour monter une étagère.
2. Une liste de courses.
3. La méthode apprise à l'école pour poser une division.
4. Un itinéraire indiqué étape par étape par un GPS.`,
              `- **1. Oui** : une suite d'opérations dans un ordre précis, pour obtenir un résultat (l'étagère montée).
- **2. Non** : une liste d'objets à acheter, sans opérations ni ordre imposé.
- **3. Oui** : c'est un algorithme de calcul, au sens d'Al Khwarizmi.
- **4. Oui** : des instructions élémentaires (« tournez à droite ») dans un ordre déterminé, qui mènent à la destination.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("histoire-informatique-algorithmique", "Histoire de l'informatique et de l'algorithmique", [
    at(INFO, "facile")(one("m1-q1", "Que signifie le mot informatique ?", "Le traitement automatique de l'information", ["La fabrication des ordinateurs", "L'étude des mathématiques", "La programmation des robots"], "Informatique = information + automatique.")),
    at(INFO, "moyen")(one("m1-q2", "Quelle génération d'ordinateurs est marquée par les microprocesseurs ?", "La quatrième", ["La première", "La deuxième", "La cinquième"], "La 4e génération (1974-1979) suit l'invention du microprocesseur Intel 4004 en 1971.")),
    at(DATES, "facile")(one("m1-q3", "Qui a travaillé avec Charles Babbage sur la machine analytique ?", "Ada Lovelace", ["Marie Curie", "Grace Hopper", "Blaise Pascal"], "Ada Lovelace a collaboré avec Babbage ; un langage de programmation porte son nom.")),
    at(DATES, "moyen")(one("m1-q4", "Qui a publié la théorie de l'information et introduit le bit comme mesure ?", "Claude Shannon", ["George Boole", "John von Neumann", "Alan Turing"], "Claude Shannon publie sa théorie mathématique de l'information en 1948.")),
    at(DATES, "moyen")(tf("m1-q5", "ARPANET, l'ancêtre d'Internet, a été lancé en 1969.", true, "ARPANET relie 4 nœuds en 1969 ; il deviendra Internet.")),
    at(ALGO, "facile")(one("m1-q6", "Dans quelle ville vivait Al Khwarizmi ?", "Bagdad", ["Athènes", "Alexandrie", "Cordoue"], "Il vécut à Bagdad au IXe siècle.")),
    at(ALGO, "moyen")(many("m1-q7", "Lesquels de ces savants sont associés à des algorithmes de l'Antiquité ?", ["Euclide", "Archimède"], ["Alan Turing", "Tim Berners-Lee"], "Euclide (PGCD) et Archimède (calcul de π) vivaient dans l'Antiquité grecque.")),
  ]),
  exam: moduleExam("histoire-informatique-algorithmique", "Histoire de l'informatique et de l'algorithmique", 1, [
    at(INFO, "facile")(one("m1-e1", "Dans quel pays le mot informatique est-il né, en 1957 ?", "En Allemagne", ["En France", "Aux États-Unis", "Au Royaume-Uni"], "Le mot Informatik naît en Allemagne en 1957, avant d'être repris en France en 1962.")),
    at(INFO, "moyen")(one("m1-e2", "Quelle innovation a permis la troisième génération d'ordinateurs ?", "Le circuit intégré", ["Le tube à vide", "Le transistor", "La souris"], "Le circuit intégré (1966-1973) miniaturise les composants.")),
    at(INFO, "moyen")(one("m1-e3", "Quelle architecture marque la troisième vague des chatbots, à partir de 2017 ?", "Transformer", ["Von Neumann", "Client-serveur", "Les règles et mots-clés"], "L'architecture Transformer est à la base des grands modèles de langage.")),
    at(INFO, "facile")(tf("m1-e4", "La première génération d'ordinateurs utilisait des tubes à vide.", true, "Les tubes à vide (lampes électroniques) équipent les machines de 1945 à 1955, comme l'ENIAC.")),
    at(DATES, "moyen")(one("m1-e5", "Qu'a apporté George Boole en 1847 ?", "Une logique fondée sur deux valeurs, 0 et 1", ["La première machine à calculer", "Les cartes perforées", "La machine universelle"], "La logique booléenne est à la base du fonctionnement des ordinateurs.")),
    at(DATES, "difficile")(one("m1-e6", "Quelle machine pesait 30 tonnes et comptait 18 000 lampes ?", "L'ENIAC (1946)", ["Le Z3 (1941)", "Le Mark I (1943)", "L'Apple II (1977)"], "L'ENIAC de Mauchly et Eckert était programmé à la main par des commutateurs et des câbles.")),
    at(DATES, "moyen")(one("m1-e7", "Qui a inventé le World Wide Web en 1989 ?", "Tim Berners-Lee", ["Bill Gates", "Steve Jobs", "Linus Torvalds"], "Tim Berners-Lee, chercheur au CERN, invente le Web, un système de pages reliées par des liens.")),
    at(DATES, "difficile")(one("m1-e8", "Pourquoi les cartes perforées de Jacquard (1805) sont-elles importantes en informatique ?", "Elles commandent une machine sans la modifier : c'est le début de la programmation", ["Elles stockent les premiers fichiers", "Elles permettent de calculer en binaire", "Elles servent au premier recensement"], "Changer les cartes change le motif : la machine est programmable.")),
    at(ALGO, "facile")(one("m1-e9", "Quelle est la définition d'un algorithme retenue dans ce cours ?", "Un ensemble de règles, sous forme d'opérations élémentaires dans un ordre déterminé, pour résoudre un problème", ["Un programme écrit en langage C", "Une machine qui calcule", "Une liste de données"], "Un algorithme est une méthode, indépendante de la machine.")),
    at(ALGO, "difficile")(one("m1-e10", "Qui est l'auteur de The Art of Computer Programming ?", "Donald Knuth", ["Alan Turing", "Dennis Ritchie", "Al Khwarizmi"], "Donald Knuth publie cet ouvrage de référence à partir de 1968 (le support l'attribue à tort à Turing).")),
    at(ALGO, "moyen")(tf("m1-e11", "Le mot algèbre vient du titre du traité d'Al Khwarizmi.", true, "Le traité s'intitule Hisab al-jabr w'al-muqabala : al-jabr a donné algèbre.")),
  ]),
};
