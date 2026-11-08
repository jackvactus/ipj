import { ex, one, tf } from "../helpers";
import type { SeedModule } from "../types";

export const m16: SeedModule = {
  slug: "exercices-revision",
  title: "Exercices de révision",
  description:
    "Des problèmes de synthèse corrigés pour s'entraîner avant l'examen final : algorithmique et traces, programmation en C avec tableaux, chaînes et structures, et requêtes SQL sur la base festival.",
  objectives: [
    "Réinvestir les notions des quinze modules dans des problèmes complets",
    "Écrire un algorithme, puis le traduire en C",
    "Écrire des requêtes SQL qui combinent jointures, regroupements et sous-requêtes",
  ],
  illustration: "qualites-algorithme",
  coverImage: "coin-etude",
  chapters: [
    {
      slug: "entrainement",
      title: "S'entraîner",
      description: "Des exercices corrigés, du plus simple au plus difficile.",
      lessons: [
        {
          slug: "revision-algorithmique",
          title: "Révision : algorithmique",
          summary: "Six problèmes en pseudo-code : traces, conditions, boucles et calculs.",
          objectives: [
            "Écrire un algorithme complet à partir d'un énoncé",
            "Choisir la bonne structure de contrôle",
            "Vérifier un algorithme par une trace",
          ],
          durationMinutes: 45,
          sourcePages: "ASD1 25-88",
          body: `Ce module ne contient que des **exercices corrigés**. Pour chacun, procédez avec méthode :

1. **Les trois questions** : quelles sont les **données** ? quel est le **résultat** ? quelle est la **méthode** ?
2. **Écrivez** l'algorithme en pseudo-code, sans regarder la correction.
3. **Vérifiez-le par une trace**, sur un exemple simple, puis sur un cas limite (0, une valeur négative, un tableau vide…).
4. **Comparez** avec la correction : il existe souvent plusieurs solutions justes.

:::astuce
Pour choisir une boucle :

- vous connaissez le **nombre de tours** à l'avance : **Pour** ;
- le nombre de tours dépend d'une **condition**, et 0 tour est possible : **Tant que** ;
- il faut faire **au moins un tour** (une saisie à contrôler) : **Faire … Tant que**.
:::

Revoyez au besoin les traces interactives des modules 5 et 7 :

![Trace : le PGCD par divisions successives](widget:trace-pgcd)`,
          recap: `- Avant d'écrire : **données**, **résultat**, **méthode**.
- Choisir la structure : **Si** pour un choix, **Pour** quand le nombre de tours est connu, **Tant que** sinon.
- Toujours vérifier par une **trace**, y compris sur les **cas limites**.`,
          definitions: [
            { term: "Cas limite", definition: "Une valeur extrême ou particulière (0, négatif, vide) qui met un algorithme à l'épreuve." },
            { term: "Jeu d'essai", definition: "Un ensemble de données choisies pour tester toutes les branches d'un algorithme." },
          ],
          examples: `**Tester un algorithme de remise.** Testez une quantité de 50 (pas de remise), de 150 (remise) et surtout de 100 exactement : c'est là que se cachent les erreurs entre « > » et « >= ».`,
          pitfalls: `- **Tester seulement l'exemple de l'énoncé** : un algorithme doit être correct pour toute instance.
- **Oublier l'initialisation** d'un compteur, d'une somme ou d'un produit.
- **Écrire directement en C** sans algorithme : les erreurs de logique se mêlent aux erreurs de syntaxe.`,
          check: [
            one("c-rev1-1", "Quelle boucle choisir pour saisir une valeur jusqu'à ce qu'elle soit valide ?", "Faire … Tant que", ["Pour", "Tant que, initialisée à une valeur invalide obligatoirement", "Aucune boucle"], "Il faut saisir au moins une fois avant de vérifier."),
            tf("c-rev1-2", "Une trace sur un seul exemple suffit à prouver qu'un algorithme est correct.", false, "Elle peut révéler une erreur, mais pas prouver la correction pour toute instance."),
          ],
          exercises: [
            ex(
              "ex-rev1-1",
              "manipulation",
              "facile",
              "Le prix d'un trajet en taxi",
              "Écrire un algorithme séquentiel avec une constante.",
              `Un taxi facture une prise en charge de 500 F, puis 250 F par kilomètre. Écrivez l'algorithme qui lit la distance et affiche le prix.`,
              `\`\`\`algo
Algorithme Taxi;
Const PRISE = 500; PRIX_KM = 250;
Var distance, prix : réel;
Début
  Ecrire('Distance en km : ');
  Lire(distance);
  prix <- PRISE + PRIX_KM * distance;
  Ecrire('Prix = ', prix, ' F');
Fin.
\`\`\`

Pour 12 km : 500 + 250 × 12 = 3 500 F.`,
            ),
            ex(
              "ex-rev1-2",
              "manipulation",
              "moyen",
              "L'année bissextile",
              "Écrire une condition composée exacte.",
              `Une année est bissextile si elle est divisible par 4 mais pas par 100, ou si elle est divisible par 400. Écrivez l'algorithme qui lit une année et affiche si elle est bissextile.`,
              `\`\`\`algo
Algorithme Bissextile;
Var annee : entier;
Début
  Lire(annee);
  Si ((annee mod 4 = 0 ET annee mod 100 <> 0) OU annee mod 400 = 0) alors
    Ecrire(annee, ' est bissextile')
  Sinon
    Ecrire(annee, ' n''est pas bissextile');
Fin.
\`\`\`

Jeu d'essai : 2024 (oui), 2023 (non), 1900 (non : divisible par 100), 2000 (oui : divisible par 400).`,
            ),
            ex(
              "ex-rev1-3",
              "manipulation",
              "moyen",
              "La somme des chiffres et le nombre miroir",
              "Utiliser mod et div dans une boucle Tant que.",
              `Écrivez l'algorithme qui lit un entier positif n et affiche le nombre obtenu en inversant ses chiffres (1234 donne 4321).`,
              `\`\`\`algo
Algorithme Miroir;
Var n, inverse : entier;
Début
  Lire(n);
  inverse <- 0;
  Tant que n <> 0 faire
  Début
    inverse <- inverse * 10 + n mod 10;
    n <- n div 10;
  Fin;
  Ecrire('Nombre inversé : ', inverse);
Fin.
\`\`\`

Trace pour 1234 : inverse = 4, puis 43, 432, 4321 ; n = 123, 12, 1, 0.`,
            ),
            ex(
              "ex-rev1-4",
              "manipulation",
              "moyen",
              "Le nombre parfait",
              "Combiner une boucle Pour et un accumulateur.",
              `Un nombre est **parfait** s'il est égal à la somme de ses diviseurs autres que lui-même (6 = 1 + 2 + 3). Écrivez l'algorithme qui lit n et affiche s'il est parfait.`,
              `\`\`\`algo
Algorithme Parfait;
Var n, i, s : entier;
Début
  Lire(n);
  s <- 0;
  Pour i <- 1 à n - 1 faire
    Si (n mod i = 0) alors s <- s + i;
  Si (s = n) alors Ecrire(n, ' est parfait')
  Sinon Ecrire(n, ' n''est pas parfait');
Fin.
\`\`\`

6 et 28 sont parfaits (28 = 1 + 2 + 4 + 7 + 14) ; 12 ne l'est pas (1 + 2 + 3 + 4 + 6 = 16).`,
            ),
            ex(
              "ex-rev1-5",
              "manipulation",
              "difficile",
              "La suite de Fibonacci",
              "Faire évoluer deux variables dans une boucle.",
              `La suite de Fibonacci commence par 1, 1, puis chaque terme est la somme des deux précédents : 1, 1, 2, 3, 5, 8, 13… Écrivez l'algorithme qui affiche les n premiers termes (n ≥ 2).`,
              `\`\`\`algo
Algorithme Fibonacci;
Var n, i, a, b, c : entier;
Début
  Lire(n);
  a <- 1; b <- 1;
  Ecrire(a, ' ', b);
  Pour i <- 3 à n faire
  Début
    c <- a + b;
    Ecrire(' ', c);
    a <- b;
    b <- c;
  Fin;
Fin.
\`\`\`

On garde toujours les **deux derniers termes** (a et b) ; c'est le même principe de décalage qu'une permutation.`,
            ),
            ex(
              "ex-rev1-6",
              "comprehension",
              "difficile",
              "Que fait cet algorithme ?",
              "Comprendre un algorithme par sa trace.",
              `Faites la trace pour n = 13, puis dites ce que calcule l'algorithme.

\`\`\`algo
Lire(n);
r <- '';
Tant que n > 0 faire
Début
  r <- (n mod 2) & r;   (* & : on écrit le chiffre devant r *)
  n <- n div 2;
Fin;
Ecrire(r);
\`\`\``,
              `| n | n mod 2 | r |
| --- | --- | --- |
| 13 | 1 | 1 |
| 6 | 0 | 01 |
| 3 | 1 | 101 |
| 1 | 1 | 1101 |
| 0 | | fin |

L'algorithme affiche **1101** : c'est l'écriture de n en **binaire** (13 = 8 + 4 + 1). Divisions successives par 2, les restes lus de bas en haut.`,
            ),
          ],
        },
        {
          slug: "revision-langage-c",
          title: "Révision : programmation en C",
          summary: "Six programmes C : tableaux, tri, matrices, chaînes et structures.",
          objectives: [
            "Écrire un programme C complet et correct",
            "Manipuler tableaux, chaînes et structures",
            "Respecter les pièges classiques du C",
          ],
          durationMinutes: 50,
          sourcePages: "ASD1 89-125",
          body: `Ces exercices mobilisent les tableaux, les chaînes et les structures. Écrivez chaque programme, **compilez-le** avec \`gcc -Wall\`, et testez-le sur plusieurs jeux de données.

\`\`\`console
> gcc -Wall exercice.c -o exercice
> ./exercice
\`\`\`

:::attention
Les pièges les plus fréquents :

- \`=\` au lieu de \`==\` dans une condition ;
- les indices d'un tableau de taille n vont de **0 à n − 1** ;
- une chaîne doit se terminer par **\`'\\0'\`** ;
- pas de \`&\` devant une chaîne dans \`scanf\`, mais un \`&\` devant toute autre variable ;
- les chaînes se copient avec \`strcpy\` et se comparent avec \`strcmp\`.
:::

![Trace : la recherche d'une valeur dans un tableau](widget:trace-recherche)`,
          recap: `- Compiler avec \`-Wall\` pour voir les avertissements.
- Indices de **0 à n − 1** ; chaînes terminées par **\`'\\0'\`**.
- \`strcpy\` et \`strcmp\` pour les chaînes ; \`.\` et \`->\` pour les structures.`,
          definitions: [
            { term: "Tri", definition: "Le rangement des éléments d'un tableau dans l'ordre croissant ou décroissant." },
            { term: "Tri par sélection", definition: "Un tri qui place, à chaque étape, le plus petit élément restant à sa position définitive." },
          ],
          examples: `**Classer les copies par note.** On cherche la meilleure copie, on la met en haut de la pile, puis on recommence avec les copies restantes : c'est le principe du tri par sélection, que vous programmerez dans l'exercice 2.`,
          pitfalls: `- **Déborder d'un tableau** dans une boucle \`for (i = 0; i <= n; i++)\` : la condition doit être \`i < n\`.
- **Oublier d'initialiser** un tableau de sommes ou un compteur.
- **Lire une chaîne avec espaces** par \`scanf("%s")\` : seul le premier mot est lu.`,
          check: [
            one("c-rev2-1", "Quelle boucle parcourt exactement un tableau de n éléments ?", "for (i = 0; i < n; i++)", ["for (i = 1; i <= n; i++)", "for (i = 0; i <= n; i++)", "for (i = n; i > 0; i++)"], "Les indices vont de 0 à n − 1."),
            tf("c-rev2-2", "strcmp(s, t) == 0 signifie que les chaînes s et t sont égales.", true, "C'est la bonne façon de comparer deux chaînes."),
          ],
          exercises: [
            ex(
              "ex-rev2-1",
              "manipulation",
              "facile",
              "Les notes au-dessus de la moyenne",
              "Parcourir un tableau deux fois : calculer, puis comparer.",
              `Écrivez un programme qui lit n notes, calcule leur moyenne, puis affiche les notes strictement supérieures à la moyenne.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  float T[100], somme = 0, moyenne;
  int n, i;
  printf("Nombre de notes : ");
  scanf("%d", &n);
  for (i = 0; i < n; i++) {
    scanf("%f", &T[i]);
    somme = somme + T[i];
  }
  moyenne = somme / n;
  printf("Moyenne = %.2f\\nNotes au-dessus : ", moyenne);
  for (i = 0; i < n; i++)
    if (T[i] > moyenne)
      printf("%.2f ", T[i]);
  printf("\\n");
  return 0;
}
\`\`\`

Deux parcours sont nécessaires : on ne connaît la moyenne qu'après avoir lu toutes les notes.`,
            ),
            ex(
              "ex-rev2-2",
              "manipulation",
              "difficile",
              "Le tri par sélection",
              "Trier un tableau avec deux boucles imbriquées et une permutation.",
              `Écrivez un programme qui lit n entiers et les trie par ordre croissant avec le **tri par sélection** : pour chaque position i, on cherche le minimum entre i et n − 1, puis on l'échange avec T[i].`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int T[100], n, i, j, imin, temp;
  printf("Taille : ");
  scanf("%d", &n);
  for (i = 0; i < n; i++)
    scanf("%d", &T[i]);
  for (i = 0; i < n - 1; i++) {
    imin = i;
    for (j = i + 1; j < n; j++)
      if (T[j] < T[imin])
        imin = j;
    temp = T[i];        // permutation avec une variable auxiliaire
    T[i] = T[imin];
    T[imin] = temp;
  }
  for (i = 0; i < n; i++)
    printf("%d ", T[i]);
  printf("\\n");
  return 0;
}
\`\`\`

Ce tri combine trois notions du cours : la recherche du minimum (module 8), les boucles imbriquées (module 7) et la permutation (module 5).`,
            ),
            ex(
              "ex-rev2-3",
              "manipulation",
              "moyen",
              "La trace d'une matrice",
              "Parcourir la diagonale d'une matrice carrée.",
              `Écrivez un programme qui lit une matrice carrée d'ordre n et affiche sa **trace** : la somme des éléments de la diagonale principale.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  int A[20][20], n, i, j, trace = 0;
  printf("Ordre de la matrice : ");
  scanf("%d", &n);
  for (i = 0; i < n; i++)
    for (j = 0; j < n; j++)
      scanf("%d", &A[i][j]);
  for (i = 0; i < n; i++)
    trace = trace + A[i][i];   // une seule boucle suffit
  printf("Trace = %d\\n", trace);
  return 0;
}
\`\`\`

Pour (1 2 3 / 4 5 6 / 7 8 9), la trace vaut 1 + 5 + 9 = 15.`,
            ),
            ex(
              "ex-rev2-4",
              "manipulation",
              "moyen",
              "Compter les occurrences d'un caractère",
              "Parcourir une chaîne jusqu'au caractère de fin.",
              `Écrivez un programme qui lit un mot et un caractère, puis affiche combien de fois le caractère apparaît dans le mot.`,
              `\`\`\`c
#include <stdio.h>
int main() {
  char mot[100], c;
  int i = 0, nb = 0;
  printf("Mot : ");
  scanf("%99s", mot);
  printf("Caractere : ");
  scanf(" %c", &c);   // l'espace avant %c ignore le retour à la ligne précédent
  while (mot[i] != '\\0') {
    if (mot[i] == c)
      nb++;
    i++;
  }
  printf("'%c' apparait %d fois dans %s\\n", c, nb, mot);
  return 0;
}
\`\`\``,
            ),
            ex(
              "ex-rev2-5",
              "manipulation",
              "difficile",
              "Un répertoire de contacts",
              "Utiliser un tableau de structures et strcmp.",
              `Avec \`typedef struct { char nom[30]; char tel[15]; } Contact;\`, écrivez un programme qui lit n contacts, puis un nom, et affiche le numéro de téléphone correspondant, ou « Contact introuvable ».`,
              `\`\`\`c
#include <stdio.h>
#include <string.h>
typedef struct { char nom[30]; char tel[15]; } Contact;
int main() {
  Contact R[50];
  char cherche[30];
  int n, i = 0;
  printf("Nombre de contacts : ");
  scanf("%d", &n);
  for (i = 0; i < n; i++) {
    printf("Nom et telephone : ");
    scanf("%29s%14s", R[i].nom, R[i].tel);
  }
  printf("Nom cherche : ");
  scanf("%29s", cherche);
  i = 0;
  while (i < n && strcmp(R[i].nom, cherche) != 0)
    i++;
  if (i < n)
    printf("Telephone : %s\\n", R[i].tel);
  else
    printf("Contact introuvable\\n");
  return 0;
}
\`\`\`

C'est la **recherche séquentielle** du module 8, appliquée à des structures, avec \`strcmp\` à la place de \`!=\`.`,
            ),
            ex(
              "ex-rev2-6",
              "identification",
              "difficile",
              "Corriger un programme",
              "Repérer les erreurs de syntaxe et de logique d'un programme C.",
              `Ce programme doit afficher la somme des éléments d'un tableau de 5 entiers. Trouvez les cinq erreurs.

\`\`\`c
#include <stdio.h>
int main() {
  int T[5], i, s;
  for (i = 1; i <= 5; i++)
    scanf("%d", T[i]);
  for (i = 0; i < 5; i++);
    s = s + T[i];
  printf("Somme = %f\\n", s);
  return 0;
}
\`\`\``,
              `1. \`s\` n'est pas **initialisé** : il faut \`int … s = 0;\`.
2. La première boucle va de 1 à 5 : il faut \`i = 0; i < 5\` (T[5] n'existe pas).
3. \`scanf("%d", T[i])\` : il manque le **&** : \`&T[i]\`.
4. Le **point-virgule** après le second \`for\` rend la boucle vide : la somme n'est faite qu'une fois, avec T[5].
5. Le format **%f** est faux pour un entier : il faut \`%d\`.`,
            ),
          ],
        },
        {
          slug: "revision-sql",
          title: "Révision : requêtes SQL",
          summary: "Six requêtes sur la base festival, de la plus simple à la plus complète.",
          objectives: [
            "Écrire des requêtes SELECT complètes",
            "Combiner jointures, regroupements et sous-requêtes",
            "Vérifier ses requêtes sur la base",
          ],
          durationMinutes: 45,
          sourcePages: "SQL 20-63",
          body: `Toutes ces requêtes portent sur la base **festival.db**. Pour chaque question :

1. repérez les **tables** nécessaires dans le schéma ;
2. écrivez les **jointures** sur les clés ;
3. ajoutez **WHERE**, puis **GROUP BY** et **HAVING** si un calcul par groupe est demandé ;
4. terminez par **SELECT**, **ORDER BY** et **LIMIT** ;
5. **exécutez** la requête dans le bac à sable pour vérifier.

![Le schéma relationnel de festival.db](illus:schema-festival)

![Le bac à sable SQL](widget:sql)`,
          recap: `- Repérer les tables, joindre sur les **clés**, filtrer avec **WHERE**.
- Un calcul par catégorie : **GROUP BY** ; une condition sur un agrégat : **HAVING**.
- Ordre d'exécution : FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY.`,
          definitions: [
            { term: "Requête complète", definition: "Une requête qui combine jointures, filtres, regroupements et tri." },
          ],
          examples: `**Le bilan du festival.** « Quelle ville a rapporté le plus en billets ? » : il faut Billet et Concert (jointure), un total par ville (GROUP BY et SUM), un tri décroissant (ORDER BY … DESC) et une seule ligne (LIMIT 1).`,
          pitfalls: `- **Oublier une condition de jointure** : le résultat devient un produit cartésien.
- **Filtrer un agrégat avec WHERE** : il faut HAVING.
- **Regrouper par nom** quand deux entités peuvent porter le même nom : regroupez plutôt par identifiant.`,
          check: [
            one("c-rev3-1", "Pour connaître la recette par ville, quelles tables faut-il joindre ?", "Billet et Concert", ["Billet et Spectateur", "Participation et Artiste", "Concert et Artiste"], "Le prix est dans Billet, la ville dans Concert."),
            tf("c-rev3-2", "Pour garder les villes dont la recette dépasse 200 €, on écrit HAVING SUM(prix) > 200.", true, "C'est une condition sur un agrégat."),
          ],
          exercises: [
            ex(
              "ex-rev3-1",
              "manipulation",
              "facile",
              "Les artistes de rock et d'electro",
              "Écrire une sélection avec IN et un tri.",
              `Affichez le nom et le pays des artistes de style rock ou electro, triés par nom.`,
              `\`\`\`sql
SELECT nom, pays
FROM Artiste
WHERE style IN ('rock', 'electro')
ORDER BY nom;
\`\`\`

Résultat : Coldplay, Daft Punk, David Guetta et Muse.`,
            ),
            ex(
              "ex-rev3-2",
              "manipulation",
              "moyen",
              "Le programme d'un spectateur",
              "Joindre trois tables et filtrer sur un nom.",
              `Affichez la date, la ville et le lieu des concerts auxquels assiste Diego, avec le prix de chaque billet.`,
              `\`\`\`sql
SELECT c.date, c.ville, c.lieu, b.prix
FROM Spectateur s
JOIN Billet b ON s.id_spectateur = b.id_spectateur
JOIN Concert c ON c.id_concert = b.id_concert
WHERE s.nom = 'Diego'
ORDER BY c.date;
\`\`\`

Diego a deux billets : Marseille le 16 juillet (50 €) et Marseille le 3 août (62 €).`,
            ),
            ex(
              "ex-rev3-3",
              "manipulation",
              "moyen",
              "La ville la plus rentable",
              "Combiner GROUP BY, ORDER BY et LIMIT.",
              `Quelle ville a rapporté la plus grosse recette en billets ? Affichez la ville et la recette.`,
              `\`\`\`sql
SELECT c.ville, SUM(b.prix) AS recette
FROM Billet b
JOIN Concert c ON b.id_concert = c.id_concert
GROUP BY c.ville
ORDER BY recette DESC
LIMIT 1;
\`\`\`

Résultat : **Paris**, avec 256 € (deux billets à 69 € et deux à 59 €).`,
            ),
            ex(
              "ex-rev3-4",
              "manipulation",
              "moyen",
              "Le nombre d'artistes par style",
              "Compter par groupe et filtrer les groupes.",
              `Affichez le nombre d'artistes de chaque style, en ne gardant que les styles qui comptent au moins 3 artistes.`,
              `\`\`\`sql
SELECT style, COUNT(*) AS nb_artistes
FROM Artiste
GROUP BY style
HAVING COUNT(*) >= 3;
\`\`\`

Résultat : **pop** (4 artistes) et **rap** (4 artistes). L'electro et le rock en comptent 2 chacun.`,
            ),
            ex(
              "ex-rev3-5",
              "manipulation",
              "difficile",
              "Les artistes qui n'ont joué qu'une fois",
              "Utiliser GROUP BY et HAVING sur une jointure.",
              `Affichez le nom des artistes qui n'ont participé qu'à **un seul** concert.`,
              `\`\`\`sql
SELECT a.nom
FROM Artiste a
JOIN Participation p ON a.id_artiste = p.id_artiste
GROUP BY a.id_artiste, a.nom
HAVING COUNT(*) = 1;
\`\`\`

Résultat : Daft Punk, Angèle, PNL et Kendrick Lamar. On regroupe par **identifiant** (et nom) : deux artistes pourraient porter le même nom.`,
            ),
            ex(
              "ex-rev3-6",
              "manipulation",
              "difficile",
              "Les spectateurs sans billet",
              "Utiliser NOT EXISTS sur une autre table.",
              `Affichez le nom et la ville des spectateurs qui n'ont acheté **aucun billet**.`,
              `\`\`\`sql
SELECT s.nom, s.ville
FROM Spectateur s
WHERE NOT EXISTS (
  SELECT 1 FROM Billet b WHERE b.id_spectateur = s.id_spectateur
);
\`\`\`

Résultat : **Zoé** et **Karim**, qui habitent Nantes. Ici \`NOT IN (SELECT id_spectateur FROM Billet)\` fonctionnerait aussi, car la colonne id_spectateur de Billet ne contient aucun NULL.`,
            ),
          ],
        },
      ],
    },
  ],
};
