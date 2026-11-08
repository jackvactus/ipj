import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const PROG = "programme-et-traducteurs";
const PREPRO = "langage-c-et-preprocesseur";
const STRUCT = "structure-programme-c";

export const m04: SeedModule = {
  slug: "programmer-en-c",
  title: "Du pseudo-code au langage C",
  description:
    "Passer de l'algorithme au programme : langages de programmation, compilateur et interpréteur, histoire du C, préprocesseur, structure d'un programme et compilation avec gcc.",
  objectives: [
    "Distinguer langage de bas niveau et de haut niveau, compilateur et interpréteur",
    "Situer le langage C dans l'histoire et connaître ses mots-clés",
    "Utiliser les directives #include et #define",
    "Écrire, compiler et exécuter un programme C complet",
  ],
  illustration: "chaine-compilation",
  coverImage: "document-ecran",
  chapters: [
    {
      slug: "notion-de-programme",
      title: "La notion de programme",
      description: "Des langages de programmation au langage C.",
      lessons: [
        {
          slug: PROG,
          title: "Programmes, langages et traducteurs",
          summary: "Ce qu'est un programme, les niveaux de langage, et la différence entre compilateur et interpréteur.",
          objectives: [
            "Définir un programme",
            "Distinguer langage de bas niveau et de haut niveau",
            "Décrire les étapes de la résolution d'un problème par ordinateur",
            "Comparer compilateur et interpréteur",
          ],
          durationMinutes: 14,
          sourcePages: "ASD1 36-38",
          body: `Un **programme** est la **traduction d'un algorithme** dans un langage formel que la machine peut comprendre et exécuter. Ce langage est un **langage de programmation** : il est régi par une **syntaxe** aussi stricte que celle du langage naturel. Instructions et déclarations doivent la respecter à la lettre.

Une fois écrit, l'algorithme devient un **programme source**, qui est **traduit**, puis **exécuté** par l'ordinateur.

![La résolution d'un problème par un ordinateur (figure 3.15)](illus:chaine-compilation)

## Bas niveau et haut niveau

- Un langage de **bas niveau**, comme le **langage d'assemblage** (assembleur), demande de maîtriser l'architecture de la machine. Il est déjà plus lisible que le binaire.
- Un langage de **haut niveau** fait complètement abstraction de l'architecture : Pascal, Fortran, Java… Il permet une programmation aisée et rapide.
- Le langage **C/C++** est parfois considéré comme de bas niveau, car il donne accès à la mémoire, mais bien moins que l'assembleur.

## Un peu d'histoire

Le premier véritable langage de programmation est le **FORTRAN** (*FORmula TRANslation*), dédié au calcul scientifique, mis au point sur l'IBM 701. Ont suivi **COBOL** (*COmmon Business-Oriented Language*), **ALGOL** (*ALGOrithmic Language*), **LISP** et **PROLOG** (dédiés à l'intelligence artificielle), puis **BASIC** (pour les débutants) et **Pascal** (pour l'enseignement). Aujourd'hui, il existe des centaines de langages ; **C/C++** et **Java** restent en haut de l'échelle, tandis que **Python** et **R** progressent.

## Le traducteur : compilateur ou interpréteur

Le **traducteur** prend le programme source en entrée et produit du **code objet** en langage machine, le seul que comprend la machine : le **binaire**.

![Compilateur et interpréteur](illus:compilateur-interpreteur)

| | Compilateur | Interpréteur |
| --- | --- | --- |
| Traduction | **tout le programme**, qui doit être complet | **instruction par instruction**, exécutée aussitôt |
| Résultat | un **code objet**, conservé dans un fichier | aucun code objet |
| Étape suivante | l'**édition des liens** produit un **exécutable** | rien : l'exécution est immédiate |
| Avantage | exécution rapide | on peut tester un programme en cours d'écriture |
| Exemples | Pascal, **C/C++**, Fortran | Basic, Lisp, Ruby, Python |

L'**édition des liens** relie entre eux les fichiers objets qui constituent le programme (souvent réparti en plusieurs fichiers) et les **bibliothèques** de fonctions prédéfinies. Elle produit un fichier **exécutable**.

Certains langages combinent les deux approches, comme **Python** et **Java** : le programme est d'abord compilé en un code intermédiaire, le **bytecode**, qui est ensuite interprété.`,
          recap: `- Un **programme** est la traduction d'un algorithme dans un langage de programmation, à la syntaxe stricte.
- Bas niveau (assembleur) / haut niveau (Pascal, Java) ; le C est entre les deux.
- Le **compilateur** traduit tout le programme en code objet, puis l'**édition des liens** produit l'exécutable.
- L'**interpréteur** traduit et exécute instruction par instruction. Le C est un langage **compilé**.`,
          definitions: [
            { term: "Programme source", definition: "Le texte du programme, écrit par le programmeur dans un langage de programmation." },
            { term: "Compilateur", definition: "Un traducteur qui transforme tout le programme source en code objet, en langage machine." },
            { term: "Interpréteur", definition: "Un traducteur qui traduit et exécute le programme instruction par instruction, sans produire de code objet." },
            { term: "Édition des liens", definition: "L'étape qui assemble les fichiers objets et les bibliothèques en un fichier exécutable." },
            { term: "Bytecode", definition: "Un code intermédiaire, proche du langage machine, produit par Java ou Python puis interprété." },
          ],
          examples: `**Traduire un livre ou un discours.** Le **compilateur** est un traducteur qui traduit tout le livre avant sa publication : la lecture est ensuite fluide. L'**interpréteur** est un interprète qui traduit une conférence phrase par phrase : on peut l'interrompre et corriger, mais c'est plus lent.`,
          pitfalls: `- **Croire que le compilateur exécute le programme.** Il le traduit ; c'est l'exécutable produit qui s'exécute.
- **Oublier l'édition des liens.** Un code objet seul ne s'exécute pas : il lui manque les fonctions des bibliothèques, comme \`printf\`.
- **Penser qu'un langage interprété n'a pas de syntaxe stricte.** Toute erreur de syntaxe arrête la traduction.`,
          check: [
            one("c-prog-1", "Le langage C est :", "Compilé", ["Interprété", "Un langage d'assemblage", "Un pseudo-code"], "Le compilateur traduit tout le programme avant l'exécution."),
            one("c-prog-2", "Que produit l'édition des liens ?", "Un fichier exécutable", ["Un programme source", "Un algorithme", "Du bytecode"], "Elle assemble les fichiers objets et les bibliothèques."),
            tf("c-prog-3", "FORTRAN est le premier véritable langage de programmation.", true, "FORmula TRANslation, pour le calcul scientifique."),
          ],
          exercises: [
            ex(
              "ex-prog-1",
              "classement",
              "facile",
              "Compilé ou interprété ?",
              "Distinguer les langages compilés et interprétés cités dans le support.",
              `Classez ces langages selon le support : C, Python, Pascal, Lisp, Fortran, Ruby, C++, Basic.`,
              `- **Compilés** : C, C++, Pascal, Fortran.
- **Interprétés** : Python, Lisp, Ruby, Basic.

Python est en réalité mixte : il compile d'abord en bytecode, puis l'interprète.`,
            ),
            ex(
              "ex-prog-2",
              "comprehension",
              "moyen",
              "Les étapes de la résolution d'un problème",
              "Décrire la chaîne qui va du problème au résultat.",
              `Remettez dans l'ordre : édition des liens ; écriture du programme source ; exécution ; analyse du problème et écriture de l'algorithme ; compilation en code objet.`,
              `1. Analyse du problème et écriture de l'**algorithme**.
2. Écriture du **programme source** (codage).
3. **Compilation** en code objet.
4. **Édition des liens** : assemblage avec les bibliothèques.
5. **Exécution**, qui produit le résultat.`,
            ),
          ],
        },
        {
          slug: PREPRO,
          title: "Le langage C et son préprocesseur",
          summary: "L'histoire du C, ses 32 mots-clés, et les directives du préprocesseur : #define, #include, compilation conditionnelle, macros.",
          objectives: [
            "Situer la création et la normalisation du C",
            "Reconnaître les mots-clés du C",
            "Utiliser #define et #include",
            "Comprendre la compilation conditionnelle et les macros",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 38-42",
          body: `## Un peu d'histoire

Le langage **C** est un langage **compilé**, conçu en **1972** par **Dennis Ritchie** et **Ken Thompson** aux **Bell Labs** (laboratoires de la compagnie Bell Telephone, aux États-Unis), pour écrire le système d'exploitation **UNIX**.

| Année | Étape |
| --- | --- |
| 1978 | **Brian Kernighan** et **Dennis Ritchie** publient *The C Programming Language*, la définition classique du C (dite K&R) |
| 1983 | L'**ANSI** (American National Standard Institute) décide de normaliser le C |
| 1989 | Naissance de l'**ANSI-C**, repris par l'ISO : la norme **C89** (ou C90) |
| 1983-1985 | **Bjarne Stroustrup** crée le **C++** aux Bell Labs : une extension du C qui ajoute la programmation orientée objet |
| 1999 | La norme **C99** comble certaines lacunes du C |

:::miseajour
Depuis, de nouvelles normes sont parues : **C11** (2011), **C17** (2018) et **C23** (2024).
:::

## La compilation en deux phases

Le compilateur C procède en deux phases :

1. Le **préprocesseur** effectue un pré-traitement purement **textuel** du code source, guidé par des **directives** : il remplace des chaînes de caractères et des macros, et inclut les fichiers d'en-tête des bibliothèques.
2. La **compilation** proprement dite traduit le texte obtenu en langage machine : le **code objet**.

## Les mots-clés

Le C compte **32 mots-clés** (mots réservés), qui ne peuvent pas servir d'identificateurs :

\`\`\`text
auto     double   int      struct   break    else     long     switch
case     enum     register typedef  char     extern   return   union
const    float    short    unsigned continue for      signed   void
default  goto     sizeof   volatile do       if       static   while
\`\`\`

## Les directives du préprocesseur

Elles commencent par le symbole **#**, s'écrivent **une par ligne**, en début de ligne.

**#define** définit une constante ou une macro : chaque occurrence du nom est remplacée par sa valeur avant la compilation.

\`\`\`c
# define PI 3.1415
# define Taille_Max 100
# define epsilon 0.1E-12
\`\`\`

Par convention, le nom d'une macro est écrit en **majuscules**, pour la distinguer d'une variable.

**#include** inclut le texte d'un fichier, le plus souvent un **fichier d'en-tête** (extension **.h**, *header*) :

\`\`\`c
# include <stdio.h>  // bibliothèque standard des entrées/sorties
# include <string.h> // bibliothèque des chaînes de caractères
# include "fonc.h"   // fichier écrit par le programmeur
\`\`\`

Avec \`< >\`, le fichier est cherché dans le répertoire système (\`/usr/include\` sous Linux) ; avec \`" "\`, dans le répertoire courant. L'option \`-I\` de \`gcc\` ajoute d'autres répertoires de recherche.

**La compilation conditionnelle** compile ou ignore un morceau de code selon une condition :

\`\`\`c
#if expression1
   code1
#elif expression2
   code2
#else
   code0
#endif

#ifdef TailleMax   // si la constante est définie…
   code1
#else
   code2
#endif
\`\`\`

\`#ifndef\` teste au contraire qu'une constante n'est **pas** définie (*if not defined*).

**Autres directives** :

- \`#undef TailleMax\` annule la définition d'une macro ;
- \`#pragma\` donne des ordres propres à un compilateur ;
- \`#error message\` arrête la compilation avec un message personnalisé, dans un bloc \`#if\` ou \`#ifdef\` ;
- \`#line 42 "monfichier.c"\` modifie le numéro de ligne courant et le nom de fichier.

:::correction
Le support écrit \`#line error message\` : la directive qui arrête la compilation est **\`#error message\`**.
:::

## Les macros prédéfinies

| Macro | Signification |
| --- | --- |
| \`__LINE__\` | numéro de la ligne courante |
| \`__func__\` | nom de la fonction courante |
| \`__FILE__\` | nom du fichier en cours de traitement |
| \`__DATE__\` | date de compilation, sous la forme "Mmm jj aaaa" |
| \`__TIME__\` | heure de compilation, sous la forme "hh:mm:ss" |
| \`__STDC__\` | vaut 1 si le compilateur est conforme à la norme ANSI |
| \`__STDC_VERSION__\` | vaut 199901L pour la norme C99 |

\`\`\`c
#include <stdio.h>
int main()
{ printf("C'est la ligne %d du fichier %s\\n", __LINE__, __FILE__);
}
\`\`\`

## Les macros avec paramètres

Une macro peut prendre des paramètres, entre parenthèses, comme une fonction :

\`\`\`c
#define SIGNE(x) (x >= 0 ? 1 : -1)
#define DIFF_POS(x,y) (x > y ? x-y : y-x)
\`\`\`

Le préprocesseur remplace \`SIGNE(a)\` par \`(a >= 0 ? 1 : -1)\` et \`DIFF_POS(a,b)\` par \`(a > b ? a-b : b-a)\`.

:::attention
Les directives du préprocesseur **ne se terminent pas par un point-virgule**. C'est la convention du C pour distinguer une instruction du programme d'une directive.
:::`,
          recap: `- Le **C** est créé en **1972** par **Ritchie** et **Thompson** (Bell Labs) pour UNIX ; normes **C89** et **C99**.
- Deux phases : le **préprocesseur** (traitement textuel), puis la **compilation**.
- \`#define\` : constantes et macros ; \`#include\` : fichiers d'en-tête ; \`#if\`, \`#ifdef\`, \`#ifndef\` : compilation conditionnelle.
- Les directives commencent par **#** et **ne finissent pas par ;**.`,
          definitions: [
            { term: "Préprocesseur", definition: "La première phase de la compilation C : un traitement textuel du source guidé par les directives #." },
            { term: "Directive", definition: "Une ligne commençant par #, destinée au préprocesseur, comme #include ou #define." },
            { term: "Fichier d'en-tête", definition: "Un fichier .h qui déclare les fonctions d'une bibliothèque, comme stdio.h ou math.h." },
            { term: "Macro", definition: "Un nom défini par #define, remplacé par sa valeur ou son expression avant la compilation." },
            { term: "Mot-clé", definition: "Un mot réservé du langage, comme int ou while, interdit comme identificateur." },
          ],
          examples: `**Le correcteur automatique d'un traitement de texte.** Avant d'imprimer, il remplace « PI » par « 3.1415 » partout dans le document : c'est le travail du préprocesseur avec \`#define PI 3.1415\`. Le texte est modifié avant d'être « compilé » à l'impression.`,
          pitfalls: `- **Terminer une directive par un point-virgule** : \`#define PI 3.14;\` remplace PI par « 3.14; », ce qui provoque des erreurs.
- **Oublier \`#include <stdio.h>\`** avant d'utiliser \`printf\` ou \`scanf\`.
- **Utiliser un mot-clé comme nom de variable** : \`int float;\` est refusé.`,
          check: [
            one("c-prepro-1", "Qui a conçu le langage C en 1972 ?", "Dennis Ritchie et Ken Thompson", ["Bjarne Stroustrup", "Niklaus Wirth", "Bill Gates"], "Aux Bell Labs, pour écrire UNIX."),
            one("c-prepro-2", "Que fait la directive #include <stdio.h> ?", "Elle inclut le fichier d'en-tête de la bibliothèque d'entrées/sorties", ["Elle définit une constante", "Elle compile le programme", "Elle affiche un texte"], "printf et scanf sont déclarées dans stdio.h."),
            tf("c-prepro-3", "Une directive du préprocesseur se termine par un point-virgule.", false, "Justement non : c'est ce qui la distingue d'une instruction."),
          ],
          exercises: [
            ex(
              "ex-prepro-1",
              "comprehension",
              "moyen",
              "Que devient ce code après le préprocesseur ?",
              "Comprendre la substitution textuelle des macros.",
              `Avec les directives \`#define TVA 0.18\` et \`#define DIFF_POS(x,y) (x > y ? x-y : y-x)\`, que devient chaque ligne après le passage du préprocesseur ?

\`\`\`c
prix = ht * (1 + TVA);
ecart = DIFF_POS(a, b);
\`\`\``,
              `\`\`\`c
prix = ht * (1 + 0.18);
ecart = (a > b ? a-b : b-a);
\`\`\`

Le préprocesseur ne calcule rien : il **remplace du texte**. Le calcul aura lieu à l'exécution.`,
            ),
          ],
        },
      ],
    },
    {
      slug: "premier-programme-c",
      title: "Un premier programme C",
      description: "La structure d'un programme et sa compilation.",
      lessons: [
        {
          slug: STRUCT,
          title: "Structure, compilation et exécution d'un programme C",
          summary: "La fonction main, return et exit, argc et argv, les commentaires, les blocs, et la commande gcc.",
          objectives: [
            "Décrire la structure d'un programme C",
            "Connaître les formes de la fonction main et le rôle de return",
            "Compiler et exécuter un programme avec gcc",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 42-45",
          body: `Tout programme C comporte une **en-tête** (les directives), une **partie déclarative** et un **corps** contenant les instructions. Le programme peut être réparti dans plusieurs fichiers, d'extension **.c** (source) et **.h** (en-têtes).

\`\`\`text
[Directives au préprocesseur]
[Déclarations des variables externes]
[Sous-programmes]
[int] main([int argc, char *argv[]])
{
  [Déclarations des variables internes]
  instructions;
  [return(statut);]
}
\`\`\`

![La structure d'un programme C](illus:structure-programme-c)

## La fonction main

Le programme principal \`main()\` est la **fonction principale**. Elle est **unique** et représente le **point de départ** de l'exécution ; elle peut appeler d'autres fonctions. Son en-tête prend en général l'une de ces formes :

\`\`\`c
int main()
int main(void)
int main(int argc, char *argv[])
\`\`\`

\`main\` renvoie un **entier** qui indique au système comment s'est déroulée l'exécution : **0** si tout s'est bien passé, une valeur non nulle en cas d'anomalie. La bibliothèque \`<stdlib.h>\` fournit deux constantes : **EXIT_SUCCESS** (0) et **EXIT_FAILURE** (1). L'instruction \`return(statut);\` peut être remplacée par un appel à la fonction \`exit(statut);\`, de prototype \`void exit(int statut);\`.

:::correction
Le support écrit \`main(char** argv, int argc)\` : l'ordre normalisé des paramètres est **\`int main(int argc, char *argv[])\`**.
:::

## Les arguments de la ligne de commande

\`argc\` contient le **nombre d'arguments**, y compris le nom du programme ; \`argv\` est un **tableau de chaînes** qui les contient. Avec les commandes suivantes :

\`\`\`console
> gcc pgcd.c -o pgcd
> ./pgcd 12 26
\`\`\`

le programme \`pgcd\` reçoit trois chaînes : \`argv[0]\` vaut "./pgcd", \`argv[1]\` vaut "12" et \`argv[2]\` vaut "26". Ici, \`argc\` vaut 3.

## Commentaires, instructions et blocs

- Les **commentaires** sont ignorés par le compilateur : \`//\` pour un commentaire d'une ligne, \`/* … */\` sur plusieurs lignes. Ils ne doivent pas être imbriqués.
- **Chaque instruction se termine par un point-virgule** \`;\`.
- Plusieurs instructions peuvent être regroupées dans un **bloc**, entre accolades \`{ … }\` : c'est une **instruction composée**, utilisée là où la syntaxe n'en accepte qu'une.

## Compiler et exécuter avec gcc

La commande **gcc** (*GNU Compiler Collection*) compile un programme C : \`gcc [options] fichiers\`.

| Option | Rôle |
| --- | --- |
| \`-o fichier\` | donne un nom au fichier produit |
| \`-Wall\` | affiche tous les avertissements (*warnings*) |
| \`-Werror\` | traite les avertissements comme des erreurs |
| \`-c\` | s'arrête au fichier objet (.o), avant l'édition des liens |
| \`-E\` | lance seulement le préprocesseur (fichier .i) |
| \`-S\` | s'arrête après la compilation, avant l'assemblage |
| \`-g\` | compile en mode débogage |
| \`-O1\`, \`-O2\`, \`-O3\` | active l'optimiseur |
| \`-std=c99\` | choisit la norme (c89, c99…) ; \`-ansi\` force l'ANSI-C |
| \`-I chemin\`, \`-l bibliothèque\` | répertoire d'en-têtes ; bibliothèque à lier (\`-lm\` pour math.h) |
| \`-v\` | mode bavard : affiche tout ce qui est fait |

Sans \`-o\`, gcc produit un fichier **a.out** sous Linux (un **.exe** sous Windows). On l'exécute avec \`./a.out\`, ou avec le nom choisi :

\`\`\`console
> gcc exemple.c -o exemple
> ./exemple
\`\`\`

## Un premier programme complet

\`\`\`c
#include <stdio.h>
#include <math.h>
#define PI 3.14159
int main()
{
  float rayon;
  printf("Quel est le rayon du cercle ? ");
  scanf("%f", &rayon);
  printf("Sa circonference est %f.", 2*PI*rayon);
  printf("\\nSon aire est %f.\\n", PI*pow(rayon,2));
  return 0;
}
\`\`\`

\`\`\`console
Quel est le rayon du cercle ? 4
Sa circonference est 25.132720.
Son aire est 50.265440.
\`\`\`

:::astuce
Sous Linux, ajoutez \`-lm\` pour lier la bibliothèque mathématique : \`gcc exemple.c -o exemple -lm\`. Le support utilise l'environnement **Dev-C++** sous Windows, qui s'en charge.
:::`,
          recap: `- Un programme C : **directives**, déclarations, puis la fonction **main**, unique point de départ.
- \`main\` renvoie **0** si tout va bien (EXIT_SUCCESS), une autre valeur sinon (EXIT_FAILURE).
- Instructions terminées par **;**, blocs entre **{ }**, commentaires \`//\` et \`/* */\`.
- Compiler : \`gcc prog.c -o prog\` ; exécuter : \`./prog\`.`,
          definitions: [
            { term: "main", definition: "La fonction principale d'un programme C, unique, où commence l'exécution." },
            { term: "Valeur de retour", definition: "L'entier renvoyé par main au système : 0 en cas de succès, une autre valeur en cas d'anomalie." },
            { term: "argc et argv", definition: "Le nombre d'arguments de la ligne de commande et le tableau de chaînes qui les contient." },
            { term: "Bloc", definition: "Des instructions entre accolades { }, traitées comme une seule instruction composée." },
            { term: "gcc", definition: "Le compilateur C du projet GNU : gcc fichier.c -o nom produit l'exécutable nom." },
          ],
          examples: `**Un script de lancement.** Quand vous tapez \`./pgcd 12 26\`, c'est comme remplir un formulaire au guichet : le premier champ (\`argv[0]\`) est le nom du service demandé, les suivants (\`argv[1]\`, \`argv[2]\`) sont vos données. \`argc\` compte les champs remplis.`,
          pitfalls: `- **Oublier le point-virgule** à la fin d'une instruction : c'est l'erreur de compilation la plus fréquente.
- **Oublier le & dans scanf** : \`scanf("%f", rayon)\` provoque un comportement imprévisible ; il faut l'adresse, \`&rayon\`.
- **Imbriquer des commentaires** : \`/* a /* b */ c */\` termine le commentaire au premier \`*/\`.
- **Écrire un deuxième main** dans le même programme : il ne peut y en avoir qu'un.`,
          check: [
            one("c-struct-1", "Que renvoie main quand le programme s'est bien déroulé ?", "0", ["1", "-1", "Rien"], "0, c'est-à-dire EXIT_SUCCESS."),
            one("c-struct-2", "Avec ./pgcd 12 26, que vaut argc ?", "3", ["2", "1", "26"], "Le nom du programme compte : ./pgcd, 12 et 26."),
            one("c-struct-3", "Quelle option de gcc donne un nom au fichier produit ?", "-o", ["-c", "-E", "-Wall"], "gcc exemple.c -o exemple."),
          ],
          exercises: [
            ex(
              "ex-struct-1",
              "manipulation",
              "facile",
              "Votre premier programme",
              "Écrire, compiler et exécuter un programme C complet.",
              `Écrivez un programme C qui affiche « Bonjour, je suis votre premier programme ! », puis compilez-le avec gcc et exécutez-le. Donnez les commandes utilisées.`,
              `\`\`\`c
#include <stdio.h>

int main()
{
  printf("Bonjour, je suis votre premier programme !\\n");
  return 0;
}
\`\`\`

\`\`\`console
> gcc bonjour.c -o bonjour
> ./bonjour
Bonjour, je suis votre premier programme !
\`\`\``,
            ),
            ex(
              "ex-struct-2",
              "identification",
              "moyen",
              "Trouver les erreurs",
              "Repérer les erreurs de syntaxe courantes d'un programme C.",
              `Ce programme contient quatre erreurs. Trouvez-les.

\`\`\`c
#include <stdio.h>;
#define PI 3.14159
int main()
{
  float r
  printf("Rayon ? ");
  scanf("%f", r);
  printf("Aire = %f\\n", PI*r*r);
  return 0;
\`\`\``,
              `1. \`#include <stdio.h>;\` : une directive ne se termine **pas** par un point-virgule.
2. \`float r\` : il manque le **point-virgule**.
3. \`scanf("%f", r)\` : il faut l'**adresse** de la variable, \`&r\`.
4. Il manque l'**accolade fermante** \`}\` de la fonction main.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("programmer-en-c", "Du pseudo-code au langage C", [
    at(PROG, "facile")(one("m4-q1", "Qu'est-ce qu'un programme ?", "La traduction d'un algorithme dans un langage de programmation", ["Un organigramme", "Un composant de l'ordinateur", "Une liste de données"], "Il est écrit dans un langage formel que la machine peut exécuter après traduction.")),
    at(PROG, "moyen")(one("m4-q2", "Quel traducteur traduit et exécute le programme instruction par instruction ?", "L'interpréteur", ["Le compilateur", "L'éditeur de liens", "Le préprocesseur"], "Aucun code objet n'est produit.")),
    at(PREPRO, "facile")(one("m4-q3", "Par quel symbole commencent les directives du préprocesseur ?", "#", ["//", "&", "%"], "#include, #define…")),
    at(PREPRO, "moyen")(one("m4-q4", "Que fait #ifndef TAILLE ?", "Il compile le code qui suit si TAILLE n'est pas définie", ["Il définit TAILLE", "Il supprime TAILLE", "Il affiche TAILLE"], "if not defined.")),
    at(PREPRO, "moyen")(tf("m4-q5", "Le C++ a été créé par Bjarne Stroustrup comme une extension du C.", true, "Il ajoute la programmation orientée objet.")),
    at(STRUCT, "facile")(one("m4-q6", "Comment écrit-on un commentaire d'une seule ligne en C ?", "Avec //", ["Avec #", "Avec (* *)", "Avec --"], "/* */ s'utilise sur plusieurs lignes.")),
    at(STRUCT, "moyen")(one("m4-q7", "Sans l'option -o, quel fichier gcc produit-il sous Linux ?", "a.out", ["main.exe", "programme.c", "a.o"], "On l'exécute avec ./a.out.")),
  ]),
  exam: moduleExam("programmer-en-c", "Du pseudo-code au langage C", 4, [
    at(PROG, "moyen")(one("m4-e1", "Quel langage est cité comme le premier véritable langage de programmation ?", "FORTRAN", ["C", "COBOL", "Pascal"], "FORmula TRANslation, sur l'IBM 701.")),
    at(PROG, "moyen")(one("m4-e2", "Que relie l'édition des liens ?", "Les fichiers objets du programme et les bibliothèques", ["Les pages web", "Les variables et les constantes", "L'algorithme et le pseudo-code"], "Elle produit l'exécutable.")),
    at(PROG, "difficile")(one("m4-e3", "Comment fonctionnent Java et Python ?", "Ils compilent en bytecode, ensuite interprété", ["Ils sont purement compilés", "Ils sont purement interprétés", "Ils ne sont pas traduits"], "Ils combinent compilation et interprétation.")),
    at(PREPRO, "facile")(one("m4-e4", "En quelle année le langage C a-t-il été conçu ?", "1972", ["1966", "1983", "1999"], "Par Ritchie et Thompson aux Bell Labs.")),
    at(PREPRO, "moyen")(one("m4-e5", "Où le préprocesseur cherche-t-il le fichier de #include \"fonc.h\" ?", "Dans le répertoire courant", ["Dans /usr/include uniquement", "Sur Internet", "Dans la mémoire vive"], "Avec < >, il cherche dans le répertoire système.")),
    at(PREPRO, "difficile")(one("m4-e6", "Après #define SIGNE(x) (x >= 0 ? 1 : -1), en quoi SIGNE(a) est-il remplacé ?", "(a >= 0 ? 1 : -1)", ["1", "-1", "SIGNE(a) n'est pas modifié"], "Le préprocesseur substitue le texte en remplaçant x par a.")),
    at(PREPRO, "moyen")(many("m4-e7", "Lesquels sont des mots-clés du langage C ?", ["while", "typedef", "sizeof"], ["printf", "main"], "printf est une fonction de stdio.h et main le nom de la fonction principale : ce ne sont pas des mots réservés.")),
    at(STRUCT, "facile")(one("m4-e8", "Combien de fonctions main un programme C peut-il contenir ?", "Une seule", ["Deux", "Autant que de fichiers", "Aucune obligatoirement"], "main est unique : c'est le point de départ de l'exécution.")),
    at(STRUCT, "moyen")(one("m4-e9", "Que vaut la constante EXIT_FAILURE ?", "1", ["0", "-1", "255"], "EXIT_SUCCESS vaut 0, EXIT_FAILURE vaut 1.")),
    at(STRUCT, "moyen")(one("m4-e10", "Avec ./pgcd 12 26, que contient argv[1] ?", "La chaîne \"12\"", ["Le nombre 26", "La chaîne \"./pgcd\"", "3"], "argv[0] est le nom du programme.")),
    at(STRUCT, "difficile")(one("m4-e11", "Quelle option de gcc affiche tous les avertissements ?", "-Wall", ["-O3", "-g", "-v"], "Warnings all.")),
  ]),
};
