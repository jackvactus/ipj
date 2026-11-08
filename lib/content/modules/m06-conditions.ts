import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const SI = "structure-si-alors-sinon";
const IMBRIQUES = "conditions-imbriquees";
const SWITCH = "choix-multiple-switch";
const BRANCH = "instructions-de-branchement";

export const m06: SeedModule = {
  slug: "structures-conditionnelles",
  title: "Les structures conditionnelles",
  description:
    "Faire des choix dans un programme : Si … alors … sinon, l'opérateur ternaire, les conditions imbriquées (équation du second degré), le choix multiple switch et les branchements return, exit et goto.",
  objectives: [
    "Écrire une alternative simple et composée en pseudo-code et en C",
    "Combiner des conditions avec && et ||",
    "Résoudre l'équation du second degré avec des if imbriqués",
    "Utiliser switch, case, break et default",
    "Connaître return, exit et goto",
  ],
  illustration: "si-sinon",
  coverImage: "reseau-lumineux",
  chapters: [
    {
      slug: "alternatives",
      title: "Les alternatives",
      description: "Choisir entre deux blocs d'instructions, ou davantage.",
      lessons: [
        {
          slug: SI,
          title: "Si … alors … sinon",
          summary: "La structure conditionnelle simple, ses deux formes, l'opérateur ternaire et les conditions composées.",
          objectives: [
            "Écrire un Si … alors et un Si … alors … sinon",
            "Traduire ces structures en C avec if et else",
            "Utiliser l'opérateur ternaire ? :",
            "Combiner des conditions avec && et ||",
          ],
          durationMinutes: 16,
          sourcePages: "ASD1 61-65",
          body: `Les **instructions conditionnelles** réalisent des **tests** pour choisir la séquence d'instructions à exécuter, selon le résultat d'une condition. Elles sont de deux types : l'**alternative** (choix simple) et l'**aiguillage** (choix multiple).

Rappel : en C, une valeur logique **vraie** est un entier **non nul**, et **fausse** vaut **0**.

## Première forme : Si … alors

![Si (Condition) alors bloc (figure 4.1)](illus:si-alors)

\`\`\`algo
Si (Condition) alors
  bloc;
\`\`\`

\`\`\`c
if (Condition)
  bloc;
\`\`\`

Si la condition est vraie, le bloc est exécuté ; sinon, l'exécution continue directement en séquence.

## Deuxième forme : Si … alors … sinon

![Si (Condition) alors bloc1 sinon bloc2 (figure 4.2)](illus:si-sinon)

\`\`\`c
if (Condition)
  bloc1;
else
  bloc2;
\`\`\`

Si la condition est différente de 0 (vraie), ce sont les instructions de **bloc1** qui sont exécutées ; si elle vaut 0, celles de **bloc2**.

## Exemple : la différence positive de deux entiers

**Avec la première forme** : on calcule d = a − b, puis on change son signe s'il est négatif.

\`\`\`algo
Algorithme comparaison;
Var a, b, d : entier;
Début
  Ecrire('Entrer a et b : ');
  Lire(a, b);
  d <- a - b;
  Si (d < 0) alors d <- -d;
  Ecrire('Différence positive = ', d);
Fin.
\`\`\`

\`\`\`c
#include <stdio.h>
int main() {
  int a, b, d;
  printf("Entrer a et b : ");
  scanf("%d%d", &a, &b);
  d = a - b;
  if (d < 0)
    d = -d;
  printf("Difference positive = %d\\n", d);
  return 0;
}
\`\`\`

**Avec la deuxième forme** : \`Si (a ≥ b) alors d <- a - b sinon d <- b - a;\`

\`\`\`c
if (a >= b)
  d = a - b;
else
  d = b - a;
\`\`\`

## Troisième forme : l'opérateur ternaire

\`\`\`text
expression ? expression1 : expression2 ;
\`\`\`

Si \`expression\` est différente de 0 (vraie), \`expression1\` est évaluée ; sinon \`expression2\`.

\`\`\`c
(a > b) ? d = a - b : d = b - a;
max = (a > b) ? a : b;  // max vaut a si a > b, et b sinon
\`\`\`

## Les conditions composées

:::info
Une condition peut combiner plusieurs conditions avec **&&** (ET) et **||** (OU) : \`if (Condition1 && Condition2)\`, \`if (Condition1 || Condition2)\`. Ainsi, la structure

\`\`\`c
if (a > b)
  if (a > c)
    printf("Max= %d", a);
\`\`\`

peut être remplacée par \`if (a > b && a > c) printf("Max= %d", a);\`.
:::

## Exercice résolu : le calcul d'une remise

On cherche le prix à payer pour un article à P DA (dinars algériens). Une remise de **30 %** est accordée si la quantité achetée est **supérieure à 100** unités. Par exemple, P vaut 50 DA.

\`\`\`algo
Algorithme Calcul_Prix;
Const R = 0.3;
Var P, Pt, Qte : réel;
Début
  Ecrire('Entrer le prix unitaire et la quantité : ');
  Lire(P, Qte);
  Pt <- P * Qte;
  Si (Qte > 100) alors
    Pt <- Pt - Pt*R;
  Ecrire('Prix total = ', Pt);
Fin.
\`\`\`

\`\`\`c
#include <stdio.h>
#define R 0.3
int main() {
  float Pt, P, Qte;
  printf("Entrer le prix unitaire et la quantite : ");
  scanf("%f%f", &P, &Qte);
  Pt = P * Qte;
  if (Qte > 100)
    Pt = Pt - Pt*R;
  printf("Prix total = %.2f\\n", Pt);
  return 0;
}
\`\`\`

\`\`\`console
Entrer le prix unitaire et la quantite : 50 120
Prix total = 4200.00
\`\`\`

:::correction
Dans le support, l'algorithme teste \`Qte >= 100\` alors que l'énoncé et le programme C testent \`Qte > 100\`. Les deux doivent être cohérents : nous suivons l'énoncé, **strictement supérieure à 100**. Le support écrit aussi \`scanf("%f%f", @P, @Qte)\` : il faut \`&P\` et \`&Qte\`.
:::`,
          recap: `- **Si (C) alors bloc** : \`if (C) bloc;\` — le bloc n'est exécuté que si C est vraie.
- **Si (C) alors bloc1 sinon bloc2** : \`if (C) bloc1; else bloc2;\`.
- L'**opérateur ternaire** : \`max = (a > b) ? a : b;\`.
- Conditions composées : **&&** (ET), **||** (OU).
- En C, vrai = toute valeur non nulle, faux = 0.`,
          definitions: [
            { term: "Instruction conditionnelle", definition: "Une instruction qui choisit les instructions à exécuter selon le résultat d'une condition." },
            { term: "Alternative", definition: "Le choix entre deux blocs : Si … alors … sinon, en C if … else." },
            { term: "Condition", definition: "Une expression logique, vraie (non nulle) ou fausse (0)." },
            { term: "Opérateur ternaire", definition: "L'opérateur ? : qui choisit entre deux expressions : (a > b) ? a : b." },
            { term: "Condition composée", definition: "Une condition qui en combine plusieurs avec && (ET) ou || (OU)." },
          ],
          examples: `**L'entrée d'un cinéma.** « Si vous avez moins de 12 ans, alors tarif enfant, sinon tarif plein. » Et une condition composée : « Si c'est mercredi **et** que vous êtes étudiant, alors réduction ». La caisse applique exactement un \`if … else\`.`,
          pitfalls: `- **Écrire \`if (a = b)\`** au lieu de \`if (a == b)\` : on affecte au lieu de comparer.
- **Mettre un point-virgule après la condition** : \`if (d < 0); d = -d;\` exécute \`d = -d\` dans tous les cas.
- **Oublier les accolades** quand le bloc contient plusieurs instructions : seule la première dépend du \`if\`.`,
          check: [
            one("c-si-1", "Avec a = 3 et b = 8, que vaut d après if (a >= b) d = a - b; else d = b - a; ?", "5", ["-5", "11", "3"], "a ≥ b est faux : d = b − a = 5."),
            one("c-si-2", "Que vaut max = (a > b) ? a : b; avec a = 4 et b = 9 ?", "9", ["4", "1", "0"], "a > b est faux : max reçoit b."),
            tf("c-si-3", "if (a > b && a > c) est vraie seulement si a est plus grand que b et que c.", true, "&& exige que les deux conditions soient vraies."),
          ],
          exercises: [
            ex(
              "ex-si-1",
              "manipulation",
              "facile",
              "Pair ou impair",
              "Écrire une alternative complète en pseudo-code et en C.",
              `Écrivez l'algorithme, puis le programme C, qui lit un entier et affiche s'il est pair ou impair.`,
              `\`\`\`algo
Algorithme Parite;
Var n : entier;
Début
  Lire(n);
  Si (n mod 2 = 0) alors Ecrire(n, ' est pair')
  Sinon Ecrire(n, ' est impair');
Fin.
\`\`\`

\`\`\`c
#include <stdio.h>
int main() {
  int n;
  printf("Entrer un entier : ");
  scanf("%d", &n);
  if (n % 2 == 0)
    printf("%d est pair\\n", n);
  else
    printf("%d est impair\\n", n);
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-si-2",
              "manipulation",
              "moyen",
              "Admis ou ajourné, en C",
              "Traduire l'organigramme de la moyenne en programme C.",
              `Traduisez en C l'organigramme du module 3 : lire trois moyennes, afficher la moyenne générale, puis « Etudiant admis » si elle est supérieure ou égale à 10, « Etudiant ajourné » sinon.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  float moy1, moy2, moy3, moy;
  printf("Entrer les trois moyennes : ");
  scanf("%f%f%f", &moy1, &moy2, &moy3);
  moy = (moy1 + moy2 + moy3) / 3;
  printf("Moyenne = %.2f\\n", moy);
  if (moy >= 10)
    printf("Etudiant admis\\n");
  else
    printf("Etudiant ajourne\\n");
  return 0;
}
\`\`\``,
            ),
          ],
        },
        {
          slug: IMBRIQUES,
          title: "Les conditions imbriquées",
          summary: "La structure conditionnelle composée : l'équation du second degré, et le maximum de trois nombres.",
          objectives: [
            "Imbriquer des if … else",
            "Résoudre une équation du second degré dans tous les cas",
            "Trouver le maximum de plusieurs nombres avec un maximum provisoire",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 66-69",
          body: `La **structure conditionnelle composée** est formée d'une suite d'instructions \`if\` **imbriquées** : chaque bloc peut à son tour contenir des \`if\`.

\`\`\`c
if (Condition1)
  bloc1;
else
  if (Condition2)
    bloc2;
  else
    if (Condition3)
      bloc3;
    else
      …
\`\`\`

## Exemple : l'équation du second degré ax² + bx + c = 0

Un exemple typique, qui doit traiter **tous les cas** (c'est la complétude) :

- si **a = 0**, l'équation est du premier degré : si b = 0, il y a une infinité de solutions (c = 0) ou aucune (c ≠ 0) ; sinon, une solution x = −c/b ;
- si **a ≠ 0**, on calcule le **discriminant** d = b² − 4ac :
  - **d = 0** : une solution double, x = −b / 2a ;
  - **d > 0** : deux solutions réelles, (−b ± √d) / 2a ;
  - **d < 0** : deux solutions complexes, −b/2a ± i √(−d) / 2a.

\`\`\`c
#include <stdio.h>
#include <math.h>
int main() {
  float a, b, c, d;
  printf("\\nEntrer les coefficients de l'equation ax2+bx+c=0\\n");
  scanf("%f%f%f", &a, &b, &c);
  printf("\\nResolution de l'equation (%.2f)x2+(%.2f)x+(%.2f)=0\\n", a, b, c);
  if (a == 0)
    if (b == 0)
      if (c == 0)
        printf("Infinite de solutions\\n");
      else
        printf("Impossible\\n");
    else
      printf("Equation du premier degre :\\n Une solution x = %.2f\\n", -c/b);
  else {
    d = b*b - 4*a*c;
    if (d == 0)
      printf("Solution double x1 = x2 = %.2f\\n", -b/(2*a));
    else if (d > 0)
      printf("Deux solutions reelles : x1 = %.2f   x2 = %.2f\\n",
             (-b+sqrt(d))/(2*a), (-b-sqrt(d))/(2*a));
    else
      printf("Deux solutions complexes : x1 = %.2f + (%.2f) i \\t x2 = %.2f + (%.2f) i\\n",
             -b/(2*a), sqrt(-d)/(2*a), -b/(2*a), -sqrt(-d)/(2*a));
  }
  printf("\\nMerci et Au revoir !\\n");
  return 0;
}
\`\`\`

Les exécutions de la figure 4.3, une par cas :

\`\`\`console
Entrer les coefficients de l'equation ax2+bx+c=0
0 0 0
Resolution de l'equation (0.00)x2+(0.00)x+(0.00)=0
Infinite de solutions

0 0 4
Resolution de l'equation (0.00)x2+(0.00)x+(4.00)=0
Impossible

0 2 8
Resolution de l'equation (0.00)x2+(2.00)x+(8.00)=0
Equation du premier degre :
 Une solution x = -4.00

1 -2 1
Resolution de l'equation (1.00)x2+(-2.00)x+(1.00)=0
Solution double x1 = x2 = 1.00

1 12 1
Resolution de l'equation (1.00)x2+(12.00)x+(1.00)=0
Deux solutions reelles : x1 = -0.08   x2 = -11.92

8 1 1
Resolution de l'equation (8.00)x2+(1.00)x+(1.00)=0
Deux solutions complexes : x1 = -0.06 + (0.35) i    x2 = -0.06 + (-0.35) i
\`\`\`

:::info
Le \`else\` se rapporte toujours au **\`if\` le plus proche** qui n'a pas encore de \`else\`. Les accolades autour du bloc du dernier \`else\` sont obligatoires, car il contient plusieurs instructions.
:::

## Exercice résolu : le plus grand de trois entiers

**Avec des Si imbriqués :**

\`\`\`algo
Algorithme comparaison;
Var a, b, c : entier;
Début
  Ecrire('Entrer a, b et c : ');
  Lire(a, b, c);
  Si (a > b) alors
    Si (a > c) alors Ecrire('Max=', a)
    Sinon Ecrire('Max=', c)
  Sinon
    Si (b > c) alors Ecrire('Max=', b)
    Sinon Ecrire('Max=', c);
Fin.
\`\`\`

:::astuce
Quand le nombre de valeurs dépasse deux, la cascade de \`if\` imbriqués devient difficile à gérer. On suppose alors que la **première valeur est le maximum**, puis on la **remplace** au fur et à mesure par toute valeur plus grande. Cette méthode se généralise facilement, avec une boucle (module 7).
:::

![Trace : le maximum de trois nombres](widget:trace-max)

\`\`\`c
#include <stdio.h>
int main() {
  int a, b, c, Max;
  printf("Entrer a, b, c : ");
  scanf("%d%d%d", &a, &b, &c);
  Max = a;
  if (b > Max) Max = b;
  if (c > Max) Max = c;
  printf("Max=%d\\n", Max);
  return 0;
}
\`\`\``,
          recap: `- Des **if imbriqués** traitent plusieurs cas ; chaque \`else\` se rapporte au \`if\` le plus proche.
- Second degré : a = 0 (premier degré ou cas particuliers), sinon le **discriminant** d = b² − 4ac (d = 0, d > 0, d < 0).
- Le **maximum provisoire** : Max ← a, puis on le remplace par toute valeur plus grande.`,
          definitions: [
            { term: "Structure conditionnelle composée", definition: "Une suite d'instructions if imbriquées, pour distinguer plus de deux cas." },
            { term: "Discriminant", definition: "d = b² − 4ac : son signe donne le nombre et la nature des solutions de ax² + bx + c = 0." },
            { term: "Maximum provisoire", definition: "Une variable qui garde la plus grande valeur rencontrée jusqu'ici, mise à jour à chaque comparaison." },
          ],
          examples: `**Le barème d'une mention.** Moins de 10 : ajourné ; sinon moins de 12 : passable ; sinon moins de 14 : assez bien ; sinon moins de 16 : bien ; sinon très bien. Chaque « sinon » contient le test suivant : ce sont des conditions imbriquées.`,
          pitfalls: `- **Oublier un cas** : sans le test a = 0, le programme divise par zéro.
- **Associer un else au mauvais if** : utilisez des accolades et indentez pour lever toute ambiguïté.
- **Comparer des réels avec ==** : à cause des arrondis, \`d == 0\` peut échouer pour une valeur très proche de 0 ; on compare plutôt \`fabs(d) < epsilon\`.`,
          check: [
            one("c-imbr-1", "Pour 1x² − 2x + 1 = 0, que vaut le discriminant ?", "0", ["4", "-4", "8"], "d = (−2)² − 4 × 1 × 1 = 0 : solution double x = 1."),
            one("c-imbr-2", "Pour trouver le maximum de a, b et c, par quelle valeur initialise-t-on Max ?", "a", ["0", "La plus petite des trois", "c"], "On suppose a priori que la première valeur est le maximum."),
            tf("c-imbr-3", "En C, un else se rapporte au if le plus proche qui n'a pas de else.", true, "D'où l'intérêt des accolades et de l'indentation."),
          ],
          exercises: [
            ex(
              "ex-imbr-1",
              "manipulation",
              "moyen",
              "La mention au baccalauréat",
              "Écrire des conditions imbriquées qui couvrent tous les cas.",
              `Écrivez un programme C qui lit une moyenne sur 20 et affiche la mention : ajourné (moins de 10), passable (de 10 à moins de 12), assez bien (de 12 à moins de 14), bien (de 14 à moins de 16), très bien (16 et plus).`,
              `\`\`\`c
#include <stdio.h>
int main() {
  float moy;
  printf("Moyenne : ");
  scanf("%f", &moy);
  if (moy < 10)
    printf("Ajourne\\n");
  else if (moy < 12)
    printf("Passable\\n");
  else if (moy < 14)
    printf("Assez bien\\n");
  else if (moy < 16)
    printf("Bien\\n");
  else
    printf("Tres bien\\n");
  return 0;
}
\`\`\`

Chaque \`else\` sait déjà que les conditions précédentes sont fausses : inutile d'écrire \`moy >= 10 && moy < 12\`.`,
            ),
            ex(
              "ex-imbr-2",
              "comprehension",
              "difficile",
              "Tester tous les cas",
              "Choisir des jeux d'essai qui couvrent toutes les branches.",
              `Proposez six jeux de coefficients (a, b, c) qui font passer le programme du second degré par chacune de ses six branches, et donnez le résultat attendu.`,
              `1. **(0, 0, 0)** : infinité de solutions.
2. **(0, 0, 4)** : impossible.
3. **(0, 2, 8)** : premier degré, x = −4.
4. **(1, −2, 1)** : d = 0, solution double x = 1.
5. **(1, 12, 1)** : d = 140 > 0, x₁ ≈ −0,08 et x₂ ≈ −11,92.
6. **(8, 1, 1)** : d = −31 < 0, solutions complexes −0,06 ± 0,35 i.

Un programme n'est vérifié que si **chaque branche** a été testée.`,
            ),
          ],
        },
        {
          slug: SWITCH,
          title: "Le choix multiple : switch",
          summary: "L'aiguillage selon la valeur d'une expression : switch, case, break et default.",
          objectives: [
            "Écrire une instruction switch",
            "Comprendre le rôle de break et de default",
            "Associer une même séquence à plusieurs cas",
          ],
          durationMinutes: 14,
          sourcePages: "ASD1 69-71",
          body: `Le **choix multiple** (ou **aiguillage**) exécute une suite d'instructions selon la **valeur d'une expression discrète**, par exemple pour gérer un menu. On pourrait utiliser plusieurs \`if\`, mais le C offre une instruction spécialisée : **switch**.

\`\`\`c
switch (expression)
{
  case valeur1 : instructions;
                 break;
  case valeur2 : instructions;
                 break;
  …
  case valeurn : instructions;
                 break;
  default : instructions;
}
\`\`\`

- **expression** a une valeur de type **entier ou caractère** (un type scalaire discret, pas un réel) ;
- **valeur1, …, valeurn** sont des **constantes** entières ou caractères, et non des variables.

L'expression est évaluée ; le programme se branche sur le \`case\` dont la valeur est égale, et exécute les instructions **en séquence jusqu'au prochain \`break\`**. Si aucune valeur ne correspond, ce sont les instructions qui suivent **default** qui sont exécutées.

![L'aiguillage switch](illus:choix-multiple)

:::info
- Les instructions qui suivent un \`case\` ne forment pas un bloc : c'est **break** qui empêche le programme de continuer en séquence.
- Si **break est omis**, l'exécution se poursuit dans les instructions du \`case\` suivant. C'est utile quand plusieurs cas ont le même traitement.
- **default** traite les valeurs non prévues. Il est toujours recommandé de le prévoir.
:::

## Exercice résolu : une calculatrice

\`\`\`c
#include <stdio.h>
int main()
{
  int a, b;
  char c;
  printf("Entrer l'operation : ");
  scanf("%d%c%d", &a, &c, &b);
  switch (c)
  {
    case '+' : printf("Resultat = %d\\n", a+b);
               break;
    case '-' : printf("Resultat = %d\\n", a-b);
               break;
    case '*' : printf("Resultat = %d\\n", a*b);
               break;
    case '/' : if (b != 0)
                 printf("Resultat = %d\\n", a/b);
               else
                 printf("Division par 0\\n");
               break;
    default : printf("Mauvais symbole d'operation\\n");
  }
  return 0;
}
\`\`\`

\`\`\`console
Entrer l'operation : 12*4
Resultat = 48
\`\`\`

:::correction
Dans le support, le cas \`'*'\` affiche \`a-b\` : c'est une erreur de recopie, il faut bien sûr **\`a*b\`**. Notez aussi que la division \`a/b\` est entière, car a et b sont des entiers.
:::

## Plusieurs cas, un même traitement

Une même séquence peut être rattachée à plusieurs cas, en omettant \`break\` :

\`\`\`c
#include <stdio.h>
int main()
{
  char c;
  printf("Entrer le caractere : ");
  c = getchar();
  switch (c)
  {
    case '+' :
    case '-' :
    case '*' :
    case '/' : printf("Symbole d'operation\\n");
               break;
    case ',' :
    case '.' :
    case ';' :
    case '?' :
    case '!' : printf("Symbole de ponctuation\\n");
               break;
    default : printf("Autre\\n");
  }
  return 0;
}
\`\`\``,
          recap: `- \`switch (expression)\` aiguille selon la valeur d'une expression **entière ou caractère**.
- Chaque \`case\` est une **constante** ; l'exécution continue jusqu'au **break**.
- Sans break, on enchaîne sur le case suivant : utile pour regrouper des cas.
- **default** traite les valeurs non prévues.`,
          definitions: [
            { term: "switch", definition: "L'instruction de choix multiple du C, qui aiguille selon la valeur d'une expression discrète." },
            { term: "case", definition: "Une étiquette constante d'un switch : l'exécution commence là si l'expression lui est égale." },
            { term: "break", definition: "L'instruction qui sort du switch (ou d'une boucle) et empêche la suite de s'exécuter." },
            { term: "default", definition: "Le cas d'un switch exécuté quand aucune valeur ne correspond." },
          ],
          examples: `**Le menu vocal d'un service client.** « Tapez 1 pour la facturation, 2 pour l'assistance, 3 pour un conseiller. » Si vous tapez 7, une voix dit « Choix invalide » : c'est le \`default\`. Chaque touche mène à un traitement, puis l'appel s'arrête (\`break\`).`,
          pitfalls: `- **Oublier un break** : le programme exécute aussi le cas suivant. C'est l'erreur la plus fréquente avec switch.
- **Utiliser un réel ou une chaîne** dans \`switch\` : seuls les entiers et les caractères sont permis.
- **Mettre une variable après case** : les valeurs doivent être des constantes.`,
          check: [
            one("c-switch-1", "Quel type peut avoir l'expression d'un switch ?", "Entier ou caractère", ["Réel", "Chaîne de caractères", "N'importe quel type"], "Un type scalaire discret."),
            one("c-switch-2", "Que se passe-t-il si l'on oublie break à la fin d'un case ?", "L'exécution continue dans le case suivant", ["Le programme s'arrête", "Une erreur de compilation", "Le switch recommence"], "Les instructions s'exécutent en séquence jusqu'au prochain break."),
            tf("c-switch-3", "default est exécuté quand aucune valeur de case ne correspond.", true, "Il est recommandé de toujours le prévoir."),
          ],
          exercises: [
            ex(
              "ex-switch-1",
              "manipulation",
              "moyen",
              "Le jour de la semaine",
              "Écrire un switch complet avec default.",
              `Écrivez un programme C qui lit un numéro de 1 à 7 et affiche le jour correspondant (1 = lundi), ou « Numéro invalide ».`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int n;
  printf("Numero du jour (1 a 7) : ");
  scanf("%d", &n);
  switch (n) {
    case 1 : printf("Lundi\\n"); break;
    case 2 : printf("Mardi\\n"); break;
    case 3 : printf("Mercredi\\n"); break;
    case 4 : printf("Jeudi\\n"); break;
    case 5 : printf("Vendredi\\n"); break;
    case 6 : printf("Samedi\\n"); break;
    case 7 : printf("Dimanche\\n"); break;
    default : printf("Numero invalide\\n");
  }
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-switch-2",
              "comprehension",
              "difficile",
              "Le break oublié",
              "Prévoir l'effet de l'absence de break.",
              `Qu'affiche ce programme si n vaut 2 ? Et si n vaut 5 ?

\`\`\`c
switch (n) {
  case 1 : printf("un ");
  case 2 : printf("deux ");
  case 3 : printf("trois ");
           break;
  default : printf("autre ");
}
\`\`\``,
              `- **n = 2** : « deux trois ». On entre au case 2 ; sans break, on continue dans le case 3, puis le break arrête.
- **n = 5** : « autre ». Aucune valeur ne correspond, on exécute default.`,
            ),
          ],
        },
        {
          slug: BRANCH,
          title: "Les instructions de branchement",
          summary: "Interrompre le déroulement séquentiel : return, exit et goto.",
          objectives: [
            "Distinguer break, continue, return, goto et exit",
            "Terminer un programme avec exit(EXIT_FAILURE) en cas d'erreur",
            "Comprendre pourquoi goto est déconseillé",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 71-73",
          body: `Les **instructions de branchement** interrompent le déroulement séquentiel du programme par un **saut** (une rupture de séquence) vers une instruction plus bas, plus haut, ou vers une fonction appelante. Le C en compte **cinq** : **break**, **continue**, **return**, **goto** et **exit**.

![Les instructions de branchement](illus:branchement)

\`break\` a été vu avec \`switch\` ; il s'utilise aussi dans les boucles, comme \`continue\` (module 7).

## return

Dans un sous-programme, \`return\` permet de **sortir de la fonction** en cours et de rendre le contrôle à la fonction appelante, avec éventuellement une **valeur résultat**. Dans \`main\`, il rend le contrôle au **système d'exploitation**.

\`\`\`text
return expression ;
\`\`\`

Si l'expression est omise dans \`main\`, la valeur 0 est renvoyée ; dans une fonction qui doit renvoyer un résultat, la valeur renvoyée est indéfinie.

## exit

La fonction \`exit\`, de la bibliothèque \`<stdlib.h>\`, **met fin au programme** en indiquant une valeur de retour : \`exit(statut);\`. La valeur **0** (ou **EXIT_SUCCESS**) indique une fin correcte ; une valeur non nulle (ou **EXIT_FAILURE**) une fin anormale.

\`\`\`c
#include <stdio.h>
#include <stdlib.h> /* exit(), EXIT_FAILURE et EXIT_SUCCESS */
int main()
{
  float a, b, x;
  printf("Entrer les coefficients a et b : ");
  scanf("%f%f", &a, &b);
  if (a == 0) {
    printf("Oups, division par 0 !\\n"); /* afficher le message et arrêter le programme */
    exit(EXIT_FAILURE);                 // sortie avec échec
  }
  x = -b/a;
  printf("La solution x = %.2f\\n", x);
  exit(EXIT_SUCCESS); // renvoyer 0 en cas de succès
}
\`\`\`

## goto

L'instruction **goto** réalise un **saut inconditionnel** vers une instruction marquée par une **étiquette** (un identificateur suivi de deux-points), plus haut ou plus bas dans le code, **sans possibilité de retour**. Elle permet de sortir de plusieurs boucles imbriquées, ce que \`break\` ne permet pas.

\`\`\`c
#include <stdio.h>
int main()
{
  float a, b, x;
  printf("Entrer les coefficients a et b : ");
  scanf("%f%f", &a, &b);
  if (a == 0) goto Probleme; // en cas de division par 0, aller à l'étiquette Probleme
  x = -b/a;
  printf("La solution x = %.2f\\n", x);
  return 0;                  // renvoyer 0 en cas de succès
Probleme : printf("Division par 0 \\n");
  return 1;                  // renvoyer 1 en cas de division par 0
}
\`\`\`

\`\`\`console
Entrer les coefficients a et b : 0 8
Division par 0
--------------------------------
Process exited with return value 1

Entrer les coefficients a et b : 3 6
La solution x = -2.00
--------------------------------
Process exited with return value 0
\`\`\`

:::attention
\`goto\` rend un programme difficile à lire et à vérifier, car on ne sait plus d'où vient l'exécution. On lui préfère presque toujours un \`if … else\`, un \`break\` ou un \`return\`. Il est réservé à de rares cas, comme la sortie de boucles très imbriquées.
:::`,
          recap: `- Cinq branchements : **break**, **continue**, **return**, **goto**, **exit**.
- \`return\` quitte la fonction en cours (dans \`main\`, rend la main au système).
- \`exit(statut)\` (\`<stdlib.h>\`) termine le programme : EXIT_SUCCESS (0) ou EXIT_FAILURE.
- \`goto étiquette\` : saut inconditionnel, à éviter.`,
          definitions: [
            { term: "Branchement", definition: "Une rupture de la séquence : un saut vers une autre instruction ou vers la fonction appelante." },
            { term: "return", definition: "L'instruction qui quitte la fonction en cours, en renvoyant éventuellement une valeur." },
            { term: "exit", definition: "La fonction de stdlib.h qui termine le programme en renvoyant un statut au système." },
            { term: "goto", definition: "Un saut inconditionnel vers une instruction marquée par une étiquette." },
            { term: "Étiquette", definition: "Un identificateur suivi de deux-points, qui marque une instruction cible d'un goto." },
          ],
          examples: `**Une alarme incendie.** Quoi que vous fassiez, quand elle sonne, vous quittez immédiatement le bâtiment : c'est \`exit\`. \`return\`, c'est quitter la salle où vous êtes pour revenir au couloir, à l'endroit d'où vous étiez venu.`,
          pitfalls: `- **Oublier \`#include <stdlib.h>\`** avant d'utiliser \`exit\`, EXIT_SUCCESS ou EXIT_FAILURE.
- **Abuser de goto** : le programme devient un « plat de spaghettis » impossible à suivre.
- **Croire que return termine toujours le programme** : il ne termine le programme que dans \`main\`.`,
          check: [
            one("c-branch-1", "Quelle bibliothèque définit exit, EXIT_SUCCESS et EXIT_FAILURE ?", "<stdlib.h>", ["<stdio.h>", "<math.h>", "<string.h>"], "Standard library."),
            one("c-branch-2", "Combien d'instructions de branchement le C propose-t-il selon le support ?", "Cinq", ["Deux", "Trois", "Sept"], "break, continue, return, goto et exit."),
            tf("c-branch-3", "goto permet de revenir automatiquement à l'endroit d'où l'on est parti.", false, "C'est un saut sans possibilité de retour."),
          ],
          exercises: [
            ex(
              "ex-branch-1",
              "manipulation",
              "moyen",
              "Remplacer le goto",
              "Réécrire un programme sans goto, avec une alternative.",
              `Réécrivez le programme de l'équation ax + b = 0 qui utilise \`goto Probleme\`, sans goto, avec un \`if … else\`. Conservez les mêmes valeurs de retour.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  float a, b, x;
  printf("Entrer les coefficients a et b : ");
  scanf("%f%f", &a, &b);
  if (a == 0) {
    printf("Division par 0\\n");
    return 1;
  } else {
    x = -b/a;
    printf("La solution x = %.2f\\n", x);
    return 0;
  }
}
\`\`\`

Le programme est plus lisible : chaque cas est visible au même endroit.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("structures-conditionnelles", "Les structures conditionnelles", [
    at(SI, "facile")(one("m6-q1", "Que fait if (d < 0) d = -d; ?", "Il rend d positif s'il était négatif", ["Il met d à 0", "Il compare d à -d", "Il affiche d"], "C'est la première forme : Si … alors.")),
    at(SI, "moyen")(one("m6-q2", "Quelle instruction écrit en une ligne « max vaut a si a > b, et b sinon » ?", "max = (a > b) ? a : b;", ["max = a > b;", "if (a > b) max = b;", "max = (a > b) : a ? b;"], "L'opérateur ternaire.")),
    at(IMBRIQUES, "moyen")(one("m6-q3", "Pour l'équation 1x² + 12x + 1 = 0, combien de solutions réelles ?", "Deux", ["Une solution double", "Aucune", "Une infinité"], "d = 144 − 4 = 140 > 0.")),
    at(IMBRIQUES, "facile")(tf("m6-q4", "Si a = 0, l'équation ax² + bx + c = 0 est du premier degré (ou un cas particulier).", true, "Il faut d'abord tester a pour éviter une division par zéro.")),
    at(SWITCH, "moyen")(one("m6-q5", "Quelle instruction termine un case pour ne pas exécuter le suivant ?", "break", ["continue", "default", "exit"], "break sort du switch.")),
    at(SWITCH, "moyen")(tf("m6-q6", "On peut écrire case x : avec une variable x.", false, "Les valeurs des case sont des constantes.")),
    at(BRANCH, "facile")(one("m6-q7", "Quelle valeur renvoie exit(EXIT_SUCCESS) ?", "0", ["1", "-1", "Aucune"], "EXIT_SUCCESS vaut 0.")),
  ]),
  exam: moduleExam("structures-conditionnelles", "Les structures conditionnelles", 6, [
    at(SI, "facile")(one("m6-e1", "Quand le bloc d'un if (Condition) est-il exécuté ?", "Quand la condition est vraie, c'est-à-dire non nulle", ["Toujours", "Quand la condition vaut 0", "Jamais"], "En C, toute valeur non nulle est vraie.")),
    at(SI, "moyen")(one("m6-e2", "Que vaut d avec a = 9 et b = 4 après : d = a - b; if (d < 0) d = -d; ?", "5", ["-5", "13", "4"], "d = 5, qui n'est pas négatif.")),
    at(SI, "difficile")(one("m6-e3", "Pourquoi if (d < 0); d = -d; est-il faux ?", "Le point-virgule termine le if : d = -d s'exécute toujours", ["Il manque des accolades", "d doit être un réel", "Il faut écrire d =- d"], "Un if suivi d'un point-virgule a une instruction vide.")),
    at(SI, "moyen")(one("m6-e4", "Dans l'exercice de remise, quel est le prix total pour P = 50 DA et 120 unités ?", "4 200 DA", ["6 000 DA", "1 800 DA", "4 500 DA"], "50 × 120 = 6 000, moins 30 % : 4 200.")),
    at(IMBRIQUES, "moyen")(one("m6-e5", "Que vaut le discriminant de 8x² + x + 1 = 0 ?", "-31", ["31", "33", "-33"], "1 − 4 × 8 × 1 = −31 : deux solutions complexes.")),
    at(IMBRIQUES, "difficile")(one("m6-e6", "Pour 0x² + 0x + 4 = 0, qu'affiche le programme du support ?", "Impossible", ["Infinite de solutions", "x = -4.00", "Solution double"], "a = 0, b = 0 et c ≠ 0 : aucune solution.")),
    at(IMBRIQUES, "moyen")(one("m6-e7", "Avec la méthode du maximum provisoire et a = 7, b = 15, c = 9, combien de fois Max change-t-il après son initialisation ?", "Une fois", ["Zéro fois", "Deux fois", "Trois fois"], "Max = 7, puis 15 ; 9 n'est pas plus grand que 15.")),
    at(SWITCH, "facile")(one("m6-e8", "À quoi sert default dans un switch ?", "À traiter les valeurs qui ne correspondent à aucun case", ["À sortir du switch", "À définir la valeur initiale", "À répéter le switch"], "Il évite qu'une valeur imprévue passe inaperçue.")),
    at(SWITCH, "difficile")(one("m6-e9", "Dans le programme qui classe les caractères, qu'affiche la saisie de '?' ?", "Symbole de ponctuation", ["Symbole d'operation", "Autre", "Rien"], "Les cas ',', '.', ';', '?' et '!' partagent le même traitement.")),
    at(BRANCH, "moyen")(one("m6-e10", "Que fait return dans la fonction main ?", "Il rend le contrôle au système d'exploitation", ["Il recommence le programme", "Il appelle une autre fonction", "Il affiche la valeur de retour"], "Dans une autre fonction, il revient à la fonction appelante.")),
    at(BRANCH, "moyen")(many("m6-e11", "Quelles sont des instructions de branchement du C ?", ["goto", "return", "exit"], ["switch", "printf"], "Le C en compte cinq : break, continue, return, goto et exit.")),
  ]),
};
