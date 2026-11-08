import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const NUM = "variables-et-types-numeriques";
const CHAR = "caracteres-booleens-et-void";
const OPER = "operateurs-et-expressions";
const AFFECT = "affectation-et-trace";
const ES = "entrees-sorties-et-sequence";

export const m05: SeedModule = {
  slug: "donnees-et-instructions-de-base",
  title: "Données, opérateurs et instructions de base",
  description:
    "Les briques de tout programme : variables et constantes, types de données du C, opérateurs et expressions, affectation et trace, lecture et écriture, séquence.",
  objectives: [
    "Déclarer des variables et des constantes avec le type adapté",
    "Évaluer une expression en respectant la priorité des opérateurs",
    "Faire la trace d'un algorithme",
    "Lire et afficher des données avec scanf et printf",
    "Traduire un algorithme séquentiel en langage C",
  ],
  illustration: "variable-memoire",
  coverImage: "memoire-vive",
  chapters: [
    {
      slug: "donnees-et-types",
      title: "Les données et leurs types",
      description: "Variables, constantes et types de base du C.",
      lessons: [
        {
          slug: NUM,
          title: "Variables, constantes et types numériques",
          summary: "Ce qui distingue une variable d'une constante, et les types entiers et réels du C.",
          objectives: [
            "Distinguer variable et constante",
            "Choisir entre les types entiers et réels",
            "Utiliser sizeof et l'opérateur de conversion (cast)",
          ],
          durationMinutes: 14,
          sourcePages: "ASD1 45-47",
          body: `## Variables et constantes

Les données d'un programme sont des **variables** ou des **constantes**.

- Une **constante** est une valeur **fixe** pendant tout le déroulement du programme. Lui donner un nom rend le code plus lisible. Définie par \`#define\`, elle **ne demande pas de réservation en mémoire** : le préprocesseur remplace son nom par sa valeur.
- Une **variable** est caractérisée par son **type**, son **nom** (identificateur), un **emplacement en mémoire** et une **valeur** qui peut évoluer. En C, le nom d'une variable ne doit pas dépasser **31 caractères significatifs**.

Les identificateurs sont alphanumériques ; le premier caractère est une lettre ; le tiret bas \`_\` est autorisé, mais pas l'espace, les accents, ni les mots-clés. Toute donnée doit être **déclarée avec son type** avant d'être utilisée.

\`\`\`c
#define Taille_Max 1000  // Taille_Max : constante qui vaut 1000
#define PI 3.1415        // PI : constante qui vaut 3.1415
int i, j, k;             // trois variables de type entier (int)
float x, y;              // deux variables de type réel (float)
\`\`\`

![Une variable : un nom, un type, une case mémoire, une valeur](illus:variable-memoire)

## Le type entier

Le type entier représente une partie des entiers naturels ou relatifs. Le modificateur **unsigned** donne un entier **naturel** (positif) ; **signed**, ou son absence, un entier **relatif**. Opérateurs : \`+\`, \`-\`, \`*\`, \`/\` (division) et \`%\` (modulo, le reste de la division entière), ainsi que l'affectation et les comparaisons.

| Type | Octets | Intervalle |
| --- | --- | --- |
| \`unsigned short int\` | 2 | 0 à 2¹⁶ − 1 = 65 535 |
| \`short int\` | 2 | −2¹⁵ = −32 768 à 2¹⁵ − 1 = 32 767 |
| \`int\` | 2 ou 4 | −2³¹ = −2 147 483 648 à 2³¹ − 1 = 2 147 483 647 (sur 4 octets) |
| \`unsigned long int\` | 4 | 0 à 2³² − 1 = 4 294 967 295 |
| \`long int\` | 4 | −2³¹ à 2³¹ − 1 |

:::info
La taille d'un \`int\` dépend du compilateur : **Dev-C++ utilise 4 octets**. Le mot-clé **sizeof** donne le nombre d'octets d'un type ou d'une donnée : \`taille = sizeof(unsigned int);\` ou \`taille = sizeof(y);\`.
:::

## Le type flottant (réel)

Le type flottant représente une partie des nombres réels. On distingue **float** et **double** ; certains compilateurs offrent aussi **long double**. Ces nombres sont représentés en **virgule flottante** : la position de la virgule n'est pas fixe. En C, on les écrit avec un **point décimal** et éventuellement un exposant : \`3.1415\`, \`0.1E-12\`. En machine, ils sont codés en binaire sous la forme signe, mantisse et exposant.

![La taille des types de base](illus:types-c)

| Type | Octets | Intervalle (valeurs absolues) |
| --- | --- | --- |
| \`float\` | 4 | 3,4 × 10⁻³⁸ à 3,4 × 10³⁸ |
| \`double\` | 8 | 1,79 × 10⁻³⁰⁸ à 1,79 × 10³⁰⁸ |
| \`long double\` | 10 | 3,4 × 10⁻⁴⁹³² à 3,4 × 10⁴⁹³² |

## La conversion de type (cast)

L'opérateur **\`(type)\`**, appelé *cast* ou transtypage, convertit explicitement une expression dans un autre type :

\`\`\`c
#define PI 3.1415
int a, i = 32, j = 6;
float x, y = 0.5;
y = x + (float)i/j;  // i est converti en réel : la division n'est plus entière
a = (int)PI;         // a vaut 3
\`\`\`

\`a\` vaut **3**, car la valeur de PI a été convertie en entier (la partie décimale est tronquée). PI vaut toujours 3.1415 : seule la copie est convertie.`,
          recap: `- Une **constante** (\`#define\`) est fixe et sans réservation mémoire ; une **variable** a un type, un nom, une case mémoire et une valeur.
- Entiers : \`short\` (2 o), \`int\` (4 o sur Dev-C++), \`long\` ; \`unsigned\` pour les positifs.
- Réels : \`float\` (4 o), \`double\` (8 o), \`long double\` (10 o), en virgule flottante.
- \`sizeof\` donne la taille en octets ; \`(type)\` convertit une valeur.`,
          definitions: [
            { term: "Type", definition: "L'ensemble des valeurs qu'une donnée peut prendre et des opérations qu'on peut lui appliquer." },
            { term: "unsigned", definition: "Modificateur qui restreint un entier aux valeurs positives, doublant sa valeur maximale." },
            { term: "Virgule flottante", definition: "La représentation des réels en machine par un signe, une mantisse et un exposant." },
            { term: "sizeof", definition: "L'opérateur qui donne le nombre d'octets occupés par un type ou une donnée." },
            { term: "Cast", definition: "La conversion explicite d'une valeur dans un autre type, écrite (type)expression." },
          ],
          examples: `**Compter des élèves et mesurer leur taille.** Le nombre d'élèves d'une classe est un **entier** (\`int\`) : on ne compte pas 31,5 élèves. Leur taille moyenne est un **réel** (\`float\`) : 1,68 m. Choisir le bon type, c'est d'abord se demander si la valeur peut avoir une partie décimale.`,
          pitfalls: `- **Dépasser la capacité d'un type** : 40 000 ne tient pas dans un \`short int\` (maximum 32 767).
- **Écrire un réel avec une virgule** : en C, c'est un point, \`3.14\` et non \`3,14\`.
- **Croire que le cast arrondit** : \`(int)2.9\` vaut 2, la partie décimale est tronquée.`,
          check: [
            one("c-num-1", "Combien d'octets occupe un int avec le compilateur Dev-C++ ?", "4", ["2", "8", "1"], "Le support précise que Dev-C++ utilise 4 octets."),
            one("c-num-2", "Après a = (int)3.1415; que vaut a ?", "3", ["3.1415", "4", "0"], "Le cast tronque la partie décimale."),
            tf("c-num-3", "Une constante définie par #define occupe une case mémoire.", false, "Le préprocesseur remplace son nom par sa valeur : aucune réservation."),
          ],
          exercises: [
            ex(
              "ex-num-1",
              "identification",
              "facile",
              "Choisir le bon type",
              "Associer chaque donnée au type C le plus adapté.",
              `Quel type choisir pour : l'âge d'une personne ; le prix d'un article ; la population d'un pays ; une température ; le nombre de pages d'un livre ; la distance Terre-Soleil en mètres ?`,
              `- Âge : \`int\` (ou \`unsigned short int\`, toujours positif et petit).
- Prix : \`float\`.
- Population d'un pays : \`unsigned long int\` (jusqu'à plus de 4 milliards).
- Température : \`float\` (elle peut être négative et décimale).
- Nombre de pages : \`int\`.
- Distance Terre-Soleil (environ 1,5 × 10¹¹ m) : \`double\`, trop grand pour un entier de 4 octets.`,
            ),
            ex(
              "ex-num-2",
              "comprehension",
              "moyen",
              "Division entière ou réelle ?",
              "Prévoir l'effet du type des opérandes sur une division.",
              `Avec \`int i = 7, j = 2; float r;\`, que vaut r après chaque instruction ?
1. \`r = i / j;\`
2. \`r = (float)i / j;\`
3. \`r = i % j;\``,
              `1. **3.0** : les deux opérandes sont entiers, la division est **entière** (7 / 2 = 3), puis le résultat est rangé dans un réel.
2. **3.5** : i est converti en réel, la division est réelle.
3. **1.0** : le reste de la division de 7 par 2 vaut 1.`,
            ),
          ],
        },
        {
          slug: CHAR,
          title: "Caractères, booléens et type vide",
          summary: "Le type char et le code ASCII, les caractères spéciaux, le booléen en C, void, NULL et typedef.",
          objectives: [
            "Représenter un caractère et connaître le code ASCII",
            "Utiliser les caractères spéciaux comme \\n et \\t",
            "Manipuler des valeurs logiques en C",
            "Définir un nouveau nom de type avec typedef",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 47-48",
          body: `## Le type caractère

Le type caractère comprend les 26 lettres de l'alphabet latin en minuscules et majuscules, les chiffres de 0 à 9, les symboles de ponctuation et de comparaison, et des caractères spéciaux. On le déclare avec le mot-clé **char**.

La mémoire ne conserve que des nombres binaires : un \`char\` est donc un **entier codé sur un octet** (8 bits), ce qui permet **256 caractères** différents. On peut même utiliser un \`char\` dans des expressions entières. Chaque caractère a un code numérique, le **code ASCII** (*American Standard Code for Information Interchange*). Conçu pour l'anglais, il utilisait **7 bits**, soit **128 caractères** ; il a été étendu à **8 bits** pour coder les caractères accentués et propres à d'autres langues : c'est l'**ASCII étendu**.

En C, un caractère imprimable s'écrit entre **apostrophes** (\`'A'\`) ; les caractères spéciaux utilisent l'**antislash** \`\\\` :

| Caractère | Signification | Caractère | Signification |
| --- | --- | --- | --- |
| \`'A'\` | la lettre A | \`'?'\` | le symbole ? |
| \`'\\a'\` | signal sonore | \`'\\r'\` | retour chariot |
| \`'\\n'\` | nouvelle ligne | \`'\\t'\` | tabulation horizontale |
| \`'\\v'\` | tabulation verticale | \`'\\f'\` | saut de page |
| \`'\\\\'\` | antislash | \`'\\0'\` | fin de chaîne de caractères |
| \`'\\"'\` | guillemets | \`'\\''\` | apostrophe |
| \`'\\?'\` | point d'interrogation | \`'\\b'\` | espace arrière |

:::complement
Dans la table ASCII, les chiffres, les majuscules et les minuscules se suivent : \`'0'\` vaut 48, \`'A'\` vaut 65 et \`'a'\` vaut 97. Ainsi \`'a' - 'A'\` vaut 32, et \`'7' - '0'\` vaut 7.
:::

## Le type booléen

À l'origine, le C n'avait **pas de type booléen**. On utilise le type entier avec la convention suivante : **0 représente faux**, et **toute autre valeur est vraie**. Les opérateurs de comparaison suivent cette convention : ils renvoient 1 ou 0.

La norme **C99** a introduit la bibliothèque \`<stdbool.h>\`, qui définit le type \`bool\` et les constantes \`true\` et \`false\` (déjà présentes en C++). On peut aussi définir un pseudo-type booléen avec \`#define\` :

\`\`\`c
#define bool unsigned int
#define true 1
#define false 0
\`\`\`

## Le type vide

- **void** sert de type de retour aux sous-programmes qui ne renvoient pas de résultat (les fonctions de type procédure).
- **NULL** correspond à une **adresse vide**, utilisée pour les pointeurs.

## Nommer un type : typedef

:::info
L'instruction **typedef** définit un nouveau nom de type à partir d'un type existant : \`typedef type1 type2;\`. Par exemple, \`typedef float reel;\` permet ensuite d'écrire \`reel x, y;\` : le mot \`reel\` désigne le type \`float\`.
:::`,
          recap: `- \`char\` : un caractère sur **1 octet**, désigné par son **code ASCII** (128 caractères sur 7 bits, 256 en ASCII étendu).
- Caractères spéciaux : \`'\\n'\` nouvelle ligne, \`'\\t'\` tabulation, \`'\\0'\` fin de chaîne…
- Booléen en C : **0 = faux**, **toute autre valeur = vrai** ; \`<stdbool.h>\` depuis C99.
- \`void\` : pas de résultat ; \`NULL\` : adresse vide ; \`typedef\` : nouveau nom de type.`,
          definitions: [
            { term: "char", definition: "Le type caractère du C, codé sur un octet." },
            { term: "Code ASCII", definition: "American Standard Code for Information Interchange : le code numérique de chaque caractère (128 sur 7 bits, 256 en ASCII étendu)." },
            { term: "Booléen", definition: "Une valeur logique, vraie ou fausse. En C : 0 est faux, toute autre valeur est vraie." },
            { term: "void", definition: "Le type vide, utilisé comme type de retour des sous-programmes qui ne renvoient rien." },
            { term: "typedef", definition: "L'instruction qui donne un nouveau nom à un type existant." },
          ],
          examples: `**Les numéros des chambres d'un hôtel.** Le réceptionniste ne range que des numéros ; la lettre 'A' est la chambre 65, 'B' la 66… C'est ainsi que l'ordinateur stocke les caractères : chaque lettre a son numéro dans la table ASCII.`,
          pitfalls: `- **Confondre \`'A'\` et \`"A"\`** : le premier est un caractère (1 octet), le second une chaîne (2 octets, avec \`'\\0'\`).
- **Croire que 2 est faux** : en C, toute valeur non nulle est vraie.
- **Écrire \`'\\'\`** pour un antislash : il faut le doubler, \`'\\\\'\`.`,
          check: [
            one("c-char-1", "Combien de caractères différents un char peut-il représenter ?", "256", ["128", "26", "1 024"], "Un octet, 8 bits : 2⁸ = 256."),
            one("c-char-2", "Que représente '\\n' ?", "Une nouvelle ligne", ["Une tabulation", "La fin d'une chaîne", "Un signal sonore"], "\\t est la tabulation, \\0 la fin de chaîne."),
            tf("c-char-3", "En C, la valeur 5 est considérée comme vraie dans une condition.", true, "Toute valeur différente de 0 est vraie."),
          ],
          exercises: [
            ex(
              "ex-char-1",
              "comprehension",
              "moyen",
              "Calculer avec des caractères",
              "Utiliser le code ASCII dans des expressions entières.",
              `Sachant que \`'A'\` vaut 65 et \`'a'\` vaut 97, que valent : \`'C' - 'A'\` ; \`'a' - 'A'\` ; \`'d' - 32\` (quel caractère ?) ; \`'5' - '0'\` ?`,
              `- \`'C' - 'A'\` = 67 − 65 = **2** (C est 2 lettres après A).
- \`'a' - 'A'\` = 97 − 65 = **32** : l'écart entre minuscules et majuscules.
- \`'d' - 32\` = 100 − 32 = 68 : c'est **'D'**. Retirer 32 met une minuscule en majuscule.
- \`'5' - '0'\` = **5** : on obtient la valeur du chiffre.`,
            ),
          ],
        },
        {
          slug: OPER,
          title: "Opérateurs et expressions",
          summary: "Opérateurs arithmétiques, d'incrémentation, relationnels, logiques et bit à bit ; priorités ; fonctions mathématiques.",
          objectives: [
            "Évaluer une expression en respectant la priorité des opérateurs",
            "Distinguer i++ et ++i",
            "Combiner des conditions avec !, && et ||",
            "Utiliser les fonctions de math.h",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 48-51",
          body: `Une **expression** combine des **opérateurs** et des **opérandes** : des constantes, des variables ou d'autres expressions. Son résultat dépend de l'**ordre d'évaluation** : la **priorité** des opérateurs ; à priorité égale, le calcul se fait **de gauche à droite**. Les **parenthèses** imposent un ordre ; les plus internes sont évaluées en premier.

## Les opérateurs arithmétiques

| Opérateur | Priorité |
| --- | --- |
| \`-\` (moins unaire) | 1 |
| \`*\` (multiplication), \`/\` (division), \`%\` (modulo) | 2 |
| \`+\` (addition), \`-\` (soustraction) | 3 |

![La priorité des opérateurs](illus:priorite-operateurs)

La division est **entière** si, et seulement si, ses **deux opérandes sont entiers**.

Les opérateurs **unaires** agissent sur un seul opérande : le moins unaire, et les opérateurs d'**incrémentation** \`++\` et de **décrémentation** \`--\`, en **préfixe** ou en **suffixe** :

\`\`\`c
a = -2 ; a = -a ;   // le moins unaire : a vaut 2
i = 2 ;
i++ ;               // équivaut à i = i+1 : i vaut 3
i-- ;               // équivaut à i = i-1 : i vaut 2
i = 2 ; j = ++i ;   // j vaut 3 et i vaut 3 (on incrémente, puis on utilise)
i = 2 ; j = i++ ;   // j vaut 2 et i vaut 3 (on utilise, puis on incrémente)
i = 2 ; j = --i ;   // j vaut 1 et i vaut 1
i = 2 ; j = i-- ;   // j vaut 2 et i vaut 1
\`\`\`

## Les opérateurs relationnels

Comme le C n'a pas de type logique prédéfini, une comparaison renvoie un **entier** : **1 si elle est vraie, 0 si elle est fausse**.

| Opérateur | Signification | Opérateur | Signification |
| --- | --- | --- | --- |
| \`<\` | inférieur à | \`>=\` | supérieur ou égal à |
| \`>\` | supérieur à | \`==\` | égal à |
| \`<=\` | inférieur ou égal à | \`!=\` | différent de |

## Les opérateurs logiques

Trois opérateurs relient des expressions logiques, par ordre de priorité : \`!\` (non), \`&&\` (et logique), \`||\` (ou logique).

| a | b | !a | a \\|\\| b | a && b |
| --- | --- | --- | --- | --- |
| vrai | faux | faux | vrai | faux |
| faux | vrai | vrai | vrai | faux |
| vrai | vrai | faux | vrai | vrai |
| faux | faux | vrai | faux | faux |

Le C offre aussi des **opérateurs bit à bit**, qui agissent sur chaque bit des entiers : \`|\` (ou inclusif), \`&\` (et), \`^\` (ou exclusif), \`~\` (complément à 1), \`<<\` (décalage à gauche) et \`>>\` (décalage à droite).

## Exemples d'évaluation (figure 3.17)

| Expression | Calcul | Résultat |
| --- | --- | --- |
| \`3*(2-5)\` | 3 × (−3) | −9 |
| \`(3*2)-5\` et \`3*2-5\` | 6 − 5 | 1 |
| \`3+(5*3)\` et \`3+5*3\` | 3 + 15 | 18 |
| \`(3+5)*3\` | 8 × 3 | 24 |
| \`3 + 5/2\` | en réels : 3 + 2,5 | 5,5 (en C, avec des entiers : 5) |
| \`5+2 > 4\` | 7 > 4 | vrai |
| \`5+3 >= 7 ET NON(5-3 = 8)\` | vrai ET NON(faux) | vrai |
| \`NON(6+3 <= 5) OU (65-7 = 458-95)\` | NON(faux) OU (58 = 363) | vrai |

## Les fonctions prédéfinies

Dans une expression, les **appels de fonctions** sont prioritaires ; leurs paramètres sont entre parenthèses. La bibliothèque \`<math.h>\` déclare les fonctions mathématiques ; paramètres et résultats sont de type \`double\`, et les angles en **radians**.

| Fonction | Rôle | Fonction | Rôle |
| --- | --- | --- | --- |
| \`abs(int)\`, \`fabs(double)\` | valeur absolue | \`sqrt\` | racine carrée |
| \`pow(x, a)\` | puissance xᵃ | \`exp\` | exponentielle eˣ |
| \`log\` | logarithme népérien | \`log10\` | logarithme décimal |
| \`sin\`, \`cos\` | sinus, cosinus | \`asin\`, \`acos\`, \`atan\` | arc sinus, arc cosinus, arc tangente |
| \`sinh\`, \`cosh\`, \`tanh\` | fonctions hyperboliques | \`floor\`, \`ceil\` | plus grand entier ≤ x, plus petit entier ≥ x |

:::info
L'instruction \`opérande1 = opérande1 opérateur opérande2;\` peut s'écrire \`opérande1 opérateur= opérande2;\`, avec les opérateurs \`+ - * / % >> << & | ^\`. Par exemple \`x += 6;\`, \`y /= 10;\`, \`i %= 3;\`. Cette écriture est fréquente dans la boucle \`for\` (module 7).
:::

:::correction
Le support décrit \`floor\` et \`ceil\` comme « l'entier le plus proche ». Plus précisément, \`floor(2.7)\` vaut 2 (plus grand entier inférieur ou égal) et \`ceil(2.1)\` vaut 3 (plus petit entier supérieur ou égal). Pour \`-2.5\`, \`floor\` donne −3 et \`ceil\` donne −2.
:::`,
          recap: `- Priorités : le **moins unaire**, puis \`*\` \`/\` \`%\`, puis \`+\` \`-\` ; de gauche à droite ; parenthèses d'abord.
- La division est **entière** si les deux opérandes sont entiers ; \`%\` donne le reste.
- \`j = i++\` : j reçoit l'ancienne valeur ; \`j = ++i\` : la nouvelle.
- Comparaisons : \`== != < > <= >=\` (résultat 1 ou 0) ; logique : \`! && ||\`.
- \`<math.h>\` : \`sqrt\`, \`pow\`, \`fabs\`, \`floor\`, \`ceil\`… ; \`x += 6\` équivaut à \`x = x + 6\`.`,
          definitions: [
            { term: "Expression", definition: "Une combinaison d'opérateurs et d'opérandes (constantes, variables, expressions) qui a une valeur." },
            { term: "Priorité", definition: "L'ordre dans lequel les opérateurs d'une expression sont évalués." },
            { term: "Modulo (%)", definition: "Le reste de la division entière : 17 % 5 vaut 2." },
            { term: "Incrémentation", definition: "L'ajout de 1 à une variable : i++ ou ++i." },
            { term: "Opérateur logique", definition: "! (non), && (et), || (ou) : ils combinent des conditions." },
          ],
          examples: `**Le ticket de caisse.** Pour 3 articles à 2 € et un sac à 1 €, la caisse calcule \`3*2+1\` = 7 € : la multiplication passe avant l'addition. Si elle calculait de gauche à droite sans priorité, \`3*(2+1)\` donnerait 9 € : la priorité des opérateurs a des conséquences concrètes.`,
          pitfalls: `- **Confondre \`=\` et \`==\`** : \`if (a = 0)\` affecte 0 à a (condition toujours fausse) ; il faut \`if (a == 0)\`.
- **Diviser deux entiers en attendant un réel** : \`5/2\` vaut 2 en C ; écrivez \`5.0/2\` ou \`(float)5/2\`.
- **Confondre \`&&\` et \`&\`** : le premier est logique, le second agit bit à bit.`,
          check: [
            one("c-oper-1", "Que vaut l'expression 3 + 5 * 3 ?", "18", ["24", "15", "11"], "La multiplication est prioritaire : 3 + 15."),
            one("c-oper-2", "Après i = 2; j = i++; que valent i et j ?", "i vaut 3 et j vaut 2", ["i vaut 3 et j vaut 3", "i vaut 2 et j vaut 2", "i vaut 2 et j vaut 3"], "En suffixe, la valeur est utilisée avant l'incrémentation."),
            one("c-oper-3", "En C, que vaut 7 / 2 si 7 et 2 sont des entiers ?", "3", ["3.5", "4", "1"], "La division de deux entiers est entière."),
          ],
          exercises: [
            ex(
              "ex-oper-1",
              "comprehension",
              "moyen",
              "Évaluer des expressions",
              "Appliquer les priorités et les règles de la division en C.",
              `Avec \`int a = 7, b = 3;\` évaluez : \`a / b\` ; \`a % b\` ; \`a + b * 2\` ; \`(a + b) * 2\` ; \`a > b && b > 5\` ; \`!(a == 7) || b != 3\` ; \`-a + b\`.`,
              `- \`a / b\` = **2** (division entière).
- \`a % b\` = **1**.
- \`a + b * 2\` = 7 + 6 = **13**.
- \`(a + b) * 2\` = **20**.
- \`a > b && b > 5\` : 1 && 0 = **0** (faux).
- \`!(a == 7) || b != 3\` : 0 || 0 = **0** (faux).
- \`-a + b\` = −7 + 3 = **−4**.`,
            ),
            ex(
              "ex-oper-2",
              "manipulation",
              "difficile",
              "L'hypoténuse",
              "Utiliser les fonctions de math.h dans une expression.",
              `Écrivez l'instruction C qui calcule l'hypoténuse c d'un triangle rectangle à partir des deux côtés a et b (c = √(a² + b²)), avec les fonctions \`sqrt\` et \`pow\`. Quelle directive faut-il ajouter ?`,
              `\`\`\`c
#include <math.h>
…
c = sqrt(pow(a, 2) + pow(b, 2));
\`\`\`

Il faut inclure \`<math.h>\`. Pour a = 3 et b = 4, c vaut 5. On peut aussi écrire \`sqrt(a*a + b*b)\`.`,
            ),
          ],
        },
      ],
    },
    {
      slug: "instructions-de-base",
      title: "Les instructions de base",
      description: "Affectation, trace, entrées/sorties et séquence.",
      lessons: [
        {
          slug: AFFECT,
          title: "L'affectation et la trace d'un algorithme",
          summary: "Ranger une valeur dans une variable, et suivre pas à pas la mémoire et l'écran : la trace.",
          objectives: [
            "Écrire une affectation en pseudo-code et en C",
            "Distinguer l'affectation et le test d'égalité",
            "Faire la trace d'un algorithme",
            "Permuter deux variables",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 52-54",
          body: `L'**affectation** modifie la valeur d'une variable, ou l'initialise. En pseudo-code, son symbole est \`<-\`, qui se lit « **reçoit** » ; dans tous les langages de programmation, c'est \`=\`.

\`\`\`text
variable = variable | expression | constante ;
\`\`\`

L'affectation se fait en **deux temps** :

1. **calculer** la valeur de l'expression de droite ;
2. **ranger** cette valeur dans la case mémoire identifiée par le nom de la variable.

\`\`\`c
x = 12; y = 2*x + 1; p = 2*PI*r; d = (a+b)/c; rep = 'N';
\`\`\`

:::info
Ce qui est à droite du symbole d'affectation doit être **compatible avec le type** de la variable de gauche. Le C distingue l'**affectation** \`=\` de l'**égalité** mathématique \`==\`. Une variable peut être initialisée dès sa déclaration : \`int i = 0;\`.
:::

## La trace d'un algorithme

Faire la **trace** d'un programme, c'est l'exécuter **pas à pas**, en observant ce qui se passe dans la **mémoire centrale** et sur l'**écran**. Comme l'affectation modifie le contenu d'une case mémoire, la trace montre les changements au fur et à mesure.

![La trace : la mémoire et l'écran](illus:trace-memoire-ecran)

## Exemple : permuter deux variables

On veut échanger le contenu de x = 12 et y = 32.

**a) Sans variable auxiliaire**, avec des additions et des soustractions. Avancez instruction par instruction :

![Trace : permutation sans variable auxiliaire](widget:trace-permutation)

**b) Avec une variable auxiliaire z**, la méthode la plus courante :

![Trace : permutation avec une variable auxiliaire](widget:trace-permutation-aux)

:::attention
On ne peut pas écrire simplement \`x <- y; y <- x;\` : après la première instruction, l'ancienne valeur de x est **perdue**, et les deux variables valent 32. C'est pourquoi on garde une copie dans z.
:::

## D'autres traces

Quelles sont les valeurs de A et B après ces instructions ?

![Trace : une suite d'affectations](widget:trace-affectations)

:::correction
Dans cette trace, le support indique B = 49 après \`B <- A*A - A*2 + 4\` avec A = 5. Le calcul exact donne **25 − 10 + 4 = 19**. Les valeurs finales sont donc A = 24 et B = 5.
:::

Que fait cet algorithme ? Donnez les valeurs finales de A, B et C :

![Trace : valeurs finales de A, B et C](widget:trace-affectations-b)`,
          recap: `- L'**affectation** \`<-\` (pseudo-code) ou \`=\` (C) : on **calcule** l'expression, puis on **range** la valeur.
- \`=\` affecte, \`==\` compare.
- La **trace** suit pas à pas la **mémoire** et l'**écran**.
- Pour **permuter** x et y : \`z <- x; x <- y; y <- z;\`.`,
          definitions: [
            { term: "Affectation", definition: "L'instruction qui range la valeur d'une expression dans une variable : x <- 12 en pseudo-code, x = 12 en C." },
            { term: "Initialisation", definition: "La première affectation d'une variable, possible dès sa déclaration : int i = 0;" },
            { term: "Trace", definition: "L'exécution pas à pas d'un algorithme, en notant l'évolution de la mémoire et de l'écran." },
            { term: "Variable auxiliaire", definition: "Une variable temporaire qui garde une copie de valeur, par exemple pour une permutation." },
          ],
          examples: `**Échanger le contenu de deux verres.** Un verre de jus et un verre d'eau : pour les échanger, vous avez besoin d'un troisième verre vide. Versez le jus dans le verre vide, l'eau dans le premier verre, puis le jus dans le second. Le troisième verre est la variable auxiliaire z.`,
          pitfalls: `- **Lire \`x <- x + 1\` comme une équation fausse.** Ce n'est pas une égalité : x reçoit son ancienne valeur plus 1.
- **Inverser les côtés** : \`12 <- x\` n'a pas de sens ; la variable est toujours à gauche.
- **Utiliser une variable non initialisée** : son contenu est indéterminé, la trace l'indique par « ? ».`,
          check: [
            one("c-affect-1", "Comment se lit x <- 12 ?", "x reçoit 12", ["x est égal à 12", "12 reçoit x", "x est comparé à 12"], "La flèche indique le sens du transfert."),
            one("c-affect-2", "Pourquoi x <- y; y <- x; ne permute-t-il pas x et y ?", "L'ancienne valeur de x est perdue à la première instruction", ["Il faut écrire = au lieu de <-", "Les variables doivent être des réels", "L'ordre des instructions n'a pas d'importance"], "Il faut une copie dans une variable auxiliaire."),
            tf("c-affect-3", "Dans une affectation, l'expression de droite est calculée avant d'être rangée dans la variable.", true, "L'affectation se fait en deux temps."),
          ],
          exercises: [
            ex(
              "ex-affect-1",
              "comprehension",
              "moyen",
              "Faire une trace à la main",
              "Suivre l'évolution des variables instruction par instruction.",
              `Faites la trace de ces instructions et donnez les valeurs finales :

\`\`\`algo
a <- 3;
b <- a + 4;
a <- b * 2;
b <- b - a;
a <- a + b;
\`\`\``,
              `| Instruction | a | b |
| --- | --- | --- |
| a <- 3 | 3 | ? |
| b <- a + 4 | 3 | 7 |
| a <- b * 2 | 14 | 7 |
| b <- b - a | 14 | −7 |
| a <- a + b | 7 | −7 |

Valeurs finales : **a = 7** et **b = −7**.`,
            ),
            ex(
              "ex-affect-2",
              "manipulation",
              "difficile",
              "Faire tourner trois variables",
              "Généraliser la permutation avec une variable auxiliaire.",
              `Écrivez les affectations qui font « tourner » trois variables : a prend la valeur de b, b celle de c, et c l'ancienne valeur de a. Avec a = 1, b = 2, c = 3, on doit obtenir a = 2, b = 3, c = 1.`,
              `\`\`\`algo
z <- a;
a <- b;
b <- c;
c <- z;
\`\`\`

Une seule variable auxiliaire suffit : elle garde la valeur de a, la seule qui serait perdue.`,
            ),
          ],
        },
        {
          slug: ES,
          title: "Entrées, sorties et séquence",
          summary: "Lire et Ecrire, scanf, printf, getchar, putchar et leurs formats ; la séquence ; un algorithme complet traduit en C.",
          objectives: [
            "Lire des données avec scanf et getchar",
            "Afficher des résultats avec printf et putchar",
            "Choisir le bon format (%d, %f, %c, %s…)",
            "Traduire un algorithme séquentiel complet en C",
          ],
          durationMinutes: 20,
          sourcePages: "ASD1 54-60",
          body: `Les instructions d'**entrée/sortie** lisent et écrivent des données, en général depuis le **clavier** et vers l'**écran**. En C, les plus courantes sont les fonctions standard **scanf** et **printf**, qui utilisent les flux standard **stdin** (le clavier) et **stdout** (l'écran). Il faut inclure \`<stdio.h>\`.

![Entrées et sorties](illus:entrees-sorties)

## L'instruction d'entrée

En pseudo-code : \`Lire(paramètre1, paramètre2, …, paramètren);\`, où chaque paramètre est une **variable**. En C, on donne les **adresses** des variables, avec l'opérateur **&** :

\`\`\`c
#include <stdio.h>
…
scanf("format", &parametre1, &parametre2, …, &parametren);
\`\`\`

La lecture se fait en deux temps : **récupérer** la valeur tapée, puis la **ranger** dans la case mémoire de la variable. Le **&** est omis lorsque la variable est une chaîne de caractères (module 8).

Pour lire **un seul caractère**, on utilise \`getchar()\` :

\`\`\`c
char c;
c = getchar();   // lit un caractère au clavier et le range dans c
scanf("%c", &c); // instruction équivalente
\`\`\`

## L'instruction de sortie

En pseudo-code : \`Ecrire(paramètre1, …, paramètren);\`. En C :

\`\`\`c
printf("format", parametre1, parametre2, …, parametren);
\`\`\`

où un paramètre est une variable, une expression ou une constante (un nombre ou un message). Pour une expression, l'écriture se fait en deux temps : **évaluer** l'expression, puis **écrire** son résultat.

Le **format** indique la représentation de chaque valeur, avec la syntaxe **%lettre** :

| Symbole | Type |
| --- | --- |
| \`%d\` ou \`%i\` | entier relatif |
| \`%u\` | entier naturel (unsigned) |
| \`%o\` | entier exprimé en octal |
| \`%x\` | entier exprimé en hexadécimal |
| \`%c\` | caractère |
| \`%s\` | chaîne de caractères |
| \`%f\` ou \`%e\` | réel en notation décimale ou exponentielle |

Pour le type \`long\`, on utilise \`%ld\`, \`%li\`, \`%lu\`, \`%lo\`, \`%lx\` ; pour \`double\`, \`%le\` ou \`%lf\` ; pour \`long double\`, \`%Le\` ou \`%Lf\`. On peut préciser le nombre de décimales : \`%.2f\` affiche deux chiffres après la virgule.

Pour écrire **un seul caractère**, on utilise \`putchar(c)\`, équivalent à \`printf("%c", c)\`.

:::info
En **C++**, la bibliothèque standard \`std\` fournit les flux **cin** (entrée, le clavier, équivalent de stdin) et **cout** (sortie, l'écran, équivalent de stdout). Le mot \`endl\` passe à la ligne.

\`\`\`cpp
#include <iostream>
using namespace std;
int main ()
{
  float variable1, variable2;
  cout << "entrez 2 valeurs : ";
  cin >> variable1 >> variable2;
  cout << variable1 << variable2 << endl; // affichage avec retour à la ligne
}
\`\`\`
:::

## La séquence

La **séquence** est une suite d'instructions exécutées **l'une après l'autre, dans l'ordre où elles apparaissent**, sans rupture. Par défaut, les instructions d'un programme sont exécutées en séquence.

\`\`\`text
instruction1 ;
instruction2 ;
…
instructionn ;
\`\`\`

Dans la suite du cours, le mot **instructions** désigne toute séquence d'instructions.

## Construire un algorithme simple, puis le traduire en C

**Exemple** : calculer la surface d'un rectangle.

\`\`\`algo
Algorithme Sequence;
Var longueur, largeur, surface : réel;
Début
  Ecrire('Entrer la longueur et la largeur du rectangle : ');
  Lire(longueur, largeur);
  surface <- longueur * largeur;
  Ecrire('Surface = ', surface);
Fin.
\`\`\`

Représenter un algorithme par un programme demande trois étapes : les **déclarations** (variables et constantes), le **traitement** (les opérations) et les **entrées/sorties** (saisie des données, affichage des résultats).

\`\`\`c
#include <stdio.h>
int main() {
  float longueur, largeur, surface;
  printf("Entrer la longueur et la largeur du rectangle : ");
  scanf("%f%f", &longueur, &largeur);
  surface = longueur * largeur;
  printf("Surface = %f\\n", surface);
  return 0;
}
\`\`\`

Reprenons l'algorithme de la surface d'un cercle, et traduisons-le en C, d'abord avec \`Pi*r*r\`, puis avec la fonction \`pow\` de \`<math.h>\` :

\`\`\`c
#include <stdio.h>
#include <math.h>
#define Pi 3.1415
int main() {
  float r, surf;
  printf("Entrer le rayon : ");
  scanf("%f", &r);
  surf = Pi*pow(r, 2);
  printf("Surface du cercle = %f\\n", surf);
  return 0;
}
\`\`\`

\`\`\`console
Entrer le rayon : 2
Surface du cercle = 12.566000
\`\`\`

:::correction
Le support écrit \`floar r,surf;\` dans ces programmes : il faut lire **\`float r, surf;\`**.
:::`,
          recap: `- \`scanf("format", &variable)\` lit au clavier ; \`printf("format", valeur)\` affiche à l'écran ; \`#include <stdio.h>\`.
- Formats : \`%d\` entier, \`%f\` réel, \`%c\` caractère, \`%s\` chaîne ; \`%.2f\` pour 2 décimales.
- \`getchar()\` et \`putchar(c)\` lisent et écrivent un caractère.
- La **séquence** : les instructions s'exécutent dans l'ordre où elles sont écrites.
- Traduire un algorithme : **déclarations**, **traitement**, **entrées/sorties**.`,
          definitions: [
            { term: "scanf", definition: "La fonction C qui lit des données au clavier selon un format et les range aux adresses données (&variable)." },
            { term: "printf", definition: "La fonction C qui affiche des valeurs à l'écran selon un format." },
            { term: "Format", definition: "La description de la représentation d'une valeur, écrite %lettre : %d, %f, %c, %s…" },
            { term: "Séquence", definition: "Une suite d'instructions exécutées l'une après l'autre, dans l'ordre où elles apparaissent." },
            { term: "stdin et stdout", definition: "Les flux standard d'entrée (le clavier) et de sortie (l'écran)." },
          ],
          examples: `**Un guichet automatique.** Il affiche « Entrez votre code » (\`printf\`), attend que vous le tapiez (\`scanf\`), vérifie, puis affiche votre solde avec deux décimales (\`printf("%.2f", solde)\`). Chaque étape attend la précédente : c'est une séquence.`,
          pitfalls: `- **Oublier le &** devant la variable dans \`scanf\` (sauf pour une chaîne).
- **Utiliser le mauvais format** : \`printf("%d", 3.5)\` affiche une valeur absurde ; un réel s'affiche avec \`%f\`.
- **Oublier \`\\n\`** : sans retour à la ligne, les affichages se collent les uns aux autres.`,
          check: [
            one("c-es-1", "Quel format utiliser pour afficher un réel avec printf ?", "%f", ["%d", "%c", "%s"], "%d est réservé aux entiers."),
            one("c-es-2", "Pourquoi écrit-on &x dans scanf(\"%d\", &x) ?", "scanf a besoin de l'adresse de x pour y ranger la valeur lue", ["Pour afficher x", "Pour déclarer x", "Par simple convention"], "L'opérateur & donne l'adresse de la variable."),
            one("c-es-3", "Que fait putchar(c) ?", "Il affiche le caractère contenu dans c", ["Il lit un caractère", "Il efface l'écran", "Il compare deux caractères"], "Il équivaut à printf(\"%c\", c)."),
          ],
          exercises: [
            ex(
              "ex-es-1",
              "manipulation",
              "moyen",
              "Le prix TTC en C",
              "Écrire un programme C séquentiel complet avec scanf et printf.",
              `Écrivez un programme C qui lit le prix hors taxe d'un article et la quantité achetée, puis affiche le prix total TTC avec deux décimales (TVA de 18 %, définie par #define).`,
              `\`\`\`c
#include <stdio.h>
#define TVA 0.18

int main()
{
  float prixHT, total;
  int quantite;
  printf("Prix hors taxe et quantite : ");
  scanf("%f%d", &prixHT, &quantite);
  total = prixHT * quantite * (1 + TVA);
  printf("Prix total TTC = %.2f\\n", total);
  return 0;
}
\`\`\`

\`\`\`console
Prix hors taxe et quantite : 1500 3
Prix total TTC = 5310.00
\`\`\``,
            ),
            ex(
              "ex-es-2",
              "manipulation",
              "difficile",
              "Afficher un caractère et son code",
              "Combiner getchar, printf et les formats %c et %d.",
              `Écrivez un programme qui lit un caractère avec \`getchar\` et affiche ce caractère, son code ASCII en décimal et en hexadécimal.`,
              `\`\`\`c
#include <stdio.h>

int main()
{
  char c;
  printf("Tapez un caractere : ");
  c = getchar();
  printf("Caractere %c : code %d (hexadecimal %x)\\n", c, c, c);
  return 0;
}
\`\`\`

\`\`\`console
Tapez un caractere : A
Caractere A : code 65 (hexadecimal 41)
\`\`\`

Un \`char\` étant un entier, le même octet s'affiche comme un caractère (\`%c\`) ou comme un nombre (\`%d\`, \`%x\`).`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("donnees-et-instructions-de-base", "Données, opérateurs et instructions de base", [
    at(NUM, "facile")(one("m5-q1", "Quel type choisir pour une température de -3,5 degrés ?", "float", ["int", "unsigned int", "char"], "Une valeur décimale et négative demande un réel.")),
    at(NUM, "moyen")(one("m5-q2", "Combien d'octets occupe un double ?", "8", ["4", "2", "10"], "float : 4, double : 8, long double : 10.")),
    at(CHAR, "facile")(one("m5-q3", "Quel caractère marque la fin d'une chaîne en C ?", "'\\0'", ["'\\n'", "'\\t'", "'.'"], "Le caractère nul.")),
    at(OPER, "moyen")(one("m5-q4", "Que vaut 17 % 5 ?", "2", ["3", "3.4", "5"], "17 = 5 × 3 + 2.")),
    at(OPER, "moyen")(one("m5-q5", "Que vaut (3 + 5) * 3 ?", "24", ["18", "17", "11"], "Les parenthèses sont évaluées d'abord.")),
    at(AFFECT, "moyen")(one("m5-q6", "Après x <- 5; x <- x * 2 + 1; que vaut x ?", "11", ["5", "10", "12"], "x reçoit 5 × 2 + 1.")),
    at(ES, "facile")(one("m5-q7", "Quelle fonction affiche des données à l'écran en C ?", "printf", ["scanf", "getchar", "include"], "scanf lit, printf écrit.")),
  ]),
  exam: moduleExam("donnees-et-instructions-de-base", "Données, opérateurs et instructions de base", 5, [
    at(NUM, "moyen")(one("m5-e1", "Quelle est la valeur maximale d'un short int signé sur 2 octets ?", "32 767", ["65 535", "2 147 483 647", "255"], "2¹⁵ − 1 = 32 767.")),
    at(NUM, "difficile")(one("m5-e2", "Avec int i = 32, j = 6; que vaut (float)i/j ?", "Environ 5,33", ["5", "6", "0"], "Le cast rend la division réelle : 32/6 ≈ 5,33.")),
    at(CHAR, "moyen")(one("m5-e3", "Combien de caractères le code ASCII d'origine permettait-il de coder ?", "128, sur 7 bits", ["256, sur 8 bits", "26", "65 536"], "Il a ensuite été étendu à 8 bits (256 caractères).")),
    at(CHAR, "moyen")(one("m5-e4", "Que permet typedef float reel; ?", "D'utiliser reel comme nom du type float", ["De convertir un float en entier", "De déclarer une constante", "De créer une structure"], "typedef donne un nouveau nom à un type.")),
    at(OPER, "facile")(one("m5-e5", "Quel opérateur teste l'égalité en C ?", "==", ["=", "<-", "!="], "= est l'affectation.")),
    at(OPER, "difficile")(one("m5-e6", "Après i = 2; j = --i; que valent i et j ?", "i vaut 1 et j vaut 1", ["i vaut 1 et j vaut 2", "i vaut 2 et j vaut 1", "i vaut 2 et j vaut 2"], "En préfixe, on décrémente puis on utilise.")),
    at(OPER, "moyen")(one("m5-e7", "Que vaut l'expression logique 5 + 3 >= 7 ET NON(5 - 3 = 8) ?", "Vrai", ["Faux", "8", "On ne peut pas savoir"], "Vrai ET NON(faux) = vrai ET vrai = vrai.")),
    at(AFFECT, "moyen")(one("m5-e8", "Quelle suite d'instructions permute correctement x et y ?", "z <- x; x <- y; y <- z;", ["x <- y; y <- x;", "y <- x; x <- y;", "z <- x; y <- z; x <- y;"], "La variable auxiliaire garde l'ancienne valeur de x.")),
    at(AFFECT, "difficile")(one("m5-e9", "Avec x = 12 et y = 32, après x <- x + y; y <- x - y; x <- x - y; que valent x et y ?", "x = 32 et y = 12", ["x = 44 et y = 12", "x = 12 et y = 32", "x = 32 et y = 44"], "C'est la permutation sans variable auxiliaire.")),
    at(ES, "moyen")(one("m5-e10", "Quel format affiche un entier en hexadécimal ?", "%x", ["%o", "%d", "%h"], "%o est l'octal.")),
    at(ES, "moyen")(many("m5-e11", "Quelles instructions lisent un caractère dans la variable c ?", ["c = getchar();", "scanf(\"%c\", &c);"], ["putchar(c);", "printf(\"%c\", c);"], "putchar et printf écrivent.")),
  ]),
};
