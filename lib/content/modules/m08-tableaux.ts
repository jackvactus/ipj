import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const T1D = "tableaux-a-une-dimension";
const TRAIT = "traitements-sur-les-tableaux";
const T2D = "tableaux-a-deux-dimensions";
const CHAINES = "chaines-de-caracteres";
const FONCTIONS = "fonctions-sur-les-chaines";

export const m08: SeedModule = {
  slug: "tableaux-et-chaines",
  title: "Les tableaux et les chaînes de caractères",
  description:
    "Ranger plusieurs données de même type dans une seule variable : tableaux à une et deux dimensions (recherche, minimum et maximum, insertion, suppression, transposée, produit de matrices) et chaînes de caractères.",
  objectives: [
    "Déclarer, initialiser, lire et afficher un tableau",
    "Rechercher, insérer et supprimer des éléments dans un tableau",
    "Manipuler des matrices : transposée et produit",
    "Représenter une chaîne de caractères terminée par '\\0'",
    "Utiliser les fonctions de string.h et stdlib.h",
  ],
  illustration: "tableau-1d",
  coverImage: "classeurs",
  chapters: [
    {
      slug: "tableaux",
      title: "Les tableaux",
      description: "Tableaux à une et deux dimensions.",
      lessons: [
        {
          slug: T1D,
          title: "Les tableaux à une dimension",
          summary: "Le type tableau : déclaration, initialisation, accès par l'indice, lecture et écriture.",
          objectives: [
            "Expliquer l'intérêt d'un tableau",
            "Déclarer un tableau en pseudo-code et en C",
            "Accéder à un élément par son indice, en commençant à 0 en C",
            "Lire et afficher un tableau avec une boucle",
          ],
          durationMinutes: 16,
          sourcePages: "ASD1 89-93",
          body: `Une variable simple ne stocke qu'**une seule donnée** à la fois. Quand il faut manipuler beaucoup de données de même nature, gérer autant de variables indépendantes devient vite impossible. Le **tableau** stocke un **ensemble de données de même type** dans une **variable commune**, dite **indicée** : chaque case est repérée par un **indice** qui indique sa position.

On distingue les **vecteurs** (tableaux à une dimension) et les **matrices** (tableaux à plusieurs dimensions).

Un tableau à une dimension est caractérisé par :

- un **nom** ;
- le **type des éléments** qu'il contient ;
- le **nombre d'éléments**, ou **taille**.

![Un tableau de 5 entiers](illus:tableau-1d)

## Déclarer un tableau

Tous les éléments sont **obligatoirement du même type**. Pour un tableau **statique**, la taille est fixée une fois pour toutes au début du programme.

\`\`\`algo
Algorithme Exemple;
Var
  T : Tableau[1..5] d'entiers;
  R : Tableau[1..10] de réels;
  chaine : Tableau[1..6] de caractères;
\`\`\`

En C : \`Type identificateur[Taille];\`, où **Type** est le type des éléments, **identificateur** le nom commun à tous les éléments, et **Taille** le nombre d'éléments.

\`\`\`c
int T[5];
float R[10];
char chaine[6];
\`\`\`

On peut **initialiser** un tableau dès sa déclaration, avec une liste de valeurs entre accolades :

\`\`\`c
int tab[6] = {1, 2, 15, 10, 0, 3};                 // les 6 cases de tab sont remplies
char voyelles[6] = {'a', 'e', 'i', 'o', 'u', 'y'}; // de même pour voyelles
int tab2[6] = {1, 3};                              // tab2[0] = 1, tab2[1] = 3, les autres cases valent 0
\`\`\`

:::correction
Le support indique que, dans une initialisation partielle, les autres cases sont « indéfinies ». En C, quand un tableau est initialisé avec une liste, **les cases non précisées valent 0**. En revanche, un tableau déclaré **sans** initialisation (\`int T[5];\` dans une fonction) contient des valeurs indéterminées.
:::

## Accéder à un élément

\`\`\`text
identificateur[indice]
\`\`\`

:::info
En langage C, l'**indice d'un tableau commence à 0**. Un tableau de taille 6 a donc des indices de **0 à 5**.
:::

\`\`\`c
tab[5] = 12;        // affecte 12 au dernier élément du tableau tab
voyelles[0] = 'i';  // affecte 'i' au premier élément du tableau voyelles
\`\`\`

## Lire et afficher un tableau

On lit et on écrit les éléments un par un, avec une **boucle** : \`Lire(T[i])\` et \`Ecrire(T[i])\` en pseudo-code, \`scanf("format", &T[i])\` et \`printf("format", T[i])\` en C.

\`\`\`algo
Algorithme Exemple;
Var i : entier;
    T : Tableau[1..10] d'entiers;
Début
  Ecrire('Entrer les éléments du tableau :');
  Pour i <- 1 à 10 faire
    Lire(T[i]);
  Ecrire('Tableau lu est :');
  Pour i <- 1 à 10 faire
    Ecrire(T[i]);
Fin.
\`\`\`

\`\`\`c
#include <stdio.h>
int main()
{ int i, T[10];
  printf("Entrer les elements du tableau : ");
  for (i = 0; i < 10; i++)
    scanf("%d", &T[i]);
  printf("Le tableau lu est : ");
  for (i = 0; i < 10; i++)
    printf("%d\\t", T[i]);  // affichage sur la même ligne, avec une tabulation
  return 0;
}
\`\`\`

:::info
La déclaration statique gaspille de la mémoire, car toutes les cases réservées ne sont pas toujours utilisées. On peut aussi déclarer le tableau **après** avoir lu sa taille effective : c'est un **tableau de longueur variable**, permis depuis la norme C99.

\`\`\`c
int n;
printf("Entrer la taille n du tableau : ");
scanf("%d", &n);
float T[n];  // déclaration différée : la taille effective n vient d'être lue
\`\`\`
:::`,
          recap: `- Un **tableau** regroupe des données **de même type** sous un seul nom ; chaque case a un **indice**.
- Pseudo-code : \`T : Tableau[1..5] d'entiers\` ; C : \`int T[5];\`.
- En C, les indices vont de **0 à taille − 1**.
- Initialisation : \`int tab[6] = {1, 2, 15, 10, 0, 3};\` ; les cases non précisées valent 0.
- On lit et on affiche un tableau **élément par élément**, avec une boucle.`,
          definitions: [
            { term: "Tableau", definition: "Une variable qui regroupe plusieurs données de même type, repérées par un indice." },
            { term: "Indice", definition: "La position d'un élément dans un tableau. En C, le premier indice est 0." },
            { term: "Vecteur", definition: "Un tableau à une dimension." },
            { term: "Tableau statique", definition: "Un tableau dont la taille est fixée à la déclaration, une fois pour toutes." },
            { term: "Taille", definition: "Le nombre d'éléments d'un tableau." },
          ],
          examples: `**Une rangée de casiers numérotés.** Au lieu de donner un nom à chaque casier, on parle du « casier 3 » de la rangée T : c'est \`T[3]\`. Tous les casiers ont la même forme : un tableau ne contient que des données du même type.`,
          pitfalls: `- **Déborder du tableau** : avec \`int T[10]\`, la case \`T[10]\` n'existe pas (la dernière est \`T[9]\`). Le C ne vérifie pas, et le programme peut se comporter de façon imprévisible.
- **Commencer la boucle à 1 en C** : on oublie \`T[0]\` et on déborde à la fin.
- **Affecter un tableau entier** : \`T1 = T2;\` est interdit ; on copie case par case.`,
          check: [
            one("c-t1d-1", "Avec int T[8];, quel est l'indice du dernier élément ?", "7", ["8", "1", "0"], "Les indices vont de 0 à 7."),
            one("c-t1d-2", "Après int tab[5] = {4, 9};, que vaut tab[3] ?", "0", ["9", "4", "Une valeur indéterminée"], "Les cases non précisées d'une initialisation valent 0."),
            tf("c-t1d-3", "Tous les éléments d'un tableau sont du même type.", true, "C'est ce qui distingue un tableau d'une structure (module 9)."),
          ],
          exercises: [
            ex(
              "ex-t1d-1",
              "manipulation",
              "facile",
              "La moyenne des notes",
              "Lire un tableau et le parcourir pour calculer une moyenne.",
              `Écrivez un programme C qui lit les notes de 5 étudiants dans un tableau, puis affiche leur moyenne.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  float notes[5], somme = 0;
  int i;
  for (i = 0; i < 5; i++) {
    printf("Note %d : ", i + 1);
    scanf("%f", &notes[i]);
  }
  for (i = 0; i < 5; i++)
    somme = somme + notes[i];
  printf("Moyenne = %.2f\\n", somme / 5);
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-t1d-2",
              "manipulation",
              "moyen",
              "Afficher à l'envers",
              "Parcourir un tableau dans l'ordre décroissant des indices.",
              `Écrivez un programme qui lit 6 entiers dans un tableau et les affiche dans l'ordre inverse de la saisie.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int T[6], i;
  for (i = 0; i < 6; i++)
    scanf("%d", &T[i]);
  for (i = 5; i >= 0; i--)   // du dernier indice (5) au premier (0)
    printf("%d ", T[i]);
  printf("\\n");
  return 0;
}
\`\`\``,
            ),
          ],
        },
        {
          slug: TRAIT,
          title: "Traitements sur les tableaux",
          summary: "Éliminer les zéros, rechercher une valeur, trouver le minimum et le maximum, insérer et supprimer.",
          objectives: [
            "Rechercher une valeur dans un tableau",
            "Calculer le minimum et le maximum d'un tableau",
            "Insérer une valeur en décalant les éléments",
            "Supprimer toutes les occurrences d'une valeur",
          ],
          durationMinutes: 24,
          sourcePages: "ASD1 93-98",
          body: `Les traitements sur les tableaux sont nombreux. Voici les exercices résolus du support.

## Exercice 9 : éliminer les valeurs nulles

On recopie chaque valeur non nulle à l'indice **p**, qui marque la prochaine case libre.

\`\`\`c
#include <stdio.h>
#define taille 60
int T[taille], i, n, p = 0;  // T : tableau d'entiers
int main()
{
  printf("Entrer la taille n du tableau : ");
  scanf("%d", &n);
  printf("Entrer les elements du tableau : ");
  for (i = 0; i < n; i++)
    scanf("%d", &T[i]);
  // élimination des valeurs nulles
  i = 0;
  while (i < n)
  { if (T[i] != 0)
    { T[p] = T[i];
      p++;
    }
    i++;
  }
  printf("\\nTableau final : ");
  for (i = 0; i < p; i++)
    printf("%d\\t", T[i]);
  printf("\\n");
  return 0;
}
\`\`\`

![Trace : l'élimination des valeurs nulles](widget:trace-zeros)

## Exercice 10 : rechercher une valeur x

On avance tant qu'on n'a **ni atteint la fin**, **ni trouvé** x. À la sortie, si \`i < n\`, x est en position \`i\`.

\`\`\`c
#include <stdio.h>
#define taille 30
float T[taille], x;  // T : tableau de réels, x : la valeur cherchée
int i, n;
int main()
{
  printf("Entrer la taille n du tableau : ");
  scanf("%d", &n);
  printf("Entrer les elements du tableau : ");
  for (i = 0; i < n; i++)
    scanf("%f", &T[i]);
  printf("Entrer la valeur x a chercher : ");
  scanf("%f", &x);
  i = 0;
  while (i < n && T[i] != x)
    i++;
  if (i < n)
    printf("la valeur %.2f est trouvee a la position %d\\n", x, i+1); // on ajoute 1 pour l'affichage
  else
    printf("la valeur %.2f ne se trouve pas dans T\\n", x);
  return 0;
}
\`\`\`

\`\`\`console
Entrer la taille n du tableau : 8
Entrer les elements du tableau : 10 3 2 5 0 20 15 22
Entrer la valeur x a chercher : 0
la valeur 0.00 est trouvee a la position 5
\`\`\`

![Trace : la recherche d'une valeur](widget:trace-recherche)

:::astuce
L'ordre des conditions compte : dans \`i < n && T[i] != x\`, si \`i < n\` est faux, le C n'évalue pas la seconde condition. On ne lit donc jamais une case hors du tableau.
:::

## Exercice 11 : le minimum et le maximum

\`\`\`algo
Algo minmax;
Var i, min, max : entier;
    T : Tableau[1..10] d'entiers;
Début
  Ecrire('Entrer les éléments du tableau :');
  Pour i <- 1 à 10 faire
    Lire(T[i]);
  min <- T[1]; max <- T[1];
  Pour i <- 2 à 10 faire
  Début
    Si (T[i] < min) alors min <- T[i];
    Si (T[i] > max) alors max <- T[i];
  Fin;
  Ecrire('Le min est : ', min, ' Le max est : ', max);
Fin.
\`\`\`

\`\`\`c
#include <stdio.h>
int main()
{ int i, T[10], min, max;
  printf("Entrer les elements du tableau : ");
  for (i = 0; i < 10; i++)
    scanf("%d", &T[i]);
  min = T[0];
  max = T[0];
  for (i = 1; i < 10; i++)
  {
    if (T[i] < min) min = T[i];
    if (T[i] > max) max = T[i];
  }
  printf("Le min est : %d  Le max est : %d\\n", min, max);
  return 0;
}
\`\`\`

![Trace : le minimum et le maximum](widget:trace-minmax)

:::correction
Le programme C du support parcourt le tableau avec \`i < n\`, alors que n n'est pas déclaré : il faut écrire **\`i < 10\`**.
:::

## Exercice 12 : insérer une valeur à une position p

Pour insérer \`val\` à la position p (de 1 à n + 1), on **décale d'abord** vers la droite les éléments de la fin jusqu'à la position p, **en partant de la fin** pour ne rien écraser.

![Le décalage avant une insertion](illus:decalage-insertion)

\`\`\`c
#include <stdio.h>
#define Taille 100
int main() {
  int n, i, p, val;
  int T[Taille];
  printf("Entrer la taille du tableau : ");
  scanf("%d", &n);
  printf("Entrer les %d elements du tableau :\\n", n);
  for (i = 0; i < n; i++)
    scanf("%d", &T[i]);
  printf("Entrer la valeur a inserer : ");
  scanf("%d", &val);
  printf("Entrer la position d'insertion (1 <= position <= %d) : ", n + 1);
  scanf("%d", &p);
  if (p < 1 || p > n + 1) {
    printf("Position invalide.\\n");
    return 1;
  }
  // décaler les éléments vers la droite pour libérer la case d'indice p-1
  for (i = n; i > p - 1; i--)  // p-1, puisque les indices en C commencent à 0
    T[i] = T[i - 1];
  T[p - 1] = val;  // insertion de la valeur val à la position p
  n++;             // la taille du tableau devient n+1
  printf("Tableau apres insertion : ");
  for (i = 0; i < n; i++)
    printf("%d\\t", T[i]);
  printf("\\n");
  return 0;
}
\`\`\`

![Trace : l'insertion d'une valeur](widget:trace-insertion)

:::correction
Le support contrôle la position avec \`0 <= position <= n\`, puis insère en \`T[p-1]\` : avec p = 0, on écrirait en \`T[-1]\`, hors du tableau. La position, comptée à partir de 1, doit être comprise entre **1 et n + 1**.
:::

## Exercice 13 : supprimer toutes les occurrences d'une valeur

L'indice **j** avance seulement quand on garde un élément :

\`\`\`c
#include <stdio.h>
#define Taille 100
int main() {
  int T[Taille], n, i, j = 0, val;
  printf("Entrez la taille du tableau : ");
  scanf("%d", &n);
  printf("Entrez les elements du tableau : ");
  for (i = 0; i < n; i++)
    scanf("%d", &T[i]);
  printf("Entrez la valeur a supprimer : ");
  scanf("%d", &val);
  // suppression de toutes les occurrences de val
  for (i = 0; i < n; i++)
    if (T[i] != val)
      T[j++] = T[i];
  printf("Tableau apres suppression : ");
  for (i = 0; i < j; i++)
    printf("%d\\t", T[i]);
  printf("\\nSa taille : %d\\n", j);
  return 0;
}
\`\`\`

\`\`\`console
Entrez la taille du tableau : 8
Entrez les elements du tableau : 1 2 3 4 5 6 7 8
Entrez la valeur a supprimer : 4
Tableau apres suppression : 1   2   3   5   6   7   8
Sa taille : 7
\`\`\`

\`T[j++] = T[i];\` range T[i] dans la case j, **puis** incrémente j (opérateur suffixe).`,
          recap: `- **Éliminer** ou **supprimer** : un second indice (p, j) marque la prochaine case à remplir.
- **Rechercher** : \`while (i < n && T[i] != x) i++;\` — trouvé si \`i < n\`.
- **Min et max** : partir du premier élément, puis comparer chacun des suivants.
- **Insérer** : décaler vers la droite **en partant de la fin**, puis placer la valeur, puis \`n++\`.`,
          definitions: [
            { term: "Recherche séquentielle", definition: "Le parcours d'un tableau case par case jusqu'à trouver la valeur cherchée ou atteindre la fin." },
            { term: "Décalage", definition: "Le déplacement des éléments d'une case vers la droite (pour insérer) ou vers la gauche (pour supprimer)." },
            { term: "Occurrence", definition: "Une apparition d'une valeur dans un tableau. Une même valeur peut avoir plusieurs occurrences." },
            { term: "Taille effective", definition: "Le nombre de cases réellement utilisées, inférieur ou égal à la taille réservée." },
          ],
          examples: `**Une file d'attente.** Quelqu'un veut s'insérer à la 3e place : les personnes à partir de la 3e reculent toutes d'un pas, en commençant par la dernière (sinon elles se marcheraient dessus). C'est exactement le décalage de l'exercice 12.`,
          pitfalls: `- **Décaler en partant du début** lors d'une insertion : on recopie la même valeur partout.
- **Tester \`T[i] != x\` avant \`i < n\`** : on lit une case hors du tableau.
- **Initialiser min à 0** : si tous les éléments sont positifs, le minimum trouvé est faux. On part du premier élément.`,
          check: [
            one("c-trait-1", "Dans la recherche, que signifie i < n à la sortie de la boucle ?", "La valeur a été trouvée à l'indice i", ["La valeur n'est pas dans le tableau", "Le tableau est vide", "i est le nombre d'occurrences"], "Sinon, on a parcouru tout le tableau sans la trouver."),
            one("c-trait-2", "Pour insérer une valeur, dans quel sens décale-t-on les éléments ?", "Vers la droite, en partant de la fin", ["Vers la droite, en partant du début", "Vers la gauche, en partant de la fin", "On ne décale pas"], "Sinon, les valeurs s'écrasent les unes les autres."),
            tf("c-trait-3", "Pour trouver le minimum d'un tableau, on initialise min avec le premier élément.", true, "Une valeur arbitraire comme 0 peut fausser le résultat."),
          ],
          exercises: [
            ex(
              "ex-trait-1",
              "manipulation",
              "moyen",
              "Compter les occurrences",
              "Parcourir un tableau en comptant les éléments égaux à une valeur.",
              `Écrivez un programme qui lit n entiers dans un tableau, puis une valeur x, et affiche le nombre de fois où x apparaît.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int T[100], n, i, x, nb = 0;
  printf("Taille : ");
  scanf("%d", &n);
  for (i = 0; i < n; i++)
    scanf("%d", &T[i]);
  printf("Valeur cherchee : ");
  scanf("%d", &x);
  for (i = 0; i < n; i++)
    if (T[i] == x)
      nb++;
  printf("%d apparait %d fois\\n", x, nb);
  return 0;
}
\`\`\`

Contrairement à la recherche, on ne s'arrête pas à la première occurrence : on parcourt **tout** le tableau.`,
            ),
            ex(
              "ex-trait-2",
              "manipulation",
              "difficile",
              "La position du maximum",
              "Mémoriser l'indice d'un élément en plus de sa valeur.",
              `Modifiez le programme du minimum et du maximum pour afficher aussi la **position** (de 1 à 10) du maximum.`,
              `\`\`\`c
max = T[0];
pmax = 0;
for (i = 1; i < 10; i++)
  if (T[i] > max) {
    max = T[i];
    pmax = i;       // on mémorise l'indice
  }
printf("Le max est %d, en position %d\\n", max, pmax + 1);
\`\`\`

On garde l'**indice** à chaque nouveau maximum ; la position affichée est l'indice plus 1.`,
            ),
          ],
        },
        {
          slug: T2D,
          title: "Les tableaux à deux dimensions (matrices)",
          summary: "Déclarer et parcourir une matrice ; la table de Pythagore, la transposée et le produit de deux matrices.",
          objectives: [
            "Déclarer, initialiser et parcourir une matrice",
            "Construire la table de multiplication",
            "Calculer la transposée d'une matrice",
            "Calculer le produit de deux matrices",
          ],
          durationMinutes: 24,
          sourcePages: "ASD1 98-105",
          body: `Un tableau peut avoir plusieurs dimensions : ce sont des **tableaux de tableaux**, avec un sens donné à chaque dimension. Un tableau à **deux dimensions** est une **matrice**, par analogie avec les mathématiques : les deux dimensions sont les **lignes** et les **colonnes**.

![Une matrice de 3 lignes et 4 colonnes](illus:matrice)

## Déclarer une matrice

\`\`\`algo
Algorithme Exemple;
Var
  T : Tableau[1..5, 1..5] d'entiers;
  R : Tableau[1..3, 1..2] de réels;
\`\`\`

En C : \`Type identificateur[Taille1][Taille2];\`, où **Taille1** est le nombre de **lignes** et **Taille2** le nombre de **colonnes**.

\`\`\`c
int T[5][5];
float R[3][2];
\`\`\`

On peut initialiser une matrice à sa déclaration, ligne par ligne :

\`\`\`c
int tab1[2][3] = {{1, 2, 3}, {4, 5, 6}};  // équivalent à int tab1[2][3] = {1, 2, 3, 4, 5, 6};
\`\`\`

Les éléments sont rangés **ligne par ligne** en mémoire.

## Accéder à un élément

\`identificateur[indice1][indice2]\` : **indice1** est la position ligne, **indice2** la position colonne.

\`\`\`c
tab[3][2] = 12;  // la 4e ligne et la 3e colonne de tab reçoivent 12
\`\`\`

## Lire et afficher une matrice

On utilise **deux boucles imbriquées** : une sur les lignes, une sur les colonnes.

\`\`\`c
#include <stdio.h>
int main()
{ int i, j, A[50][60], n, m;
  printf("Le nombre de lignes et de colonnes de A : ");
  scanf("%d%d", &n, &m);
  printf("Entrer les elements de A : ");
  for (i = 0; i < n; i++)
    for (j = 0; j < m; j++)
      scanf("%d", &A[i][j]);
  for (i = 0; i < n; i++)
  { for (j = 0; j < m; j++)
      printf("%d\\t", A[i][j]);
    printf("\\n");
  }
  return 0;
}
\`\`\`

## Exemple 2 : la table de multiplication de Pythagore

Pythagore était un mathématicien et philosophe de la Grèce antique (vers 569 à vers 494 av. J.-C.). La table est d'abord **construite en mémoire**, puis affichée :

\`\`\`c
#include <stdio.h>
int main()
{ int Table[10][10], i, j;
  // construction de la table
  for (i = 0; i < 10; i++)
    for (j = 0; j < 10; j++)
      Table[i][j] = (i+1)*(j+1);
  // affichage de la table
  printf("Table de multiplication :\\n");
  for (i = 0; i < 10; i++)
  { for (j = 0; j < 10; j++)
      printf("%d\\t", Table[i][j]);
    printf("\\n");
  }
  return 0;
}
\`\`\`

## Exemple 3 : la transposée d'une matrice

La transposée Aᵀ d'une matrice A s'obtient en échangeant lignes et colonnes : **(Aᵀ)ᵢⱼ = Aⱼᵢ**. Par exemple, la transposée de A = (1 2 3 / 4 5 6) est Aᵀ = (1 4 / 2 5 / 3 6).

**a) Matrice quelconque** (n ≠ m) : on construit une nouvelle matrice \`AT\` de m lignes et n colonnes.

\`\`\`c
for (i = 0; i < n; i++)
  for (j = 0; j < m; j++)
    AT[j][i] = A[i][j];
\`\`\`

**b) Matrice carrée** d'ordre n : on **permute** les éléments deux à deux par rapport à la **diagonale principale**, dans la matrice elle-même. On ne parcourt que les éléments **sous** la diagonale, sinon chaque échange serait fait deux fois et la matrice reviendrait à son état initial.

\`\`\`c
for (i = 0; i < n; i++)
  for (j = 0; j < i; j++) {  // seulement au-dessous de la diagonale
    temp = A[i][j];
    A[i][j] = A[j][i];
    A[j][i] = temp;
  }
\`\`\`

Avec A = (1 2 3 / 4 5 6 / 7 8 9), on obtient Aᵀ = (1 4 7 / 2 5 8 / 3 6 9).

## Exemple 4 : le produit de deux matrices

:::info
Le produit de deux matrices n'est réalisable que si le **nombre de colonnes de la première** est égal au **nombre de lignes de la seconde** : A(n, m) × B(m, p) = C(n, p), avec **cᵢⱼ = Σₖ aᵢₖ × bₖⱼ**, pour k de 1 à m.
:::

\`\`\`c
#include <stdio.h>
int main()
{ int A[20][30], B[30][40], C[20][40], i, j, k, n, m, p;
  printf("Lignes et colonnes de A : ");
  scanf("%d%d", &n, &m);
  for (i = 0; i < n; i++)
    for (j = 0; j < m; j++)
      scanf("%d", &A[i][j]);
  printf("Lignes et colonnes de B : ");
  scanf("%d%d", &m, &p);
  for (i = 0; i < m; i++)
    for (j = 0; j < p; j++)
      scanf("%d", &B[i][j]);
  // calcul du produit A x B
  for (i = 0; i < n; i++)
    for (j = 0; j < p; j++)
    { C[i][j] = 0;  // initialisation de la somme cumulée à 0
      for (k = 0; k < m; k++)
        C[i][j] = C[i][j] + A[i][k]*B[k][j];
    }
  printf("la matrice C = A X B est :\\n");
  for (i = 0; i < n; i++)
  { for (j = 0; j < p; j++)
      printf("%d\\t", C[i][j]);
    printf("\\n");
  }
  return 0;
}
\`\`\`

Avec A(2,3) = (1 2 1 / 2 1 3) et B(3,3) = (−1 2 −2 / 2 1 1 / 2 −2 1) :

\`\`\`console
la matrice C = A X B est :
5       2       1
6       -1      0
\`\`\`

Par exemple, c₁₁ = 1 × (−1) + 2 × 2 + 1 × 2 = 5.`,
          recap: `- Une **matrice** se déclare \`int A[lignes][colonnes];\` et s'utilise avec \`A[i][j]\`.
- On la parcourt avec **deux boucles imbriquées** : lignes, puis colonnes.
- **Transposée** : \`AT[j][i] = A[i][j]\` ; pour une matrice carrée, on permute sous la diagonale.
- **Produit** : possible si colonnes(A) = lignes(B) ; \`C[i][j]\` = somme des \`A[i][k] * B[k][j]\`.`,
          definitions: [
            { term: "Matrice", definition: "Un tableau à deux dimensions, organisé en lignes et en colonnes." },
            { term: "Transposée", definition: "La matrice obtenue en échangeant les lignes et les colonnes : (Aᵀ)ᵢⱼ = Aⱼᵢ." },
            { term: "Diagonale principale", definition: "Les éléments A[i][i] d'une matrice carrée, de la case en haut à gauche à celle en bas à droite." },
            { term: "Produit matriciel", definition: "C = A × B, avec cᵢⱼ = Σ aᵢₖ × bₖⱼ ; il exige colonnes(A) = lignes(B)." },
          ],
          examples: `**Un emploi du temps.** Les lignes sont les créneaux horaires, les colonnes les jours : la case [2][3] est le 3e créneau du jeudi (en comptant à partir de 0). Le transposer, c'est mettre les jours en lignes et les horaires en colonnes.`,
          pitfalls: `- **Inverser lignes et colonnes** : dans \`A[i][j]\`, i est la ligne et j la colonne.
- **Transposer une matrice carrée en parcourant toute la matrice** : chaque paire est échangée deux fois, et rien ne change.
- **Oublier \`C[i][j] = 0\`** avant la somme du produit : le résultat part d'une valeur indéterminée.`,
          check: [
            one("c-t2d-1", "Avec int A[3][4];, combien la matrice compte-t-elle d'éléments ?", "12", ["7", "3", "4"], "3 lignes × 4 colonnes."),
            one("c-t2d-2", "Peut-on calculer le produit d'une matrice A(2,3) par une matrice B(2,3) ?", "Non, car A a 3 colonnes et B a 2 lignes", ["Oui, toujours", "Oui, le résultat est (2,3)", "Non, car elles ont la même taille"], "Il faut colonnes(A) = lignes(B)."),
            tf("c-t2d-3", "Dans int tab1[2][3] = {{1,2,3},{4,5,6}};, tab1[1][0] vaut 4.", true, "Ligne d'indice 1, colonne d'indice 0."),
          ],
          exercises: [
            ex(
              "ex-t2d-1",
              "manipulation",
              "moyen",
              "La somme de chaque ligne",
              "Parcourir une matrice ligne par ligne.",
              `Écrivez un programme qui lit une matrice de n lignes et m colonnes, puis affiche la somme de chaque ligne.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int A[20][20], n, m, i, j, s;
  printf("Lignes et colonnes : ");
  scanf("%d%d", &n, &m);
  for (i = 0; i < n; i++)
    for (j = 0; j < m; j++)
      scanf("%d", &A[i][j]);
  for (i = 0; i < n; i++) {
    s = 0;                 // une somme par ligne
    for (j = 0; j < m; j++)
      s = s + A[i][j];
    printf("Somme de la ligne %d = %d\\n", i + 1, s);
  }
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-t2d-2",
              "comprehension",
              "difficile",
              "Un produit à la main",
              "Appliquer la formule du produit matriciel.",
              `Calculez C = A × B avec A = (1 2 / 3 4) et B = (5 6 / 7 8).`,
              `- c₁₁ = 1 × 5 + 2 × 7 = **19**
- c₁₂ = 1 × 6 + 2 × 8 = **22**
- c₂₁ = 3 × 5 + 4 × 7 = **43**
- c₂₂ = 3 × 6 + 4 × 8 = **50**

C = (19 22 / 43 50).`,
            ),
          ],
        },
      ],
    },
    {
      slug: "chaines",
      title: "Les chaînes de caractères",
      description: "Représenter et manipuler du texte en C.",
      lessons: [
        {
          slug: CHAINES,
          title: "Les chaînes de caractères",
          summary: "Une chaîne est un tableau de caractères terminé par '\\0' ; déclaration, pointeur, tableau de chaînes.",
          objectives: [
            "Représenter une chaîne en mémoire avec son caractère de fin",
            "Déclarer et initialiser une chaîne",
            "Tester si un caractère est un chiffre, une majuscule ou une minuscule",
            "Déclarer un tableau de chaînes",
          ],
          durationMinutes: 16,
          sourcePages: "ASD1 105-107",
          body: `En C, il n'existe **pas de type prédéfini** pour les chaînes de caractères. Une **chaîne** est une suite de caractères représentée par un **tableau à une dimension de caractères**. Le nombre de caractères est la **longueur** de la chaîne.

En mémoire, une chaîne est **terminée par le caractère \`'\\0'\`** (non affichable). Une chaîne de longueur **n** occupe donc **n + 1 octets**.

![La chaîne "HELLO" en mémoire](illus:chaine-memoire)

## Déclarer une chaîne

**Avec un tableau** de taille fixée à l'avance (allocation statique) :

\`\`\`c
char nom[20], prenom[40], adresse[100];
\`\`\`

Le nom du tableau donne l'adresse en mémoire du premier caractère. La taille doit prévoir la place du \`'\\0'\`.

Les **constantes chaînes** s'écrivent entre **guillemets** \`" "\` :

\`\`\`c
char chaine[6] = "Hello";  // 6 octets : 5 caractères et '\\0'
char chaine2[] = "Hello";  // même effet : le compilateur compte lui-même
char mois[4] = "JAN";      // 4 octets : 3 caractères et '\\0'
\`\`\`

:::correction
Le support déclare \`char chaine[5] = "Hello";\` et \`char mois[3] = "JAN";\` en indiquant que le compilateur réserve 6 et 4 octets. C'est inexact : la taille écrite entre crochets est celle réservée. Avec \`[5]\`, il n'y a pas de place pour le \`'\\0'\`, et la chaîne n'est pas terminée. Il faut \`[6]\` et \`[4]\`, ou laisser les crochets vides.
:::

**Avec un pointeur** sur le premier caractère :

\`\`\`c
char *ptr = "bonjour";  // ptr pointe sur le premier caractère 'b' de "bonjour"
\`\`\`

On peut aussi **allouer dynamiquement** la mémoire d'une chaîne, avec la fonction \`malloc\` de \`<stdlib.h>\` :

\`\`\`c
char *chaine;
int longueur = 10;
chaine = (char*) malloc(longueur + 1);  // 10 caractères au plus, le 11e est le délimiteur
\`\`\`

## Le type d'un caractère

:::info
L'ordre des caractères dépend du code utilisé. Dans la table **ASCII**, on a l'ordre : … 0, 1, 2, …, 9, … A, B, C, …, Z, … a, b, c, …, z, … On peut donc tester le type d'un caractère par des comparaisons.
:::

\`\`\`c
char c;
c = getchar();
if (c >= '0' && c <= '9') printf("Le caractere %c est un chiffre\\n", c);
if (c >= 'A' && c <= 'Z') printf("Le caractere %c est majuscule\\n", c);
if (c >= 'a' && c <= 'z') printf("Le caractere %c est minuscule\\n", c);
\`\`\`

## Un tableau de chaînes

Un **tableau de chaînes** est un tableau à deux dimensions de \`char\`, dont chaque ligne contient une chaîne : \`char identificateur[Taille][Longueur];\`, où **Taille** est le nombre maximal de chaînes et **Longueur** leur longueur maximale.

\`\`\`c
char couleur[4][7] = {"blanc", "bleu", "rouge", "noir"};
\`\`\`

Les chaînes sont rangées ligne par ligne : \`couleur[2]\` est la chaîne "rouge", et \`couleur[2][0]\` le caractère 'r'.`,
          recap: `- Une **chaîne** est un **tableau de char** terminé par **\`'\\0'\`** : n caractères occupent **n + 1 octets**.
- \`char chaine[] = "Hello";\` réserve 6 octets ; \`char *ptr = "bonjour";\` utilise un pointeur.
- Dans l'ordre ASCII : chiffres, puis majuscules, puis minuscules.
- Tableau de chaînes : \`char couleur[4][7]\`, une chaîne par ligne.`,
          definitions: [
            { term: "Chaîne de caractères", definition: "Une suite de caractères ; en C, un tableau de char terminé par '\\0'." },
            { term: "'\\0'", definition: "Le caractère nul, qui marque la fin d'une chaîne en mémoire." },
            { term: "Longueur d'une chaîne", definition: "Le nombre de caractères avant le '\\0'." },
            { term: "Pointeur", definition: "Une variable qui contient une adresse mémoire, par exemple celle du premier caractère d'une chaîne." },
            { term: "malloc", definition: "La fonction de stdlib.h qui réserve dynamiquement une zone de mémoire." },
          ],
          examples: `**Un train et sa locomotive de queue.** Les wagons sont les caractères, et le wagon rouge final (\`'\\0'\`) signale la fin du train. Sans lui, le contrôleur continuerait à compter des wagons qui n'existent pas : c'est ce qui arrive à une chaîne mal terminée.`,
          pitfalls: `- **Oublier la place du \`'\\0'\`** : \`char mot[5] = "Hello";\` n'a pas de fin de chaîne.
- **Confondre \`'A'\` et \`"A"\`** : un caractère (1 octet) et une chaîne (2 octets).
- **Utiliser des guillemets simples pour une chaîne** : \`'Bonjour'\` est une erreur ; il faut \`"Bonjour"\`.`,
          check: [
            one("c-chaine-1", "Combien d'octets faut-il pour stocker la chaîne \"Lomé\" écrite en ASCII étendu ?", "5", ["4", "6", "8"], "4 caractères plus le '\\0'."),
            one("c-chaine-2", "Quelle condition teste qu'un caractère c est une lettre majuscule ?", "c >= 'A' && c <= 'Z'", ["c >= 'A' || c <= 'Z'", "c >= '0' && c <= '9'", "c == 'A'"], "Les majuscules se suivent dans la table ASCII ; avec ||, la condition serait vraie pour tous les caractères."),
            tf("c-chaine-3", "En C, il existe un type prédéfini pour les chaînes de caractères.", false, "Une chaîne est un tableau de char terminé par '\\0'."),
          ],
          exercises: [
            ex(
              "ex-chaine-1",
              "comprehension",
              "facile",
              "Dessiner une chaîne en mémoire",
              "Représenter une chaîne case par case.",
              `Représentez en mémoire, case par case avec leurs indices, la chaîne déclarée par \`char ville[] = "Oran";\`. Combien d'octets sont réservés ? Que vaut \`ville[2]\` ?`,
              `| Indice | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Caractère | 'O' | 'r' | 'a' | 'n' | '\\0' |

**5 octets** sont réservés (4 caractères et la fin de chaîne). \`ville[2]\` vaut **'a'**.`,
            ),
          ],
        },
        {
          slug: FONCTIONS,
          title: "Les fonctions sur les chaînes",
          summary: "strlen, strcpy, strcat, strcmp, strchr, puts, gets, atoi, itoa ; ce qu'il ne faut pas faire ; cinq exercices résolus.",
          objectives: [
            "Utiliser les fonctions de string.h",
            "Convertir une chaîne en nombre et inversement",
            "Éviter les erreurs classiques sur les chaînes",
            "Écrire des traitements sur les chaînes : longueur, miroir, mots, voyelles",
          ],
          durationMinutes: 24,
          sourcePages: "ASD1 107-114",
          body: `De nombreuses fonctions manipulent les chaînes. Elles se trouvent dans les bibliothèques standard **string.h** (cstring en C++), **stdio.h** et **stdlib.h**.

## Quelques fonctions de string.h

| Fonction | Rôle | Exemple |
| --- | --- | --- |
| \`strlen(s)\` | longueur de s (0 si vide) | \`strlen("Bonjour")\` = 7, \`strlen("")\` = 0 |
| \`strcpy(s, t)\` | copie t dans s | s = "sisi", t = "alibaba" → s devient "alibaba" |
| \`strcat(s, t)\` | ajoute t à la fin de s | s = "sisi", t = "alibaba" → s devient "sisialibaba" |
| \`strcmp(s, t)\` | compare s et t dans l'ordre lexicographique (ASCII) | négatif si s précède t, 0 si égales, positif si s suit t |
| \`strncpy(s, t, n)\` | copie au plus n caractères de t dans s | s = "alibaba", t = "sisi", n = 2 → "siibaba" |
| \`strncat(s, t, n)\` | ajoute au plus n caractères de t à la fin de s | s = "alibaba", t = "sisi", n = 2 → "alibabasi" |
| \`strchr(s, c)\` | cherche le caractère c dans s | renvoie la sous-chaîne qui commence par c, ou NULL |

:::correction
Le support indique que \`strcmp\` renvoie −1, 0 ou 1. La norme garantit seulement le **signe** du résultat : **négatif**, **nul** ou **positif**. Testez donc \`strcmp(s, t) < 0\` plutôt que \`== -1\`. Par exemple, \`strcmp("sisi", "alibaba")\` est positif, car 's' suit 'a'.
:::

\`\`\`c
#include <stdio.h>
#include <string.h>
int main() {
  char chaine[] = "Salut tout le monde, soyez les bienvenus!", c1 = 't', c2 = 'x';
  printf("%s\\n", strchr(chaine, c1));
  if (strchr(chaine, c2) == NULL)
    printf("Le caractere %c est absent\\n", c2);
  return 0;
}
\`\`\`

\`\`\`console
t tout le monde, soyez les bienvenus!
Le caractere x est absent
\`\`\`

## stdio.h : puts et gets

- \`puts(s)\` écrit la chaîne s sur la sortie standard **stdout**, puis passe à la ligne.
- \`gets(s)\` lit une ligne sur l'entrée standard **stdin** et la range à l'adresse s ; le retour à la ligne est remplacé par \`'\\0'\`.

:::info
La saisie d'une chaîne avec \`scanf\` **ne demande pas l'opérateur &**, puisque c'est un tableau, dont le nom est déjà une adresse. Attention : \`scanf("%s", chaine)\` s'arrête au **premier espace** ; il ne lit qu'un mot.
:::

\`\`\`c
int main()
{ char chaine[100];
  printf("Taper une chaine : ");
  scanf("%s", chaine);  // pas besoin de & : c'est une chaîne de caractères
  puts(chaine);
  return 0;
}
\`\`\`

:::miseajour
La fonction \`gets\`, utilisée dans le support, a été **retirée de la norme C11**, car elle ne contrôle pas la taille de la saisie et peut déborder du tableau. On utilise aujourd'hui \`fgets(chaine, sizeof(chaine), stdin);\`, qui conserve le retour à la ligne final.
:::

## stdlib.h : conversions

- \`atoi(s)\` renvoie la valeur numérique de s, de type **int** ; 0 si s ne commence pas par un nombre : \`atoi("alibaba")\` = 0, \`atoi("ali123")\` = 0, \`atoi("123ali")\` = 123, \`atoi("123")\` = 123.
- \`atol(s)\` renvoie un **long** ; \`atof(s)\` un **double**.
- \`itoa(nbre, s, b)\` écrit dans s le nombre entier nbre en base b ; \`ltoa\` et \`ultoa\` font de même pour un long et un unsigned long.

\`\`\`c
#include <stdio.h>
#include <stdlib.h>
int main ()
{ int n;
  char s[50];
  printf("Enter le nombre : ");
  scanf("%d", &n);
  itoa(n, s, 10);  // conversion en décimal
  printf("Le nombre %d en decimal : %s\\n", n, s);
  itoa(n, s, 2);   // conversion en binaire
  printf("Le nombre %d en binaire : %s\\n", n, s);
  itoa(n, s, 16);  // conversion en hexadécimal
  printf("Le nombre %d en hexadecimal : %s\\n", n, s);
  return 0;
}
\`\`\`

\`\`\`console
Enter le nombre : 125
Le nombre 125 en decimal : 125
Le nombre 125 en binaire : 1111101
Le nombre 125 en hexadecimal : 7d
\`\`\`

:::attention
\`itoa\` n'appartient pas à la norme du C : elle est fournie par certains compilateurs, comme celui de Dev-C++ sous Windows. Avec gcc sous Linux, on utilise \`sprintf(s, "%d", n)\` (décimal) ou \`sprintf(s, "%x", n)\` (hexadécimal).
:::

## À ne pas faire

:::attention
- **Affecter** une chaîne à une autre avec \`=\` : c'est interdit, il faut \`strcpy\`.
- **Concaténer** avec \`+\` : ce n'est pas valide, il faut \`strcat\`.
- **Comparer** avec \`==\` : ce n'est pas valide, il faut \`strcmp\`.
- **Confondre caractère et chaîne** : \`'x'\` et \`"x"\` sont de types incompatibles et représentés différemment en mémoire.
- **Mettre un &** devant une chaîne dans \`scanf\` : il est omis, car la chaîne est un tableau.
:::

## Exercices résolus

**Exercice 14 : la longueur d'une chaîne**, sans puis avec la bibliothèque :

\`\`\`c
#include <stdio.h>
#include <string.h>
int main() {
  char chaine[80];
  int i = 0;
  printf("Saisir une chaine : ");
  scanf("%79s", chaine);
  while (chaine[i] != '\\0')
    i++;
  printf("Longueur calculee de la chaine %s = %d\\n", chaine, i);
  printf("Longueur retournee par strlen de la chaine %s = %d\\n", chaine, (int) strlen(chaine));
  return 0;
}
\`\`\`

**Exercice 15 : le mot miroir**. \`miroir[i]\` reçoit le caractère situé à la même distance de la fin :

\`\`\`c
n = strlen(mot);  // longueur du mot
for (i = 0; i < n; i++)
  miroir[i] = mot[n-i-1];
miroir[n] = '\\0';  // indispensable : termine la chaîne
printf("\\nLe mot miroir est : %s\\n", miroir);
\`\`\`

![Trace : le mot miroir](widget:trace-miroir)

:::correction
Le programme du support oublie \`miroir[n] = '\\0';\` : sans ce caractère, la chaîne n'est pas terminée et l'affichage peut contenir des caractères parasites.
:::

**Exercice 16 : compter les mots** d'une phrase, en supposant qu'un seul espace sépare deux mots. Le nombre de mots est le nombre d'espaces plus un ; une phrase vide (ou réduite à un espace) compte 0 mot.

\`\`\`c
if (strlen(phrase) == 0 || (strlen(phrase) == 1 && phrase[0] == ' '))
  printf("\\nLe nombre de mots est : %d\\n", nbmots);  // nbmots vaut 0
else {
  while (phrase[i] != '\\0') {
    if (phrase[i] == ' ')
      nbmots++;
    i++;
  }
  printf("\\nLe nombre de mots est : %d\\n", nbmots + 1);
}
\`\`\`

Pour « Coucou tout le monde je suis bien arrivée », le programme affiche **8**.

**Exercice 17 : compter les voyelles**, avec \`strchr\` : un caractère est une voyelle s'il appartient à la chaîne "AaEeIiUuOoYy".

\`\`\`c
char mot[256], voyelle[] = "AaEeIiUuOoYy";
int i = 0, nbvoyelles = 0;
…
while (mot[i] != '\\0') {
  if (strchr(voyelle, mot[i]) != NULL)
    nbvoyelles++;
  i++;
}
\`\`\`

Pour « Informatique », on obtient **6** voyelles (I, o, a, i, u, e).

**Exercice 18 : les chaînes qui contiennent au moins deux 'A'**, quelle que soit la casse. Parmi "Informatique", "Institut", "Avocat" et "TARATATA", le programme affiche **Avocat** et **TARATATA**.

\`\`\`c
for (i = 0; i < n; i++) {
  nboc = 0; k = 0;
  while (T[i][k] != '\\0') {
    if (T[i][k] == 'A' || T[i][k] == 'a') nboc++;
    k++;
  }
  if (nboc >= 2)
    printf("La chaine %s contient %d A/a\\n", T[i], nboc);
}
\`\`\``,
          recap: `- \`strlen\` (longueur), \`strcpy\` (copie), \`strcat\` (concaténation), \`strcmp\` (comparaison), \`strchr\` (recherche d'un caractère).
- \`atoi\`, \`atol\`, \`atof\` : chaîne → nombre ; \`itoa\` (non standard) ou \`sprintf\` : nombre → chaîne.
- Jamais \`=\`, \`+\` ou \`==\` sur des chaînes ; pas de & dans \`scanf("%s", …)\`.
- Une chaîne construite caractère par caractère doit être **terminée par \`'\\0'\`**.`,
          definitions: [
            { term: "strlen", definition: "La fonction qui renvoie la longueur d'une chaîne, sans compter le '\\0'." },
            { term: "strcpy", definition: "La fonction qui copie une chaîne dans une autre : strcpy(destination, source)." },
            { term: "strcmp", definition: "La fonction qui compare deux chaînes : résultat négatif, nul ou positif selon l'ordre lexicographique." },
            { term: "atoi", definition: "La fonction de stdlib.h qui convertit une chaîne en entier : atoi(\"123\") = 123." },
            { term: "Ordre lexicographique", definition: "L'ordre du dictionnaire, appliqué selon les codes ASCII des caractères." },
          ],
          examples: `**Le classement alphabétique d'une liste d'élèves.** Pour savoir si « Amina » vient avant « Ali », on compare lettre à lettre : A = A, m > l, donc « Ali » vient d'abord. C'est exactement ce que fait \`strcmp\` avec les codes ASCII.`,
          pitfalls: `- **Écrire \`if (s == "oui")\`** : on compare des adresses, pas des textes. Il faut \`strcmp(s, "oui") == 0\`.
- **Copier dans une chaîne trop petite** : \`strcpy\` et \`strcat\` ne vérifient pas la place disponible.
- **Oublier \`#include <string.h>\`** avant d'utiliser ces fonctions.`,
          check: [
            one("c-fonct-1", "Que vaut strlen(\"Bonjour\") ?", "7", ["8", "6", "0"], "Le '\\0' n'est pas compté."),
            one("c-fonct-2", "Comment teste-t-on que deux chaînes s et t sont égales ?", "strcmp(s, t) == 0", ["s == t", "strcpy(s, t)", "strlen(s) == strlen(t)"], "== compare des adresses ; deux chaînes de même longueur ne sont pas forcément égales."),
            one("c-fonct-3", "Que vaut atoi(\"123ali\") ?", "123", ["0", "123ali", "Une erreur"], "La conversion s'arrête au premier caractère qui n'est pas un chiffre."),
          ],
          exercises: [
            ex(
              "ex-fonct-1",
              "manipulation",
              "moyen",
              "Un palindrome ?",
              "Combiner parcours de chaîne et comparaison de caractères.",
              `Écrivez un programme qui lit un mot et affiche s'il est un **palindrome** (il se lit de la même façon dans les deux sens), comme « radar » ou « kayak ».`,
              `\`\`\`c
#include <stdio.h>
#include <string.h>
int main() {
  char mot[100];
  int i, n, palindrome = 1;
  printf("Mot : ");
  scanf("%99s", mot);
  n = strlen(mot);
  for (i = 0; i < n / 2; i++)
    if (mot[i] != mot[n - i - 1]) {
      palindrome = 0;
      break;
    }
  if (palindrome)
    printf("%s est un palindrome\\n", mot);
  else
    printf("%s n'est pas un palindrome\\n", mot);
  return 0;
}
\`\`\`

On compare le premier caractère au dernier, le deuxième à l'avant-dernier… jusqu'au milieu.`,
            ),
            ex(
              "ex-fonct-2",
              "manipulation",
              "difficile",
              "Tout en majuscules",
              "Transformer une chaîne avec les codes ASCII.",
              `Écrivez un programme qui lit un mot et l'affiche en majuscules, sans fonction de bibliothèque. Indication : \`'a' - 'A'\` vaut 32.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  char mot[100];
  int i = 0;
  printf("Mot : ");
  scanf("%99s", mot);
  while (mot[i] != '\\0') {
    if (mot[i] >= 'a' && mot[i] <= 'z')
      mot[i] = mot[i] - 32;   // ou mot[i] - ('a' - 'A')
    i++;
  }
  printf("%s\\n", mot);
  return 0;
}
\`\`\``,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("tableaux-et-chaines", "Les tableaux et les chaînes de caractères", [
    at(T1D, "facile")(one("m8-q1", "En C, quel est l'indice du premier élément d'un tableau ?", "0", ["1", "-1", "Il dépend de la taille"], "Les indices vont de 0 à taille − 1.")),
    at(T1D, "moyen")(one("m8-q2", "Quelle déclaration réserve un tableau de 10 réels en C ?", "float R[10];", ["float R(10);", "real R[1..10];", "float[10] R;"], "Type nom[Taille];")),
    at(TRAIT, "moyen")(one("m8-q3", "Que donne l'élimination des zéros sur le tableau 10 0 0 8 0 2 0 0 ?", "10 8 2", ["10 0 8 2", "0 0 0 0 0", "10 8 2 0 0"], "Seules les valeurs non nulles sont recopiées, dans l'ordre.")),
    at(T2D, "moyen")(one("m8-q4", "Quelle est la transposée de (1 2 3 / 4 5 6) ?", "(1 4 / 2 5 / 3 6)", ["(6 5 4 / 3 2 1)", "(1 2 / 3 4 / 5 6)", "(4 5 6 / 1 2 3)"], "Les lignes deviennent des colonnes.")),
    at(CHAINES, "facile")(one("m8-q5", "Par quel caractère se termine une chaîne en mémoire ?", "'\\0'", ["'\\n'", "' '", "'.'"], "Le caractère nul.")),
    at(FONCTIONS, "moyen")(one("m8-q6", "Quelle fonction concatène deux chaînes ?", "strcat", ["strcpy", "strcmp", "strlen"], "L'opérateur + ne fonctionne pas sur les chaînes.")),
    at(FONCTIONS, "moyen")(tf("m8-q7", "Pour lire une chaîne avec scanf, on écrit scanf(\"%s\", &chaine);", false, "Le & est omis : le nom du tableau est déjà une adresse.")),
  ]),
  exam: moduleExam("tableaux-et-chaines", "Les tableaux et les chaînes de caractères", 8, [
    at(T1D, "facile")(one("m8-e1", "Qu'ont en commun tous les éléments d'un tableau ?", "Leur type", ["Leur valeur", "Leur indice", "Rien"], "Un tableau regroupe des données de même type.")),
    at(T1D, "moyen")(one("m8-e2", "Avec int T[10];, quelle case n'existe pas ?", "T[10]", ["T[0]", "T[9]", "T[5]"], "La dernière case est T[9].")),
    at(TRAIT, "moyen")(one("m8-e3", "Dans la recherche de x = 0 dans 10 3 2 5 0 20 15 22, quelle position est affichée ?", "5", ["4", "0", "6"], "x est à l'indice 4, affiché comme position 4 + 1 = 5.")),
    at(TRAIT, "difficile")(one("m8-e4", "Après l'insertion de 10 en position 3 dans 1 2 3 4 5, quel est le tableau ?", "1 2 10 3 4 5", ["1 2 3 10 4 5", "1 10 2 3 4 5", "10 1 2 3 4 5"], "La position 3 correspond à l'indice 2.")),
    at(TRAIT, "moyen")(one("m8-e5", "Pourquoi écrit-on while (i < n && T[i] != x) dans cet ordre ?", "Pour ne jamais lire une case hors du tableau", ["Pour aller plus vite", "Par convention", "Parce que && est prioritaire"], "Si i < n est faux, la seconde condition n'est pas évaluée.")),
    at(T2D, "moyen")(one("m8-e6", "Quelle condition permet de calculer le produit A(n, m) × B(p, q) ?", "m = p", ["n = q", "n = p", "m = q"], "Colonnes de A = lignes de B ; le résultat est de taille (n, q).")),
    at(T2D, "difficile")(one("m8-e7", "Avec A = (1 2 1 / 2 1 3) et B = (−1 2 −2 / 2 1 1 / 2 −2 1), que vaut c₂₂ ?", "-1", ["0", "1", "6"], "2 × 2 + 1 × 1 + 3 × (−2) = 4 + 1 − 6 = −1.")),
    at(CHAINES, "moyen")(one("m8-e8", "Quelle déclaration de la chaîne \"Hello\" est correcte et terminée ?", "char s[] = \"Hello\";", ["char s[5] = \"Hello\";", "char s = \"Hello\";", "char s[5] = 'Hello';"], "Avec [5], il n'y a pas de place pour le '\\0'.")),
    at(CHAINES, "moyen")(one("m8-e9", "Dans char couleur[4][7] = {\"blanc\", \"bleu\", \"rouge\", \"noir\"};, que vaut couleur[1]?", "\"bleu\"", ["\"blanc\"", "'b'", "\"rouge\""], "La ligne d'indice 1.")),
    at(FONCTIONS, "moyen")(one("m8-e10", "Combien de voyelles compte le mot Informatique ?", "6", ["5", "4", "7"], "I, o, a, i, u, e.")),
    at(FONCTIONS, "difficile")(many("m8-e11", "Quelles opérations sont incorrectes sur deux chaînes s et t ?", ["s = t;", "if (s == t)", "s + t"], ["strcpy(s, t);", "strcmp(s, t)"], "Il faut strcpy, strcmp et strcat.")),
  ]),
};
