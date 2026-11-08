import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const ENUM = "enumerations";
const STRUCT = "structures-enregistrements";
const UNION = "unions";

export const m09: SeedModule = {
  slug: "types-personnalises",
  title: "Les types personnalisés",
  description:
    "Créer ses propres types : énumérations, structures (enregistrements) avec leurs champs, tableaux de structures, pointeurs, et unions. Évaluer un polynôme, compter des points sur les axes.",
  objectives: [
    "Déclarer une énumération et connaître les valeurs de ses constantes",
    "Déclarer, initialiser et manipuler une structure",
    "Accéder aux champs avec . et ->",
    "Distinguer structure et union",
  ],
  illustration: "structure-champs",
  coverImage: "cubes-lumineux",
  chapters: [
    {
      slug: "types-du-programmeur",
      title: "Les types définis par le programmeur",
      description: "Énumérations, structures et unions.",
      lessons: [
        {
          slug: ENUM,
          title: "Les énumérations",
          summary: "Un type ordinal dont on énumère les valeurs : enum, valeurs implicites et imposées, typedef.",
          objectives: [
            "Déclarer un type énuméré et une variable de ce type",
            "Connaître les valeurs entières associées aux constantes",
            "Imposer certaines valeurs",
            "Renommer un type énuméré avec typedef",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 116-118",
          body: `En plus des **types de base**, dits primitifs (\`int\`, \`char\`, \`double\`, \`bool\`…), un programme peut avoir besoin de **types personnalisés**, qui représentent des entités plus complexes adaptées au problème.

## Le type énuméré

Le C permet de manipuler des **types ordinaux** avec le concept d'**énumération**. Un type énuméré est un **ensemble fini d'éléments**, énumérés dans un certain ordre : les mois de l'année, les notes de musique, les couleurs d'un drapeau, les marques de voitures… Ses valeurs sont des **constantes entières**, de type \`int\`, numérotées **dans l'ordre où elles apparaissent, à partir de 0**.

\`\`\`text
enum identificateur {constante1, constante2, …, constanten};
\`\`\`

\`\`\`c
enum jour {Dim, Lun, Mar, Mer, Jeu, Ven, Sam};
enum drapeau {vert, blanc, rouge};
enum moyen_voyage {voiture, camion, bus, train, avion, bateau};
…
enum jour j;  // la variable j est de type énumération jour
\`\`\`

## Les valeurs des constantes

Le compilateur associe automatiquement une valeur entière à chaque constante :

\`\`\`c
#include <stdio.h>
enum couleur_claire {blanc, gris, bleu_ciel, rose, vert_eau};
int main()
{ enum couleur_claire clr = blanc;
  printf("\\nLa premiere couleur a la valeur : %d\\n", (int)clr);
  printf("\\nLa couleur bleu ciel a la valeur : %d\\n", bleu_ciel);
  return 0;
}
\`\`\`

\`\`\`console
La premiere couleur a la valeur : 0
La couleur bleu ciel a la valeur : 2
\`\`\`

On peut **imposer** les valeurs : avec \`enum couleur_claire {blanc=4, gris=6, bleu_ciel=8, rose=10, vert_eau=12};\`, le programme affiche **4** et **8**.

On peut aussi n'en imposer que **certaines** : une constante sans valeur prend **la valeur de la précédente plus 1**.

![Les valeurs d'une énumération](illus:enumeration)

\`\`\`c
enum couleur_claire {blanc, gris=50, bleu_ciel, rose=70, vert_eau};
\`\`\`

\`\`\`console
blanc= 0
bleu_ciel= 51
vert_eau= 71
\`\`\`

## Renommer avec typedef

On peut renommer un type énuméré avec \`typedef\` pour alléger son utilisation :

\`\`\`c
enum note_musicale {DO, RE, MI, FA, SOL, LA, SI};
typedef enum note_musicale nm;
…
nm note;  // note est de type nm, abréviation de enum note_musicale
\`\`\`

:::correction
Le support écrit les notes \`{do, ré, mi, fa, sol, la, si}\`. En C, un identificateur ne peut contenir d'accent (\`ré\`), et \`do\` est un **mot-clé** (la boucle do … while) : on les écrit donc en majuscules, \`DO, RE, MI…\`.
:::`,
          recap: `- \`enum nom {c1, c2, …};\` définit un ensemble fini de constantes entières.
- Par défaut : **0**, puis **précédente + 1**.
- On peut imposer des valeurs : \`{blanc, gris = 50, bleu_ciel}\` donne 0, 50, 51.
- \`typedef enum nom alias;\` permet d'écrire \`alias variable;\`.`,
          definitions: [
            { term: "Type personnalisé", definition: "Un type défini par le programmeur à partir des types de base : énumération, structure, union." },
            { term: "Énumération", definition: "Un type dont on énumère les valeurs possibles, des constantes entières : enum jour {Dim, Lun, …};" },
            { term: "Type ordinal", definition: "Un type dont les valeurs sont ordonnées et dénombrables, comme les entiers ou les énumérations." },
          ],
          examples: `**Les feux tricolores.** \`enum feu {VERT, ORANGE, ROUGE};\` : le programme d'un carrefour écrit \`if (f == ROUGE)\`, bien plus lisible que \`if (f == 2)\`. Pour le compilateur, c'est pourtant la même chose : ROUGE vaut 2.`,
          pitfalls: `- **Utiliser un accent ou un mot-clé** comme constante : \`ré\` et \`do\` sont interdits.
- **Oublier qu'une énumération commence à 0** : dans \`enum jour {Dim, Lun, …}\`, Lun vaut 1.
- **Croire que deux constantes de même valeur sont impossibles** : \`{a = 1, b = 1}\` est permis, mais rarement souhaitable.`,
          check: [
            one("c-enum-1", "Dans enum jour {Dim, Lun, Mar, Mer, Jeu, Ven, Sam};, que vaut Mer ?", "3", ["4", "2", "0"], "Dim = 0, Lun = 1, Mar = 2, Mer = 3."),
            one("c-enum-2", "Dans enum c {blanc, gris = 50, bleu_ciel};, que vaut bleu_ciel ?", "51", ["2", "50", "1"], "La précédente plus 1."),
            tf("c-enum-3", "Les constantes d'une énumération sont des entiers.", true, "De type int."),
          ],
          exercises: [
            ex(
              "ex-enum-1",
              "manipulation",
              "moyen",
              "Les mois de l'année",
              "Déclarer une énumération qui commence à une valeur imposée.",
              `Déclarez une énumération des 12 mois, de sorte que JANVIER vaille 1 et DECEMBRE 12. Écrivez ensuite l'instruction qui affiche la valeur de MARS.`,
              `\`\`\`c
enum mois {JANVIER = 1, FEVRIER, MARS, AVRIL, MAI, JUIN,
           JUILLET, AOUT, SEPTEMBRE, OCTOBRE, NOVEMBRE, DECEMBRE};
…
printf("MARS = %d\\n", MARS);  // affiche 3
\`\`\`

Il suffit d'imposer la première valeur : les suivantes valent la précédente plus 1.`,
            ),
          ],
        },
        {
          slug: STRUCT,
          title: "Les structures (enregistrements)",
          summary: "Regrouper des champs de types différents : déclaration, initialisation, accès, affectation, pointeurs ; polynôme et points.",
          objectives: [
            "Déclarer un type structure et des variables de ce type",
            "Initialiser une structure",
            "Accéder aux champs avec . et ->",
            "Utiliser un tableau de structures",
          ],
          durationMinutes: 24,
          sourcePages: "ASD1 118-123",
          body: `Le C offre une autre façon que les tableaux de regrouper des données : les **structures**. À la différence d'un tableau, les données d'une structure **ne sont pas nécessairement du même type**. Une structure (\`struct\`, *record* en Pascal) est une collection de **champs** de types divers : types de base, tableaux, pointeurs ou structures déjà déclarées.

## Déclarer une structure

Pour définir un type structure Etudiant, composé de quatre champs (nom, prénom, code et date de naissance) :

\`\`\`c
// définition du type struct Date (date de naissance)
struct Date {
  int jour, mois, an;
};

// définition du type struct Etudiant
struct Etudiant {
  char nom[30], prenom[25];
  int code;
  struct Date dns;
};

// déclaration d'un tableau E dont les valeurs sont de type struct Etudiant
struct Etudiant E[100];
\`\`\`

![Un tableau de structures](illus:structure-champs)

On peut omettre le nom de la structure pour déclarer directement une variable :

\`\`\`c
struct {
  char nom[30], prenom[25];
  int code;
  struct Date dns;
} E[100];  // un tableau E dont les valeurs sont de ce type
\`\`\`

D'autres exemples :

\`\`\`c
struct Livre {
  int cote;
  char titre[50];
  char auteur[50];
  char resume[200];
};

struct Point {  // un point : une abscisse x et une ordonnée y
  float x, y;
};
\`\`\`

:::info
La déclaration de variables est plus simple si la structure est nommée avec **typedef** :

\`\`\`c
typedef struct {
  char nom[20];
  char prenom[30];
  int age;
} Personne;

Personne p1, p2;  // le nom du type est Personne, et non struct Personne
\`\`\`
:::

:::correction
Dans la structure Etudiant, le support écrit le champ \`Date dns;\`. En C, sans typedef, il faut écrire **\`struct Date dns;\`**. (En C++, \`Date dns;\` est accepté.)
:::

## Initialiser une structure

Comme un tableau, avec une liste de valeurs entre accolades, dans l'ordre des champs :

\`\`\`c
struct Point p = {12.5, 2.3};  // 12.5 est l'abscisse et 2.3 l'ordonnée du point p
\`\`\`

:::attention
On ne peut pas initialiser les membres **dans la déclaration du type** : \`struct Point { float x = 0.5, y = 12; };\` provoque une erreur de compilation. Déclarer un type ne réserve aucune mémoire : la mémoire n'est allouée qu'à la création des variables.
:::

## Opérations sur les structures

**Accéder à un champ** : avec le **point**, \`variable.champ\`.

\`\`\`c
strcpy(E[10].nom, "Gates");            // un champ chaîne se remplit avec strcpy
strcpy(E[10].prenom, "William Henry");
E[10].dns.jour = 28;
E[10].dns.mois = 10;
E[10].dns.an = 1955;
\`\`\`

:::correction
Le support écrit \`E[10].nom = "William Henry";\`. Or une chaîne ne peut pas être affectée avec \`=\` (module 8) : il faut **\`strcpy\`**. Le nom et le prénom étaient aussi inversés : le nom est Gates.
:::

**Affecter une structure à une autre** est permis, champ par champ automatiquement :

\`\`\`c
Personne p1, p2;
…
p1 = p2;  // tous les champs de p2 sont copiés dans p1
\`\`\`

**Pointeurs vers une structure** : on accède aux champs avec la flèche **->**.

\`\`\`c
struct Personne {
  char nom[20];
  char prenom[30];
  int age;
};
struct Personne *p;
struct Personne personne;
…
p = &personne;
printf("%s\\t%s\\t%d\\n", p->nom, p->prenom, p->age);
\`\`\`

:::attention
**Aucune comparaison** n'est possible entre deux structures : les opérateurs \`==\` et \`!=\` ne peuvent pas être employés. On compare les champs un par un.
:::

## Exercice 19 : évaluer un polynôme

Chaque terme du polynôme est une structure : un **coefficient** et un **degré**.

\`\`\`c
#include <stdio.h>
#include <math.h>
#define Max_termes 10
typedef struct
{ int coef;
  int degre;
} Terme;
Terme p[Max_termes];
int main() {
  int i, n;
  float x, valeur = 0;
  printf("Nombre de termes du polynome : ");
  scanf("%d", &n);
  printf("Entrez la valeur de x : ");
  scanf("%f", &x);
  for (i = 0; i < n; i++)
  { printf("Entrez le coefficient a(%d) : ", i);
    scanf("%d", &p[i].coef);
    printf("Entrez le degre(%d) : ", i);
    scanf("%d", &p[i].degre);
  }
  // calcul de la valeur du polynôme
  for (i = 0; i < n; i++)
    valeur = valeur + p[i].coef*pow(x, p[i].degre);
  printf("Valeur du polynome = %3.2f\\n", valeur);
  return 0;
}
\`\`\`

\`\`\`console
Nombre de termes du polynome : 3
Entrez la valeur de x : 2
Entrez le coefficient a(0) : 1
Entrez le degre(0) : 0
Entrez le coefficient a(1) : 2
Entrez le degre(1) : 1
Entrez le coefficient a(2) : 3
Entrez le degre(2) : 2
Valeur du polynome = 17.00
\`\`\`

Pour x = 2 : 1 × 2⁰ + 2 × 2¹ + 3 × 2² = 1 + 4 + 12 = 17.

## Exercice 20 : des points sur les axes

On lit 10 points ; chacun a un **nom** d'un caractère (généré automatiquement à partir de 'A'), une abscisse x et une ordonnée y. Le programme affiche les points situés sur l'**axe des x** (y = 0) et sur l'**axe des y** (x = 0), et les compte.

\`\`\`c
#include <stdio.h>
struct point {
  char nom;
  float x;
  float y;
};
int main() {
  struct point points[10];
  int i, nbx = 0;  // nombre de points sur l'axe des x (y = 0)
  int nby = 0;     // nombre de points sur l'axe des y (x = 0)
  printf("Entrez les coordonnees des 10 points :\\n");
  for (i = 0; i < 10; i++) {
    points[i].nom = 'A' + i;  // génération automatique du nom
    printf("Point %c - x et y : ", points[i].nom);
    scanf("%f %f", &points[i].x, &points[i].y);
  }
  printf("\\n--- Points sur l'axe des X (y = 0) ---\\n");
  for (i = 0; i < 10; i++)
    if (points[i].y == 0) {
      printf("Point %c : (%.2f, %.2f)\\n", points[i].nom, points[i].x, points[i].y);
      nbx++;
    }
  printf("Nombre de points sur l'axe des X : %d\\n", nbx);
  printf("\\n--- Points sur l'axe des Y (x = 0) ---\\n");
  for (i = 0; i < 10; i++)
    if (points[i].x == 0) {
      printf("Point %c : (%.2f, %.2f)\\n", points[i].nom, points[i].x, points[i].y);
      nby++;
    }
  printf("Nombre de points sur l'axe des Y : %d\\n", nby);
  return 0;
}
\`\`\`

Avec A(10, 12), B(2, 0), C(0, 4), D(0, 0), E(20, 4), F(0, 6), G(8, 0), H(22, 0), I(12, 12) et J(20, 0) : **5 points** sur l'axe des X (B, D, G, H, J) et **3 points** sur l'axe des Y (C, D, F). Le point D, l'origine, est sur les deux axes.`,
          recap: `- Une **structure** regroupe des **champs de types différents** : \`struct Point { float x, y; };\`.
- \`typedef struct { … } Personne;\` permet d'écrire \`Personne p;\`.
- Initialisation : \`struct Point p = {12.5, 2.3};\` ; pas de valeur dans la déclaration du type.
- Accès : \`p.x\` ; par un pointeur : \`ptr->x\`.
- Affectation \`p1 = p2\` permise ; comparaison \`==\` interdite.`,
          definitions: [
            { term: "Structure", definition: "Un type qui regroupe des champs de types éventuellement différents : struct en C, record en Pascal." },
            { term: "Champ (membre)", definition: "Une donnée nommée d'une structure, à laquelle on accède par variable.champ." },
            { term: "Opérateur ->", definition: "L'accès à un champ à travers un pointeur sur une structure : p->nom équivaut à (*p).nom." },
            { term: "Enregistrement", definition: "Le nom algorithmique d'une structure : un ensemble de champs décrivant une même entité." },
          ],
          examples: `**Une carte d'étudiant.** Elle regroupe des informations de natures différentes : un nom (texte), un numéro (entier), une date de naissance (elle-même composée d'un jour, d'un mois et d'une année). C'est exactement une \`struct Etudiant\` contenant une \`struct Date\`.`,
          pitfalls: `- **Oublier le point-virgule** après l'accolade fermante d'une déclaration de structure.
- **Affecter une chaîne avec =** : \`E[10].nom = "Gates";\` est refusé ; il faut \`strcpy\`.
- **Comparer deux structures avec ==** : comparez champ par champ.`,
          check: [
            one("c-enreg-1", "Quelle différence principale entre un tableau et une structure ?", "Les champs d'une structure peuvent être de types différents", ["Une structure ne contient que des entiers", "Un tableau ne peut pas contenir de chaînes", "Il n'y a aucune différence"], "Un tableau ne contient que des données de même type."),
            one("c-enreg-2", "Comment accède-t-on au champ age à travers un pointeur p sur une structure ?", "p->age", ["p.age", "&p.age", "p[age]"], "La flèche -> sert aux pointeurs."),
            tf("c-enreg-3", "On peut comparer deux structures avec l'opérateur ==.", false, "Aucune comparaison directe n'est possible."),
          ],
          exercises: [
            ex(
              "ex-enreg-1",
              "manipulation",
              "moyen",
              "La distance entre deux points",
              "Déclarer une structure, lire ses champs et calculer avec.",
              `Avec \`struct Point { float x, y; };\`, écrivez un programme qui lit deux points A et B et affiche la distance AB = √((xB − xA)² + (yB − yA)²).`,
              `\`\`\`c
#include <stdio.h>
#include <math.h>
struct Point { float x, y; };
int main() {
  struct Point A, B;
  printf("Coordonnees de A : ");
  scanf("%f%f", &A.x, &A.y);
  printf("Coordonnees de B : ");
  scanf("%f%f", &B.x, &B.y);
  printf("AB = %.2f\\n", sqrt(pow(B.x - A.x, 2) + pow(B.y - A.y, 2)));
  return 0;
}
\`\`\`

Pour A(0, 0) et B(3, 4), le programme affiche AB = 5.00.`,
            ),
            ex(
              "ex-enreg-2",
              "manipulation",
              "difficile",
              "Le meilleur étudiant",
              "Parcourir un tableau de structures.",
              `Avec \`typedef struct { char nom[30]; float moyenne; } Etudiant;\`, écrivez un programme qui lit n étudiants et affiche le nom de celui qui a la meilleure moyenne.`,
              `\`\`\`c
#include <stdio.h>
typedef struct { char nom[30]; float moyenne; } Etudiant;
int main() {
  Etudiant E[100];
  int n, i, meilleur = 0;
  printf("Nombre d'etudiants : ");
  scanf("%d", &n);
  for (i = 0; i < n; i++) {
    printf("Nom et moyenne : ");
    scanf("%29s%f", E[i].nom, &E[i].moyenne);  // pas de & pour la chaîne
  }
  for (i = 1; i < n; i++)
    if (E[i].moyenne > E[meilleur].moyenne)
      meilleur = i;
  printf("Meilleur : %s (%.2f)\\n", E[meilleur].nom, E[meilleur].moyenne);
  return 0;
}
\`\`\`

On garde l'**indice** du meilleur, comme pour la position du maximum d'un tableau.`,
            ),
          ],
        },
        {
          slug: UNION,
          title: "Les unions",
          summary: "Un type qui ne contient qu'un seul de ses membres à la fois : taille, accès et différence avec une structure.",
          objectives: [
            "Déclarer une union",
            "Prévoir la taille d'une union et d'une structure",
            "Comprendre qu'un seul membre d'une union est valide à la fois",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 123-125",
          body: `Le C permet de définir un type analogue à la structure, mais qui ne peut contenir **qu'un seul de ses membres à la fois** : l'**union**. Comme pour une structure, la déclaration du type n'alloue aucune mémoire.

## Déclarer une union

On remplace simplement le mot-clé \`struct\` par **union**. La **taille d'une union** correspond à celle de son **plus grand membre** (arrondie selon l'alignement en mémoire), puisqu'elle ne mémorise qu'un membre à la fois.

\`\`\`c
#include <stdio.h>
union machin_union {
  char code[10];
  int jour;
  float note;
  double moyenne;
};
struct machin_struct {
  char code[10];
  int jour;
  float note;
  double moyenne;
};
int main()
{
  printf("\\nNombre d'octets necessaires pour l'union machin_union = %d\\n", (int) sizeof(union machin_union));
  printf("\\nNombre d'octets necessaires pour la structure machin_struct = %d\\n", (int) sizeof(struct machin_struct));
  return 0;
}
\`\`\`

\`\`\`console
Nombre d'octets necessaires pour l'union machin_union = 16
Nombre d'octets necessaires pour la structure machin_struct = 32
\`\`\`

![Structure et union en mémoire](illus:struct-union)

La structure réserve une place pour **chaque** champ (10 + 4 + 4 + 8 = 26 octets, arrondis à 32 par l'alignement). L'union réserve la place du plus grand, \`code\` (10 octets), arrondie à 16 pour aligner le \`double\` de 8 octets.

## Accéder aux membres

On utilise le **point** \`.\`, et la **flèche** \`->\` pour un pointeur, comme pour une structure.

\`\`\`c
#include <stdio.h>
union machin {
  char code[10];
  int jour;
  float note;
  double moyenne;
};
int main()
{ union machin m;
  m.jour = 12;
  printf("\\nJour avant d'initialiser note = %d\\n", m.jour);
  m.note = 13.5;
  printf("\\nNote avant d'initialiser moyenne = %f\\n", m.note);
  m.moyenne = 10;
  printf("\\nMoyenne = %lf\\n", m.moyenne);
  printf("\\nJour apres initialisation de moyenne = %d\\n", m.jour);
  return 0;
}
\`\`\`

\`\`\`console
Jour avant d'initialiser note = 12
Note avant d'initialiser moyenne = 13.500000
Moyenne = 10.000000
Jour apres initialisation de moyenne = 0
\`\`\`

Après \`m.moyenne = 10;\`, le champ \`jour\` n'a plus de sens : les mêmes octets contiennent désormais un \`double\`. La valeur affichée (ici 0) n'est qu'une **relecture des octets** de 10.0 comme un entier.

:::info
On ne peut accéder qu'à **un seul membre** d'une union à un instant donné : le dernier qui a été écrit. Dans une structure, **tous les membres** sont accessibles en même temps, car la mémoire est allouée à chacun.
:::`,
          recap: `- Une **union** ne contient qu'**un seul membre à la fois** ; on la déclare comme une structure, avec \`union\`.
- Sa taille est celle de son **plus grand membre** (16 octets dans l'exemple, contre 32 pour la structure).
- Accès par \`.\` et \`->\`.
- Seul le **dernier membre écrit** a une valeur sensée.`,
          definitions: [
            { term: "Union", definition: "Un type dont tous les membres partagent la même zone mémoire : un seul est valide à la fois." },
            { term: "Alignement", definition: "La règle qui place les données à des adresses multiples de leur taille, ce qui peut ajouter des octets de remplissage." },
            { term: "sizeof", definition: "L'opérateur qui donne la taille en octets d'un type, d'une structure ou d'une union." },
          ],
          examples: `**Une salle polyvalente.** Le même espace sert de salle de sport, de salle de conférence ou de salle de fêtes, mais jamais tout à la fois : c'est une union. Un immeuble avec une pièce pour chaque usage, c'est une structure : plus grand, mais tout est disponible en même temps.`,
          pitfalls: `- **Lire un membre qui n'a pas été écrit en dernier** : la valeur n'a pas de sens.
- **Croire qu'une union additionne les tailles** : c'est la structure qui le fait.
- **Confondre struct et union** dans une déclaration : le comportement change complètement.`,
          check: [
            one("c-union-1", "Quelle est la taille d'une union ?", "Celle de son plus grand membre, arrondie selon l'alignement", ["La somme des tailles de ses membres", "Celle de son premier membre", "Toujours 4 octets"], "Elle ne mémorise qu'un membre à la fois."),
            one("c-union-2", "Après m.jour = 12; puis m.note = 13.5;, quel membre a une valeur sensée ?", "m.note", ["m.jour", "Les deux", "Aucun"], "Le dernier membre écrit."),
            tf("c-union-3", "Dans une structure, tous les membres sont accessibles en même temps.", true, "Chaque champ a sa propre zone mémoire."),
          ],
          exercises: [
            ex(
              "ex-union-1",
              "comprehension",
              "moyen",
              "Structure ou union ?",
              "Choisir entre structure et union selon le besoin.",
              `Pour chaque besoin, choisissez une structure ou une union, et justifiez :

1. Une fiche de livre (cote, titre, auteur, résumé).
2. Une valeur qui peut être, selon le cas, un entier **ou** un réel, mais jamais les deux.
3. Un point du plan (x et y).`,
              `1. **Structure** : il faut toutes les informations du livre en même temps.
2. **Union** : une seule des deux représentations est utile à la fois ; l'union économise la mémoire.
3. **Structure** : un point a besoin de son abscisse **et** de son ordonnée.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("types-personnalises", "Les types personnalisés", [
    at(ENUM, "facile")(one("m9-q1", "Quel mot-clé déclare un type énuméré en C ?", "enum", ["struct", "union", "typedef"], "enum nom {constantes};")),
    at(ENUM, "moyen")(one("m9-q2", "Dans enum couleur {blanc=4, gris=6, bleu_ciel=8};, que vaut bleu_ciel ?", "8", ["2", "3", "6"], "La valeur est imposée.")),
    at(STRUCT, "facile")(one("m9-q3", "Quel opérateur donne accès au champ d'une variable structure ?", "Le point .", ["La flèche ->", "Le crochet []", "Le dièse #"], "La flèche sert pour un pointeur.")),
    at(STRUCT, "moyen")(one("m9-q4", "Comment initialise-t-on le point p d'abscisse 12.5 et d'ordonnée 2.3 ?", "struct Point p = {12.5, 2.3};", ["struct Point p = (12.5, 2.3);", "struct Point p; p = 12.5, 2.3;", "struct Point {x = 12.5, y = 2.3} p;"], "Comme un tableau, dans l'ordre des champs.")),
    at(STRUCT, "moyen")(one("m9-q5", "Que vaut le polynôme 1 + 2x + 3x² pour x = 2 ?", "17", ["11", "15", "25"], "1 + 4 + 12 = 17.")),
    at(UNION, "moyen")(one("m9-q6", "Dans l'exemple du support, quelle est la taille de union machin_union ?", "16 octets", ["32 octets", "26 octets", "8 octets"], "La structure aux mêmes champs occupe 32 octets.")),
    at(UNION, "facile")(tf("m9-q7", "Une union peut contenir plusieurs membres valides en même temps.", false, "Un seul membre à la fois : le dernier écrit.")),
  ]),
  exam: moduleExam("types-personnalises", "Les types personnalisés", 9, [
    at(ENUM, "facile")(one("m9-e1", "À partir de quelle valeur sont numérotées par défaut les constantes d'une énumération ?", "0", ["1", "-1", "Une valeur au hasard"], "Puis précédente + 1.")),
    at(ENUM, "difficile")(one("m9-e2", "Dans enum c {blanc, gris = 50, bleu_ciel, rose = 70, vert_eau};, que vaut vert_eau ?", "71", ["4", "70", "5"], "rose vaut 70, donc vert_eau vaut 71.")),
    at(ENUM, "moyen")(one("m9-e3", "Pourquoi enum note {do, re, mi}; est-il refusé ?", "do est un mot-clé du C", ["Il faut des majuscules", "Une énumération ne peut pas avoir trois valeurs", "Il manque typedef"], "do sert à la boucle do … while.")),
    at(STRUCT, "moyen")(one("m9-e4", "Quelle déclaration permet d'écrire Personne p1; sans le mot struct ?", "typedef struct { … } Personne;", ["struct Personne { … };", "enum Personne { … };", "union Personne { … };"], "typedef donne un nom au type.")),
    at(STRUCT, "moyen")(one("m9-e5", "Pourquoi struct Point { float x = 0.5, y = 12; }; provoque-t-il une erreur ?", "On ne peut pas initialiser les membres dans la déclaration du type", ["Il faut des entiers", "Il manque un nom de variable", "x et y sont des mots-clés"], "Déclarer un type ne réserve aucune mémoire.")),
    at(STRUCT, "difficile")(one("m9-e6", "Comment affecter le nom \"Gates\" au champ nom de E[10] ?", "strcpy(E[10].nom, \"Gates\");", ["E[10].nom = \"Gates\";", "E[10]->nom = \"Gates\";", "E[10].nom == \"Gates\";"], "Une chaîne ne s'affecte pas avec =.")),
    at(STRUCT, "moyen")(one("m9-e7", "Combien de points de l'exercice 20 sont sur l'axe des X ?", "5", ["3", "4", "10"], "B, D, G, H et J ont une ordonnée nulle.")),
    at(STRUCT, "moyen")(many("m9-e8", "Quelles opérations sont permises entre deux structures p1 et p2 de même type ?", ["p1 = p2;", "Comparer p1.age et p2.age"], ["p1 == p2", "p1 + p2"], "L'affectation est permise ; la comparaison se fait champ par champ.")),
    at(UNION, "moyen")(one("m9-e9", "Que se passe-t-il quand on écrit dans un membre d'une union ?", "Les autres membres perdent leur sens", ["Tous les membres prennent la même valeur", "Une erreur de compilation", "La taille de l'union augmente"], "Ils partagent la même zone mémoire.")),
    at(UNION, "difficile")(one("m9-e10", "Pourquoi union machin_union occupe-t-elle 16 octets et non 10 ?", "À cause de l'alignement du double de 8 octets", ["Parce qu'elle additionne int et float", "Parce que char code[10] occupe 16 octets", "C'est une erreur du compilateur"], "La taille est arrondie à un multiple de 8.")),
  ]),
};
