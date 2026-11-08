import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const WHILE = "boucle-tant-que";
const DOWHILE = "boucle-faire-tant-que";
const FOR = "boucle-pour";
const NESTED = "boucles-imbriquees";
const RUPTURE = "break-et-continue";

export const m07: SeedModule = {
  slug: "instructions-de-repetition",
  title: "Les boucles",
  description:
    "Répéter des instructions : Tant que (while), Faire … tant que (do … while) et Pour (for), les boucles imbriquées, et les ruptures de séquence break et continue. Somme, factorielle, PGCD d'Euclide, nombres premiers.",
  objectives: [
    "Choisir entre while, do … while et for",
    "Initialiser et faire progresser un compteur",
    "Calculer une somme, une factorielle et un PGCD avec une boucle",
    "Imbriquer des boucles correctement",
    "Utiliser break et continue",
  ],
  illustration: "tant-que",
  coverImage: "vagues-numeriques",
  chapters: [
    {
      slug: "trois-boucles",
      title: "Les trois boucles du C",
      description: "Tant que, Faire … tant que et Pour.",
      lessons: [
        {
          slug: WHILE,
          title: "La boucle Tant que (while)",
          summary: "Répéter tant qu'une condition est vraie : somme cumulée, factorielle, nombre de chiffres.",
          objectives: [
            "Écrire une boucle Tant que en pseudo-code et en C",
            "Initialiser et faire évoluer un compteur",
            "Suivre la trace d'une boucle",
          ],
          durationMinutes: 20,
          sourcePages: "ASD1 74-78",
          body: `Les **structures de répétition**, communément appelées **boucles**, exécutent plusieurs fois la même suite d'instructions. La répétition dépend d'une **condition de contrôle** : une expression, ou une variable **compteur** incrémentée ou décrémentée jusqu'à une valeur finale. Le C fournit trois instructions de boucle.

## Tant que

**Tant que la condition est vraie**, le contenu de la boucle est exécuté. La condition est testée **au début** de chaque tour : il est donc possible de **ne jamais entrer** dans la boucle.

![La boucle Tant que (figure 5.1)](illus:tant-que)

\`\`\`algo
Tantque (Condition) faire
  bloc;
\`\`\`

\`\`\`c
while (Condition)
  bloc;
\`\`\`

:::correction
Le support écrit « Tant que la condition est **fausse**, le contenu de la boucle est exécuté » : c'est l'inverse. La boucle s'exécute **tant que la condition est vraie** et s'arrête dès qu'elle devient fausse.
:::

## Exemple 1 : la somme cumulée s = 1 + 2 + … + n

\`\`\`algo
Algorithme somme_cumulee;
Var i, n, s : entier;
Début
  Ecrire('Entrer la valeur de n : ');
  Lire(n);
  s <- 0; i <- 1;
  Tant que i <= n faire
  Début
    s <- s + i;
    i <- i + 1;
  Fin;
  Ecrire('s=', s);
Fin.
\`\`\`

:::correction
Le support écrit \`s <- s+1\` dans la boucle : il faut **\`s <- s+i\`**, sinon on compte les tours au lieu de les additionner. Le programme C du support est, lui, correct.
:::

\`\`\`c
#include <stdio.h>
int main()
{ int n, i = 1, s = 0; // initialisation de i à 1 et de s à 0
  printf("Entrer n : ");
  scanf("%d", &n);
  while (i <= n)
  { s = s + i;  // s augmente de i
    i = i + 1;  // ou bien i++ : i augmente de 1
  }
  printf("s= %d\\n", s);
  return 0;
}
\`\`\`

Suivez la boucle tour par tour, et changez n :

![Trace : la somme cumulée](widget:trace-somme)

## Exemple 2 : la factorielle n! = 1 × 2 × 3 × … × n

Le produit part de **1**, l'élément neutre de la multiplication. La variable \`f\` est déclarée \`long\`, car la factorielle croît très vite ; elle s'affiche avec le format \`%ld\`.

\`\`\`c
#include <stdio.h>
int main()
{ int n, i = 1;
  long f = 1;  // long : la valeur croît très vite
  printf("Entrer n : ");
  scanf("%d", &n);
  while (i <= n)
  { f = f * i;
    i++;
  }
  printf("%d! = %ld\\n", n, f);
  return 0;
}
\`\`\`

![Trace : la factorielle](widget:trace-factorielle)

## Exemple 3 : la factorielle n! = n × (n − 1) × … × 1

On peut aussi faire décroître n. Comme n est modifié, on l'affiche **avant** la boucle :

\`\`\`algo
Algorithme factorielle;
Var n, f : entier;
Début
  Ecrire('Entrer la valeur de n : ');
  Lire(n);
  Ecrire(n, '!=');  (* afficher n d'abord, puisqu'il sera modifié *)
  f <- 1;
  Tant que n >= 2 faire
  Début
    f <- f*n;
    n <- n-1;
  Fin;
  Ecrire(f);
Fin.
\`\`\`

## Exemple 4 : le nombre de chiffres d'un entier

\`\`\`c
#include <stdio.h>
int main() {
  int nombre, compteur = 0, aux; // aux : variable auxiliaire de traitement
  printf("Entrez un nombre entier : ");
  scanf("%d", &nombre);
  if (nombre == 0)        // cas où le nombre est nul
    compteur = 1;
  else {
    aux = nombre;         // préserver la valeur de nombre pour l'affichage
    if (aux < 0)          // cas où nombre < 0
      aux = -aux;
    while (aux != 0) {    // compter les chiffres
      aux = aux / 10;
      compteur++;
    }
  }
  printf("Le nombre %d contient %d chiffre(s)\\n", nombre, compteur);
  return 0;
}
\`\`\`

![Trace : le nombre de chiffres](widget:trace-chiffres)

:::info
- Si le bloc ne contient qu'une instruction, les délimiteurs \`Début … Fin\` (ou les accolades en C) sont omis.
- Une boucle fondée sur un **compteur** demande son **initialisation** avant la boucle et son **incrémentation** (ou décrémentation) dans la boucle.
- Le compteur peut avancer d'un certain **pas** : \`i = i + 2\`.
- La condition peut être composée : \`while (Condition1 && Condition2)\`.
:::`,
          recap: `- \`while (Condition) bloc;\` répète le bloc **tant que la condition est vraie**, testée **avant** chaque tour (0 tour possible).
- Un compteur demande une **initialisation**, puis une **progression** dans la boucle.
- Somme : on part de **0** ; produit (factorielle) : on part de **1**.
- Si une variable est modifiée par la boucle, gardez-en une copie pour l'affichage.`,
          definitions: [
            { term: "Boucle", definition: "Une structure qui répète une suite d'instructions selon une condition de contrôle." },
            { term: "Compteur", definition: "Une variable qui compte les tours d'une boucle : initialisée avant, incrémentée ou décrémentée dedans." },
            { term: "Itération", definition: "Un tour de boucle : une exécution du bloc répété." },
            { term: "Accumulateur", definition: "Une variable qui cumule un résultat au fil des tours, comme une somme ou un produit." },
            { term: "Boucle infinie", definition: "Une boucle dont la condition ne devient jamais fausse : le programme ne se termine pas." },
          ],
          examples: `**Remplir un seau à la fontaine.** Tant que le seau n'est pas plein, ajouter un verre d'eau. Si le seau est déjà plein en arrivant, on ne verse rien : c'est le « 0 tour possible » de la boucle Tant que.`,
          pitfalls: `- **Oublier de faire progresser le compteur** : \`while (i <= n) s = s + i;\` ne s'arrête jamais, car i ne change pas.
- **Mal initialiser** : une somme part de 0, un produit de 1. Un produit initialisé à 0 vaut toujours 0.
- **Mettre un point-virgule après while** : \`while (i <= n);\` est une boucle vide, souvent infinie.`,
          check: [
            one("c-while-1", "Combien de fois le bloc de while (i <= n) est-il exécuté si i vaut 5 et n vaut 3 au départ ?", "Zéro fois", ["Une fois", "Trois fois", "Indéfiniment"], "La condition est fausse dès le premier test."),
            one("c-while-2", "Avec quelle valeur initialise-t-on une variable qui calcule un produit ?", "1", ["0", "-1", "n"], "1 est l'élément neutre de la multiplication."),
            tf("c-while-3", "Dans une boucle while, la condition est testée avant chaque tour.", true, "C'est pourquoi on peut ne jamais entrer dans la boucle."),
          ],
          exercises: [
            ex(
              "ex-while-1",
              "manipulation",
              "facile",
              "La somme des nombres pairs",
              "Écrire une boucle while avec un pas différent de 1.",
              `Écrivez un programme C qui lit n et calcule la somme des nombres pairs de 2 à n : 2 + 4 + 6 + … Pour n = 10, on obtient 30.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int n, i = 2, s = 0;
  printf("Entrer n : ");
  scanf("%d", &n);
  while (i <= n) {
    s = s + i;
    i = i + 2;   // pas de 2
  }
  printf("Somme des pairs = %d\\n", s);
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-while-2",
              "manipulation",
              "moyen",
              "La somme des chiffres",
              "Adapter l'algorithme du nombre de chiffres.",
              `En vous inspirant du programme qui compte les chiffres, écrivez un programme qui calcule la **somme des chiffres** d'un entier positif. Pour 2025, on obtient 2 + 0 + 2 + 5 = 9. Indication : \`aux % 10\` donne le dernier chiffre.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int nombre, aux, somme = 0;
  printf("Entrez un entier positif : ");
  scanf("%d", &nombre);
  aux = nombre;
  while (aux != 0) {
    somme = somme + aux % 10;  // ajouter le dernier chiffre
    aux = aux / 10;            // le retirer
  }
  printf("Somme des chiffres de %d = %d\\n", nombre, somme);
  return 0;
}
\`\`\``,
            ),
          ],
        },
        {
          slug: DOWHILE,
          title: "La boucle Faire … tant que (do … while)",
          summary: "Une boucle testée à la fin, exécutée au moins une fois ; le PGCD par Euclide et par différences successives.",
          objectives: [
            "Écrire une boucle do … while",
            "Distinguer while et do … while",
            "Calculer un PGCD par la méthode d'Euclide et par différences successives",
          ],
          durationMinutes: 20,
          sourcePages: "ASD1 78-82",
          body: `À l'inverse de la boucle Tant que, l'instruction **Faire … Tant que** (**do … while**) réalise le test **après** l'exécution du bloc : le bloc est donc exécuté **au moins une fois**.

![La boucle Faire … tant que (figure 5.2)](illus:faire-tant-que)

\`\`\`algo
Faire
  bloc;
Tant que (Condition);
\`\`\`

\`\`\`c
do
  bloc;
while (Condition);
\`\`\`

:::info
Avec do … while, la condition est vérifiée **à la fin** : le bloc s'exécute au moins une fois avant le premier test. Remarquez le **point-virgule** après \`while (Condition)\`.
:::

## Exemple 1 : la factorielle

\`\`\`c
#include <stdio.h>
int main()
{ int n;
  long f = 1;
  printf("Entrer n : ");
  scanf("%d", &n);
  printf("%d! = ", n);
  do {
    f = f*n;
    n--;
  } while (n > 1);
  printf("%ld\\n", f);
  return 0;
}
\`\`\`

:::attention
Cette version donne un résultat faux pour **n = 0** : le bloc s'exécute une fois, et f vaut 1 × 0 = 0, alors que **0! = 1**. La boucle while, qui peut ne faire aucun tour, traite correctement ce cas.
:::

## Exemple 2 : le PGCD par la méthode d'Euclide

On calcule le **plus grand commun diviseur** de deux nombres a et b, positifs et non nuls, avec a > b, par **divisions successives** : on divise a par b, puis b par le reste obtenu, et ainsi de suite jusqu'à obtenir un **reste nul**. Le **dernier diviseur** est le PGCD.

\`\`\`algo
Algorithme pgcd;
Var a, b, r : entier;
Début
  Ecrire('Entrer a et b avec b non nul : ');
  Lire(a, b);
  Tantque (b <> 0) faire
  Début
    r <- a mod b;  (* mod : le reste de la division entière *)
    a <- b;
    b <- r;
  Fin;
  Ecrire('PGCD=', a);
Fin.
\`\`\`

![Trace : le PGCD par divisions successives](widget:trace-pgcd)

\`\`\`c
#include <stdio.h>
int main() {
  int a, b, r;
  printf("Donner a et b avec b non nul : ");
  scanf("%d%d", &a, &b);
  while (b != 0)
  { r = a % b;  // % : le reste de la division entière
    a = b;
    b = r;
  }
  printf("Le PGCD est : %d\\n", a);  // le PGCD se trouve dans a
  return 0;
}
\`\`\`

La version avec **do … while** est identique, la condition étant placée à la fin : \`do { r = a % b; a = b; b = r; } while (b != 0);\`. Comme b est non nul au départ, les deux versions donnent le même résultat.

## Exemple 3 : le PGCD par différences successives

:::info
Le calcul du PGCD par **différences successives** montre que les deux boucles n'ont pas toujours le même effet sur les variables.
:::

**Principe** : le PGCD de deux nombres est le PGCD de leur différence et du plus petit d'entre eux.

- si a = b, alors PGCD(a, b) = a = b ;
- si a > b, alors PGCD(a, b) = PGCD(a − b, b) ;
- si b > a, alors PGCD(a, b) = PGCD(a, b − a).

\`\`\`algo
Algorithme pgcd;
Var a, b : entier;
Début
  Ecrire('Entrer a et b : ');
  Lire(a, b);
  Tantque (a <> b) faire
    Si (a > b) alors a <- a - b
    sinon b <- b - a;
  Ecrire('PGCD=', a);
Fin.
\`\`\`

![Trace : le PGCD par différences successives](widget:trace-pgcd-differences)

Avec **Faire … Tant que**, il faut vérifier que b > a avant de soustraire, pour ne rien calculer quand a = b dès le départ :

\`\`\`c
do
  if (a > b) a = a - b;
  else if (b > a) b = b - a; // on vérifie b > a pour ne pas soustraire si a = b
while (a != b);
\`\`\``,
          recap: `- \`do bloc; while (Condition);\` : le test est **à la fin**, le bloc s'exécute **au moins une fois**.
- **PGCD d'Euclide** : \`r = a % b; a = b; b = r;\` tant que b ≠ 0 ; le PGCD est dans a.
- **Différences successives** : on soustrait le plus petit du plus grand jusqu'à a = b.
- Attention aux cas limites : la factorielle de 0 vaut 1.`,
          definitions: [
            { term: "do … while", definition: "La boucle Faire … tant que, dont la condition est testée après le bloc : au moins un tour." },
            { term: "PGCD", definition: "Le plus grand commun diviseur de deux entiers : PGCD(84, 36) = 12." },
            { term: "Algorithme d'Euclide", definition: "Le calcul du PGCD par divisions successives : le dernier diviseur avant un reste nul est le PGCD." },
            { term: "Modulo", definition: "Le reste de la division entière : mod en pseudo-code, % en C." },
          ],
          examples: `**Un distributeur qui demande votre code.** Il le demande **au moins une fois**, puis recommence **tant que** le code est faux : c'est exactement une boucle do … while. Une boucle while serait absurde ici, car il faut d'abord saisir le code pour pouvoir le vérifier.`,
          pitfalls: `- **Oublier le point-virgule** après \`while (Condition)\` dans un do … while.
- **Utiliser do … while quand 0 tour est possible** : la factorielle de 0 devient fausse.
- **Lancer Euclide avec b = 0** : la division par zéro est impossible ; il faut b non nul.`,
          check: [
            one("c-dowhile-1", "Combien de fois au minimum le bloc d'un do … while est-il exécuté ?", "Une fois", ["Zéro fois", "Deux fois", "Cela dépend du compilateur"], "La condition est testée après le bloc."),
            one("c-dowhile-2", "Que vaut PGCD(84, 36) ?", "12", ["6", "4", "36"], "84 = 36 × 2 + 12 ; 36 = 12 × 3 + 0."),
            tf("c-dowhile-3", "Avec l'algorithme d'Euclide, le PGCD est le dernier diviseur avant un reste nul.", true, "Il se retrouve dans la variable a à la sortie de la boucle."),
          ],
          exercises: [
            ex(
              "ex-dowhile-1",
              "manipulation",
              "moyen",
              "Saisir une note valide",
              "Utiliser do … while pour contrôler une saisie.",
              `Écrivez un programme C qui demande une note entre 0 et 20, et redemande tant que la valeur saisie n'est pas valide. Pourquoi do … while est-il adapté ?`,
              `\`\`\`c
#include <stdio.h>
int main() {
  float note;
  do {
    printf("Entrer une note entre 0 et 20 : ");
    scanf("%f", &note);
  } while (note < 0 || note > 20);
  printf("Note enregistree : %.2f\\n", note);
  return 0;
}
\`\`\`

do … while est adapté, car il faut **saisir la note au moins une fois** avant de pouvoir la vérifier.`,
            ),
            ex(
              "ex-dowhile-2",
              "comprehension",
              "difficile",
              "Euclide à la main",
              "Dérouler l'algorithme d'Euclide.",
              `Faites la trace de l'algorithme d'Euclide pour a = 1 071 et b = 462. Quel est le PGCD ?`,
              `| a | b | r = a mod b |
| --- | --- | --- |
| 1 071 | 462 | 147 |
| 462 | 147 | 21 |
| 147 | 21 | 0 |
| 21 | 0 | fin |

**PGCD(1 071, 462) = 21**. Vous pouvez vérifier avec la trace interactive.`,
            ),
          ],
        },
        {
          slug: FOR,
          title: "La boucle Pour (for)",
          summary: "La boucle à compteur : initialisation, test et progression sur une seule ligne.",
          objectives: [
            "Écrire une boucle for",
            "Traduire une boucle for en boucle while",
            "Calculer une somme alternée avec une boucle for",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 82-83",
          body: `La boucle **Pour** regroupe sur une seule ligne les trois éléments d'une boucle à compteur.

\`\`\`c
for (expression1; expression2; expression3)
  bloc;
\`\`\`

est équivalente à :

\`\`\`c
expression1;
while (expression2)
{
  bloc;
  expression3;
}
\`\`\`

![Les trois parties d'une boucle for](illus:boucle-pour)

- **expression1** initialise la variable compteur, **une seule fois**, avant d'entrer dans la boucle ;
- **expression2** est le **test de continuation**, évalué **avant chaque tour** ;
- **expression3** est évaluée **à la fin de chaque tour** pour faire progresser la boucle.

En pseudo-code, on écrit : \`Pour i <- 1 à n faire bloc;\`

## Exemple : une somme alternée

Calculons s = x − x²/2 + x³/3 − … + (−1)ⁿ⁺¹ xⁿ/n.

- **Entrée** : x, réel, et n, entier naturel.
- **Sortie** : la somme s, réelle.

\`\`\`c
#include <stdio.h>
#include <math.h>
int main()
{
  int i, n, signe = 1;  // signe vaut alternativement 1 et -1
  float s = 0, x;
  printf("Entrez la valeur x : ");
  scanf("%f", &x);
  printf("Entrez la valeur n : ");
  scanf("%i", &n);
  for (i = 1; i <= n; i++)
  {
    s = s + signe*pow(x, i)/i;
    signe = -signe;
  }
  printf("s=%f\\n", s);
  return 0;
}
\`\`\`

\`\`\`console
Entrez la valeur x : 1
Entrez la valeur n : 4
s=0.583333
\`\`\`

Pour x = 1 et n = 4 : 1 − 1/2 + 1/3 − 1/4 = 0,583333.

:::correction
Le support écrit la somme \`x + x²/2 − x³/3 + …\`. Le programme, avec \`signe\` qui commence à 1, calcule en réalité **x − x²/2 + x³/3 − …** : c'est cette formule qui est juste (quand n devient grand, elle tend vers ln(1 + x)).
:::

:::astuce
La boucle **for** convient quand on connaît le **nombre de tours** à l'avance (parcourir un tableau, répéter n fois). Les boucles **while** et **do … while** conviennent quand ce nombre dépend d'une condition (attendre une saisie valide, calculer un PGCD).
:::`,
          recap: `- \`for (init; test; progression) bloc;\` équivaut à \`init; while (test) { bloc; progression; }\`.
- L'**initialisation** est faite une fois, le **test** avant chaque tour, la **progression** à la fin de chaque tour.
- for : nombre de tours connu ; while et do … while : nombre de tours dépendant d'une condition.`,
          definitions: [
            { term: "Boucle for", definition: "La boucle Pour : for (initialisation; test; progression) bloc;" },
            { term: "Test de continuation", definition: "La condition évaluée avant chaque tour : la boucle continue tant qu'elle est vraie." },
            { term: "Somme alternée", definition: "Une somme dont les termes changent de signe à chaque rang, comme x − x²/2 + x³/3 − …" },
          ],
          examples: `**Monter un escalier de 12 marches.** On part de la marche 1 (initialisation), on vérifie qu'on n'est pas en haut (test), on monte d'une marche (progression). On sait d'avance qu'il y a 12 marches : c'est le cas idéal pour une boucle for.`,
          pitfalls: `- **Mettre des virgules au lieu de points-virgules** : \`for (i = 1, i <= n, i++)\` est faux.
- **Se tromper de borne** : \`for (i = 0; i <= 10; i++)\` fait 11 tours, pas 10.
- **Modifier le compteur dans le bloc** : la boucle devient difficile à suivre.`,
          check: [
            one("c-for-1", "Combien de tours fait for (i = 1; i <= 10; i++) ?", "10", ["9", "11", "1"], "i prend les valeurs 1 à 10."),
            one("c-for-2", "Quand l'expression3 d'une boucle for est-elle évaluée ?", "À la fin de chaque tour", ["Une seule fois, au début", "Avant chaque tour", "Après la boucle"], "C'est la progression du compteur."),
            tf("c-for-3", "Toute boucle for peut s'écrire avec une boucle while.", true, "expression1; while (expression2) { bloc; expression3; }"),
          ],
          exercises: [
            ex(
              "ex-for-1",
              "manipulation",
              "facile",
              "Une table de multiplication",
              "Écrire une boucle for simple.",
              `Écrivez un programme C qui lit un entier n et affiche sa table de multiplication de 1 à 10, sous la forme « 7 x 3 = 21 ».`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int n, i;
  printf("Table de : ");
  scanf("%d", &n);
  for (i = 1; i <= 10; i++)
    printf("%d x %d = %d\\n", n, i, n*i);
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-for-2",
              "manipulation",
              "moyen",
              "Réécrire avec while",
              "Passer d'une boucle for à une boucle while équivalente.",
              `Réécrivez avec une boucle while la boucle de la somme alternée : \`for (i = 1; i <= n; i++) { s = s + signe*pow(x, i)/i; signe = -signe; }\``,
              `\`\`\`c
i = 1;
while (i <= n) {
  s = s + signe*pow(x, i)/i;
  signe = -signe;
  i++;
}
\`\`\`

L'initialisation passe avant la boucle, et la progression \`i++\` à la fin du bloc.`,
            ),
          ],
        },
      ],
    },
    {
      slug: "boucles-avancees",
      title: "Imbriquer et interrompre les boucles",
      description: "Les boucles imbriquées, break et continue.",
      lessons: [
        {
          slug: NESTED,
          title: "Les boucles imbriquées",
          summary: "Une boucle dans une boucle : triangles d'étoiles et table de multiplication.",
          objectives: [
            "Respecter la règle d'imbrication des boucles",
            "Écrire deux boucles imbriquées",
            "Prévoir l'affichage d'un programme à boucles imbriquées",
          ],
          durationMinutes: 14,
          sourcePages: "ASD1 83-85",
          body: `Des boucles sont **imbriquées** lorsqu'une boucle est placée **à l'intérieur** d'une autre. La boucle interne s'exécute **entièrement** à chaque tour de la boucle externe (englobante). On peut imbriquer les trois types de boucles : while, do … while et for.

:::attention
Une boucle peut contenir une ou plusieurs boucles, mais **la boucle interne doit toujours se terminer en premier**. Deux boucles qui se chevauchent sont interdites.
:::

![Imbrications permises et interdites](illus:boucles-imbriquees)

## Exemple : un triangle d'étoiles

\`\`\`c
#include <stdio.h>
int main()
{ int i, j;
  for (i = 1; i <= 10; i++)
  {
    for (j = 10; j >= i; j--)
      printf("*");
    printf("\\n");
  }
  return 0;
}
\`\`\`

\`\`\`console
**********
*********
********
*******
******
*****
****
***
**
*
\`\`\`

Pour chaque valeur de i (une ligne), la boucle interne affiche 10 − i + 1 étoiles, puis on passe à la ligne.

## Exercice résolu : que font ces programmes ?

**Programme 1** :

\`\`\`c
#include <stdio.h>
int main() {
  int i = 1, j;
  while (i <= 5)
  { j = 1;
    while (j <= i)
    { printf("*");
      j++; }
    printf("\\n");
    i++; }
  return 0;
}
\`\`\`

Il affiche un **triangle croissant** de 5 lignes : 1 étoile, puis 2, 3, 4 et 5.

**Programme 2** :

\`\`\`c
#include <stdio.h>
int main() {
  int i = 1, j;
  while (i <= 10)
  { j = 1;
    while (j <= 10)
    { printf("%d\\t", i*j);
      j++; }
    printf("\\n");
    i++; }
  return 0;
}
\`\`\`

Il affiche la **table de multiplication** de 1 à 10 : la ligne i contient i×1, i×2, …, i×10, séparés par des tabulations.

:::astuce
Remarquez \`j = 1;\` **à l'intérieur** de la boucle externe : le compteur interne doit être réinitialisé à chaque nouvelle ligne. Placé avant la boucle externe, il ne serait initialisé qu'une fois, et seule la première ligne s'afficherait.
:::`,
          recap: `- La boucle interne s'exécute **entièrement** à chaque tour de la boucle externe.
- La boucle interne doit **se terminer en premier** : pas de chevauchement.
- Réinitialisez le compteur interne **dans** la boucle externe.
- Deux boucles imbriquées de n tours exécutent le bloc interne n × n fois.`,
          definitions: [
            { term: "Boucles imbriquées", definition: "Une boucle placée à l'intérieur d'une autre ; l'interne s'exécute entièrement à chaque tour de l'externe." },
            { term: "Boucle externe", definition: "La boucle englobante, qui contient la boucle interne." },
            { term: "Tabulation \\t", definition: "Le caractère qui aligne les affichages en colonnes." },
          ],
          examples: `**Une horloge.** L'aiguille des minutes fait un tour complet (60 positions) pendant que celle des heures avance d'une seule position : la boucle des minutes est imbriquée dans celle des heures. En 12 heures, l'aiguille des minutes passe par 12 × 60 = 720 positions.`,
          pitfalls: `- **Utiliser le même compteur** pour les deux boucles : la boucle externe est perturbée.
- **Oublier de réinitialiser** le compteur interne à chaque tour de la boucle externe.
- **Oublier le passage à la ligne** après la boucle interne : tout s'affiche sur une seule ligne.`,
          check: [
            one("c-nested-1", "Combien d'étoiles affichent deux boucles imbriquées de 4 tours chacune, avec un printf(\"*\") dans la boucle interne ?", "16", ["8", "4", "12"], "4 × 4 = 16."),
            one("c-nested-2", "Quelle boucle doit se terminer en premier ?", "La boucle interne", ["La boucle externe", "N'importe laquelle", "Les deux en même temps obligatoirement"], "La boucle interne se termine avant, ou en même temps que l'externe ; jamais de chevauchement."),
          ],
          exercises: [
            ex(
              "ex-nested-1",
              "manipulation",
              "moyen",
              "Un rectangle de nombres",
              "Écrire deux boucles for imbriquées.",
              `Écrivez un programme qui affiche le motif suivant, pour n = 4 lignes :

\`\`\`console
1
1 2
1 2 3
1 2 3 4
\`\`\``,
              `\`\`\`c
#include <stdio.h>
int main() {
  int i, j, n = 4;
  for (i = 1; i <= n; i++) {
    for (j = 1; j <= i; j++)
      printf("%d ", j);
    printf("\\n");
  }
  return 0;
}
\`\`\`

La ligne i affiche les nombres de 1 à i : la borne de la boucle interne dépend du compteur externe.`,
            ),
          ],
        },
        {
          slug: RUPTURE,
          title: "Interrompre une boucle : break et continue",
          summary: "Sortir d'une boucle avec break, passer au tour suivant avec continue ; le nombre magique et les nombres premiers.",
          objectives: [
            "Sortir d'une boucle avec break",
            "Passer au tour suivant avec continue",
            "Savoir que break n'interrompt que sa propre boucle",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 85-88",
          body: `Les **instructions de rupture de séquence** rompent le déroulement séquentiel d'une suite d'instructions.

![break et continue](illus:break-continue)

## break

**break** provoque l'**interruption de la boucle** (ou du switch) la plus proche : le contrôle passe à l'instruction qui suit cette boucle.

**Exemple** : un jeu qui demande le nombre magique, avec 5 tentatives.

\`\`\`c
#include <stdio.h>
int main()
{
  int i, magique = 14, n;
  for (i = 1; i <= 5; i++)
  { printf("Entrez le nombre magique (entre 10 et 20): ");
    scanf("%d", &n);
    if (n == magique)
    { printf("Bravo! c'est le nombre magique!\\n");
      break;
    }
    if (i == 5) printf("Pas de chance, vous avez perdu !\\n");
    else if (n < magique)
      printf("Oups, essayez un nombre plus grand (attention, il vous reste %d tentatives)!\\n", 5-i);
    else
      printf("Oups, essayez un nombre plus petit (attention, il vous reste %d tentatives)!\\n", 5-i);
  }
  return 0;
}
\`\`\`

\`\`\`console
Entrez le nombre magique (entre 10 et 20): 10
Oups, essayez un nombre plus grand (attention, il vous reste 4 tentatives)!
Entrez le nombre magique (entre 10 et 20): 12
Oups, essayez un nombre plus grand (attention, il vous reste 3 tentatives)!
Entrez le nombre magique (entre 10 et 20): 14
Bravo! c'est le nombre magique!
\`\`\`

:::correction
Dans la version du support, le test \`if (5-i==0)\` est fait **avant** la comparaison avec le nombre magique : à la 5e tentative, même la bonne réponse est déclarée perdue. Ici, on teste d'abord si le nombre est trouvé.
:::

## Exercice résolu : un nombre premier

Un entier n est premier s'il est supérieur à 1 et n'a pas d'autre diviseur que 1 et lui-même. On cherche un diviseur entre 2 et n − 1 ; **dès qu'on en trouve un, break arrête la boucle**.

\`\`\`c
#include <stdio.h>
int main() {
  int n, i;
  int estPremier = 1; // 1 signifie vrai
  printf("Entrez un nombre : ");
  scanf("%d", &n);
  if (n <= 1)
    estPremier = 0;
  else
    for (i = 2; i < n; i++) {
      if (n % i == 0) {
        estPremier = 0; // n n'est pas premier
        break;          // break arrête la boucle dès qu'un diviseur est trouvé
      }
    }
  if (estPremier)
    printf("%d est un nombre premier.\\n", n);
  else
    printf("%d n'est pas un nombre premier.\\n", n);
  return 0;
}
\`\`\`

![Trace : n est-il premier ?](widget:trace-premier)

:::attention
**break est local à sa boucle.** Avec deux boucles imbriquées, break n'arrête que la boucle **où il se trouve** (l'interne) ; la boucle externe continue normalement.
:::

\`\`\`c
for (i = 1; i < 5; i++) {
  printf("Valeur de i = %d\\n", i);
  for (j = 1; j < 3; j++) {
    printf("  Valeur de j = %d\\n", j);
    if (j == 2)
      break;  // arrête uniquement la boucle j
  }
}
printf("Boucle externe i terminee normalement.\\n");
\`\`\`

Ce code affiche les valeurs de i de 1 à 4, et pour chacune j = 1 et j = 2. Pour rompre les deux boucles en même temps, on ajoute un test après la boucle interne :

\`\`\`c
for (i = 1; i < 5; i++) {
  printf("Valeur de i = %d\\n", i);
  for (j = 1; j < 3; j++) {
    printf("  Valeur de j = %d\\n", j);
    if (j == 2)
      break;   // arrête uniquement la boucle j
  }
  if (j == 2)
    break;     // arrête aussi la boucle i
}
printf("Boucle externe rompue au meme temps que la boucle interne.\\n");
\`\`\`

\`\`\`console
Valeur de i = 1
  Valeur de j = 1
  Valeur de j = 2
Boucle externe rompue au meme temps que la boucle interne.
\`\`\`

## continue

**continue** force le passage à l'**itération suivante** de la boucle la plus proche : il interrompt les instructions restantes du tour, **sans quitter la boucle**.

**Exemple** : lire 10 entiers et compter les valeurs nulles.

\`\`\`c
#include <stdio.h>
int main()
{
  int i, n, nbz = 0;
  for (i = 1; i <= 10; i++)
  {
    printf("Entrez un nombre entier : ");
    scanf("%d", &n);
    if (n != 0) continue;
    nbz++;
  }
  printf("Le nombre de valeurs nulles lues est : %d\\n", nbz);
  return 0;
}
\`\`\`

Avec les saisies −1, 23, 0, 21, −4, 0, 0, 8, −20, 0, le programme affiche : **Le nombre de valeurs nulles lues est : 4**.`,
          recap: `- **break** quitte la boucle (ou le switch) la plus proche.
- **continue** passe directement au tour suivant, sans quitter la boucle.
- break est **local** : dans des boucles imbriquées, il n'arrête que la boucle où il se trouve.
- Pour un nombre premier, on s'arrête au **premier diviseur** trouvé.`,
          definitions: [
            { term: "break", definition: "Interrompt la boucle (ou le switch) la plus proche ; l'exécution reprend après celle-ci." },
            { term: "continue", definition: "Passe à l'itération suivante de la boucle, en sautant la fin du tour en cours." },
            { term: "Nombre premier", definition: "Un entier supérieur à 1 qui n'a pas d'autre diviseur que 1 et lui-même : 2, 3, 5, 7, 11, 13…" },
            { term: "Drapeau (indicateur)", definition: "Une variable booléenne, comme estPremier, qui mémorise qu'un événement a eu lieu." },
          ],
          examples: `**Chercher ses clés dans 10 tiroirs.** Dès que vous les trouvez, vous arrêtez d'ouvrir les tiroirs : c'est **break**. Si un tiroir est fermé à clé, vous passez directement au suivant sans le fouiller : c'est **continue**.`,
          pitfalls: `- **Croire que break arrête toutes les boucles** : il n'arrête que la plus proche.
- **Placer le compteur après continue dans une boucle while** : \`continue\` saute l'incrémentation, et la boucle devient infinie. Avec for, la progression est toujours faite.
- **Chercher des diviseurs jusqu'à n** au lieu de n − 1 : n divise toujours n.`,
          check: [
            one("c-rupture-1", "Que fait continue dans une boucle ?", "Il passe directement au tour suivant", ["Il quitte la boucle", "Il recommence la boucle depuis le début", "Il termine le programme"], "Les instructions restantes du tour sont sautées."),
            one("c-rupture-2", "Dans deux boucles imbriquées, un break placé dans la boucle interne arrête :", "Seulement la boucle interne", ["Les deux boucles", "Seulement la boucle externe", "Le programme"], "break est local à sa boucle."),
            tf("c-rupture-3", "21 est un nombre premier.", false, "21 = 3 × 7 : le programme trouve le diviseur 3 et s'arrête."),
          ],
          exercises: [
            ex(
              "ex-rupture-1",
              "manipulation",
              "moyen",
              "Somme jusqu'à zéro",
              "Utiliser break pour arrêter une saisie.",
              `Écrivez un programme qui lit des entiers et calcule leur somme ; la saisie s'arrête dès que l'utilisateur tape 0. Utilisez une boucle \`while (1)\` et \`break\`.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int n, somme = 0;
  while (1) {           // boucle « infinie », quittée par break
    printf("Entier (0 pour finir) : ");
    scanf("%d", &n);
    if (n == 0)
      break;
    somme = somme + n;
  }
  printf("Somme = %d\\n", somme);
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-rupture-2",
              "manipulation",
              "difficile",
              "Les nombres premiers jusqu'à 50",
              "Combiner boucles imbriquées et break.",
              `Écrivez un programme qui affiche tous les nombres premiers de 2 à 50.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int n, i, estPremier;
  for (n = 2; n <= 50; n++) {
    estPremier = 1;
    for (i = 2; i < n; i++)
      if (n % i == 0) {
        estPremier = 0;
        break;          // inutile de chercher d'autres diviseurs
      }
    if (estPremier)
      printf("%d ", n);
  }
  printf("\\n");
  return 0;
}
\`\`\`

\`\`\`console
2 3 5 7 11 13 17 19 23 29 31 37 41 43 47
\`\`\`

Le break n'arrête que la boucle des diviseurs : la boucle sur n continue.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("instructions-de-repetition", "Les boucles", [
    at(WHILE, "facile")(one("m7-q1", "Que vaut s après la boucle s = 0; i = 1; while (i <= 4) { s = s + i; i++; } ?", "10", ["4", "6", "15"], "1 + 2 + 3 + 4 = 10.")),
    at(WHILE, "moyen")(one("m7-q2", "Pourquoi la boucle while (i <= n) s = s + i; ne s'arrête-t-elle jamais ?", "i n'est jamais modifié", ["s n'est pas initialisé", "n est trop grand", "Il manque un point-virgule"], "Sans progression du compteur, la condition reste vraie.")),
    at(DOWHILE, "moyen")(one("m7-q3", "Quelle boucle exécute toujours son bloc au moins une fois ?", "do … while", ["while", "for", "Aucune"], "Le test est fait après le bloc.")),
    at(DOWHILE, "moyen")(one("m7-q4", "Quel est le PGCD de 48 et 18 ?", "6", ["2", "3", "12"], "48 = 18 × 2 + 12 ; 18 = 12 × 1 + 6 ; 12 = 6 × 2 + 0.")),
    at(FOR, "facile")(one("m7-q5", "Quelle boucle for affiche les entiers de 1 à 10 ?", "for (i = 1; i <= 10; i++)", ["for (i = 1; i < 10; i++)", "for (i = 0; i <= 10; i++)", "for (i = 10; i >= 1; i++)"], "i < 10 s'arrête à 9 ; i = 0 commence à 0.")),
    at(NESTED, "moyen")(one("m7-q6", "Combien de lignes affiche le premier programme de l'exercice 7 (while (i <= 5)) ?", "5", ["10", "15", "1"], "Une ligne par valeur de i, de 1 à 5.")),
    at(RUPTURE, "moyen")(one("m7-q7", "Avec les saisies -1 23 0 21 -4 0 0 8 -20 0, combien de valeurs nulles le programme avec continue compte-t-il ?", "4", ["3", "5", "6"], "Les 3e, 6e, 7e et 10e valeurs sont nulles.")),
  ]),
  exam: moduleExam("instructions-de-repetition", "Les boucles", 7, [
    at(WHILE, "facile")(one("m7-e1", "Quand la condition d'une boucle while est-elle testée ?", "Avant chaque tour", ["Après chaque tour", "Une seule fois", "Jamais"], "On peut donc ne jamais entrer dans la boucle.")),
    at(WHILE, "moyen")(one("m7-e2", "Pourquoi la variable f de la factorielle est-elle déclarée long ?", "Parce que la factorielle croît très vite", ["Parce qu'elle est décimale", "Parce que n est négatif", "Par habitude"], "13! dépasse déjà la capacité d'un int de 4 octets.")),
    at(WHILE, "difficile")(one("m7-e3", "Combien de tours fait la boucle du programme qui compte les chiffres pour le nombre -2025 ?", "4", ["5", "3", "2025"], "2025 → 202 → 20 → 2 → 0 : 4 divisions par 10.")),
    at(DOWHILE, "moyen")(one("m7-e4", "Pourquoi la factorielle écrite avec do … while donne-t-elle 0 pour n = 0 ?", "Le bloc s'exécute une fois et calcule f = 1 × 0", ["Parce que f est un long", "Parce que la boucle ne fait aucun tour", "Parce que 0! vaut 0"], "0! vaut 1 : il fallait une boucle while.")),
    at(DOWHILE, "moyen")(one("m7-e5", "Dans l'algorithme d'Euclide, quelle est la condition de la boucle ?", "b <> 0", ["a <> b", "r = 0", "a > b"], "On s'arrête quand le reste, rangé dans b, est nul.")),
    at(DOWHILE, "difficile")(one("m7-e6", "Avec la méthode des différences successives, par quelles valeurs passe (a, b) à partir de (84, 36) ?", "(48, 36), (12, 36), (12, 24), (12, 12)", ["(36, 12), (12, 0)", "(48, 36), (12, 12)", "(84, 48), (36, 12)"], "On soustrait le plus petit du plus grand jusqu'à l'égalité : le PGCD vaut 12.")),
    at(FOR, "moyen")(one("m7-e7", "Quel est l'équivalent while de for (i = 0; i < n; i++) bloc; ?", "i = 0; while (i < n) { bloc; i++; }", ["while (i < n) { i = 0; bloc; i++; }", "i = 0; while (i < n) { i++; }", "i = 0; do { bloc; } while (i < n);"], "Initialisation avant, progression à la fin du bloc.")),
    at(FOR, "difficile")(one("m7-e8", "Que vaut la somme alternée x − x²/2 + x³/3 − x⁴/4 pour x = 1 ?", "Environ 0,5833", ["1", "2,0833", "0"], "1 − 0,5 + 0,3333 − 0,25 = 0,5833.")),
    at(NESTED, "moyen")(one("m7-e9", "Dans le programme qui affiche la table de multiplication, que se passe-t-il si j = 1; est placé avant la boucle externe ?", "Seule la première ligne s'affiche", ["Rien ne change", "La table s'affiche deux fois", "Le programme ne compile pas"], "Le compteur interne n'est pas réinitialisé : il vaut 11 dès la 2e ligne.")),
    at(RUPTURE, "facile")(one("m7-e10", "Quelle instruction quitte immédiatement la boucle la plus proche ?", "break", ["continue", "return", "default"], "continue passe au tour suivant.")),
    at(RUPTURE, "moyen")(many("m7-e11", "Lesquels de ces nombres sont premiers ?", ["13", "29", "2"], ["21", "1", "27"], "1 n'est pas premier ; 21 = 3 × 7 ; 27 = 3 × 9.")),
  ]),
};
