import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const NOTION = "notion-d-algorithme";
const NATUREL = "algorithmes-en-langage-naturel";
const PSEUDO = "structure-du-pseudo-code";
const CORPS = "corps-de-l-algorithme";
const ORGA = "organigrammes-et-qualites";

export const m03: SeedModule = {
  slug: "ecrire-un-algorithme",
  title: "Écrire un algorithme",
  description:
    "Décrire la résolution d'un problème : en langage naturel, en pseudo-code (structure, identificateurs, déclarations, instructions) et par un organigramme.",
  objectives: [
    "Identifier les données, le résultat et la méthode d'un problème",
    "Décrire un algorithme en langage naturel, en pseudo-code et en organigramme",
    "Écrire des identificateurs et des déclarations corrects",
    "Connaître les trois qualités d'un algorithme : correction, complétude, efficacité",
  ],
  illustration: "structure-algorithme",
  coverImage: "bureau-notes",
  chapters: [
    {
      slug: "decrire-un-algorithme",
      title: "Décrire un algorithme",
      description: "La notion d'algorithme et les langages pour le décrire.",
      lessons: [
        {
          slug: NOTION,
          title: "La notion d'algorithme",
          summary: "Ce qu'est un algorithme, les trois questions à se poser, et les langages de description.",
          objectives: [
            "Définir un algorithme",
            "Poser les trois questions primordiales avant d'écrire un algorithme",
            "Connaître les trois façons de décrire un algorithme",
          ],
          durationMinutes: 10,
          sourcePages: "ASD1 25",
          body: `L'algorithme est un concept fondamental en informatique, apparu au IXe siècle grâce au mathématicien et astronome perse Al Khwarizmi.

Intuitivement, un **algorithme** est une **procédure de calcul non ambiguë**, qui prend en **entrée** une ou plusieurs valeurs et produit en **sortie** une ou plusieurs valeurs **résultat**. C'est un ensemble de règles à appliquer **dans un ordre déterminé** pour résoudre un problème bien spécifié : il transforme les données d'entrée en un résultat.

![Des données d'entrée au résultat](illus:algorithme-principe)

Quelques exemples d'algorithmes :

- une recette de cuisine ;
- la recherche d'une valeur dans une liste, ou d'un mot dans un dictionnaire ;
- la recherche du plus court chemin dans un graphe (un GPS) ;
- la résolution d'un système d'équations linéaires ;
- le tri d'une liste de valeurs.

:::info
L'algorithme précise la relation entre les données d'entrée et le résultat cherché. **Trois questions** sont primordiales avant de l'écrire :

1. Quelles sont les **données d'entrée** ?
2. Quelle est la **nature du résultat** cherché ?
3. Quelle est la **méthode de résolution**, ou quelles **formules** appliquer pour obtenir le résultat à partir des données ?
:::

## Trois façons de décrire un algorithme

Le **langage de description d'algorithmes** (LDA) peut être :

- **textuel**, rédigé en **langage naturel** (texte libre), comme une recette ou un mode d'emploi ;
- **textuel**, rédigé en **pseudo-code** : un langage simplifié, proche d'un langage de programmation ;
- **graphique** : un **organigramme**.

Les leçons suivantes présentent ces trois formes.`,
          recap: `- Un **algorithme** est une procédure de calcul **non ambiguë** : entrées → suite ordonnée d'opérations → résultat.
- Avant d'écrire : quelles **données** ? quel **résultat** ? quelle **méthode** ?
- Trois façons de le décrire : **langage naturel**, **pseudo-code**, **organigramme**.`,
          definitions: [
            { term: "Données d'entrée", definition: "Les valeurs fournies à l'algorithme, sur lesquelles il travaille." },
            { term: "Résultat", definition: "La ou les valeurs produites en sortie par l'algorithme." },
            { term: "LDA", definition: "Langage de description d'algorithmes : langage naturel, pseudo-code ou organigramme." },
            { term: "Non ambigu", definition: "Qui ne laisse aucune place à l'interprétation : chaque opération a un seul sens possible." },
          ],
          examples: `**Calculer le prix d'un plein d'essence.** Données : le nombre de litres et le prix du litre. Résultat : le prix à payer. Méthode : prix = litres × prix du litre. En répondant aux trois questions, l'algorithme est presque écrit.`,
          pitfalls: `- **Commencer par écrire des instructions** avant d'avoir identifié les données et le résultat.
- **Laisser une étape ambiguë.** « Ajouter un peu de sel » est ambigu pour une machine ; « ajouter 5 g de sel » ne l'est pas.
- **Confondre la description et l'exécution.** Un algorithme décrit une méthode ; il ne calcule rien tant qu'on ne l'exécute pas.`,
          check: [
            many("c-notion-1", "Quelles sont les trois questions à se poser avant d'écrire un algorithme ?", ["Quelles sont les données d'entrée ?", "Quelle est la nature du résultat ?", "Quelle est la méthode de résolution ?"], ["Quel langage de programmation utiliser ?", "Combien de lignes écrire ?"], "Le langage vient après : l'algorithme est indépendant de la machine."),
            one("c-notion-2", "Lequel n'est pas un langage de description d'algorithmes ?", "Le langage machine binaire", ["Le langage naturel", "Le pseudo-code", "L'organigramme"], "Le binaire est le langage de la machine, pas un langage de description."),
          ],
          exercises: [
            ex(
              "ex-notion-1",
              "comprehension",
              "facile",
              "Les trois questions",
              "Identifier les données, le résultat et la méthode d'un problème.",
              `Pour chaque problème, donnez les données d'entrée, le résultat et la méthode :

1. Calculer le périmètre d'un rectangle.
2. Convertir une durée donnée en minutes en heures et minutes.
3. Calculer la moyenne de trois notes.`,
              `1. **Données** : longueur, largeur. **Résultat** : périmètre. **Méthode** : périmètre = 2 × (longueur + largeur).
2. **Données** : une durée d en minutes. **Résultat** : h heures et m minutes. **Méthode** : h = quotient de d par 60, m = reste de d par 60 (par exemple 135 min = 2 h 15 min).
3. **Données** : trois notes. **Résultat** : la moyenne. **Méthode** : (note1 + note2 + note3) / 3.`,
            ),
          ],
        },
        {
          slug: NATUREL,
          title: "Des algorithmes en langage naturel",
          summary: "Trois exemples du support : les crêpes, le passage de la rivière et les tours de Hanoï.",
          objectives: [
            "Séparer les objets (données) des actions d'un problème",
            "Écrire une suite d'actions ordonnée qui résout un problème",
            "Résoudre les tours de Hanoï avec 3 disques",
          ],
          durationMinutes: 16,
          sourcePages: "ASD1 25-28",
          body: `En **texte libre**, on décrit les étapes en **langage naturel**, comme une recette de cuisine ou un mode d'emploi. Cette description est dite **informelle**. Dans chaque exemple, on distingue l'**environnement** (les objets, c'est-à-dire les données) et les **actions** qui agissent sur eux.

## Exemple 1 : comment préparer de bonnes crêpes ?

La recette est l'algorithme à suivre.

![L'environnement, la recette et le résultat (figure 3.1)](figure:recette-crepes)

| Environnement (les objets) | Actions |
| --- | --- |
| œufs, farine, sucre, lait, beurre, poêle, louche, bol, fouet, feu, four à micro-ondes, crêpes | 1. Faire fondre le beurre dans un bol au four à micro-ondes |
| | 2. Mélanger la farine tamisée |
| | 3. Ajouter le sucre |
| | 4. Ajouter les œufs |
| | 5. Ajouter le lait |
| | 6. Battre le tout avec un fouet |
| | 7. Faire chauffer une noix de beurre dans la poêle |
| | 8. Verser une louche de pâte |
| | 9. Faire cuire les crêpes de chaque côté |

## Exemple 2 : le chou, la chèvre et le loup

Un berger, avec un loup, une chèvre et un chou, veut traverser une rivière, de la rive 1 vers la rive 2. Sa petite barque n'a que **deux places**, et lui seul peut la diriger. Si la chèvre et le chou restent seuls sur une rive, la chèvre mange le chou ; si le loup et la chèvre restent seuls, le loup mange la chèvre.

![Le problème du passage de la rivière](illus:riviere)

**Objets** : le berger, le loup, le chou, la chèvre, la barque, la rive 1 et la rive 2.

**Actions** :

1. Déplacer la chèvre de la rive 1 vers la rive 2.
2. Revenir à la rive 1.
3. Déplacer le chou vers la rive 2.
4. Déplacer la chèvre de la rive 2 vers la rive 1.
5. Déplacer le loup de la rive 1 vers la rive 2.
6. Revenir à la rive 1.
7. Déplacer la chèvre de la rive 1 vers la rive 2.

L'astuce est l'étape 4 : ramener la chèvre pour ne jamais la laisser seule avec le chou ou le loup.

## Exemple 3 : les tours de Hanoï

Ce jeu de réflexion a été imaginé par le mathématicien français **Édouard Lucas** (1842-1891). Il comporte trois tours (départ, intermédiaire et destination) et des disques de tailles différentes, empilés du plus grand au plus petit sur la tour de départ. Le but est de les amener sur la tour de destination, en un **nombre minimum d'étapes**, en respectant deux règles :

- on ne déplace **qu'un disque à la fois** ;
- on ne pose **jamais un disque sur un disque plus petit**.

Avec 3 disques (grand, moyen, petit) : **objets** : la tour de départ (Dep), la tour de destination (Des), la tour intermédiaire (Temp), Gdisque, Mdisque et Pdisque.

**Actions** :

1. Déplacer Pdisque de Dep vers Des.
2. Déplacer Mdisque de Dep vers Temp.
3. Déplacer Pdisque de Des vers Temp.
4. Déplacer Gdisque de Dep vers Des.
5. Déplacer Pdisque de Temp vers Dep.
6. Déplacer Mdisque de Temp vers Des.
7. Déplacer Pdisque de Dep vers Des.

À vous de jouer, puis regardez l'algorithme résoudre le problème :

![Les tours de Hanoï](widget:hanoi)

:::complement
Avec n disques, le nombre minimum de déplacements est **2ⁿ − 1** : 7 pour 3 disques, 15 pour 4, 31 pour 5. La légende de Lucas parle de 64 disques : 2⁶⁴ − 1 déplacements, soit plus de 580 milliards d'années à raison d'un déplacement par seconde.
:::`,
          recap: `- En langage naturel, on sépare l'**environnement** (les objets) et les **actions** (dans l'ordre).
- Chou, chèvre et loup : 7 traversées, en ramenant la chèvre à l'étape 4.
- Tours de Hanoï : un seul disque à la fois, jamais sur un plus petit ; **2ⁿ − 1** déplacements au minimum (7 pour 3 disques).`,
          definitions: [
            { term: "Description informelle", definition: "La description d'un algorithme en langage naturel, comme une recette ou un mode d'emploi." },
            { term: "Environnement", definition: "L'ensemble des objets (les données) sur lesquels agissent les actions d'un algorithme." },
            { term: "Action", definition: "Une opération qui agit sur les objets de l'environnement." },
          ],
          examples: `**Un mode d'emploi de meuble en kit** : la liste des pièces (l'environnement), puis les étapes numérotées (les actions). Monter la porte avant les charnières rend le résultat impossible : l'ordre est essentiel.`,
          pitfalls: `- **Oublier un retour à vide.** Dans le problème de la rivière, le berger doit revenir seul (étapes 2 et 6).
- **Poser un grand disque sur un petit** aux tours de Hanoï : la règle est violée.
- **Écrire des actions trop vagues.** « Traverser avec les animaux » ne dit pas lesquels, ni dans quel ordre.`,
          check: [
            one("c-naturel-1", "Combien de déplacements faut-il au minimum pour 3 disques aux tours de Hanoï ?", "7", ["3", "6", "9"], "2³ − 1 = 7."),
            one("c-naturel-2", "Dans le problème de la rivière, quel animal le berger ramène-t-il sur la rive 1 ?", "La chèvre", ["Le loup", "Le chou", "Aucun"], "Il ramène la chèvre pour ne pas la laisser seule avec le chou."),
            tf("c-naturel-3", "Aux tours de Hanoï, on peut déplacer deux disques à la fois.", false, "Un seul disque à la fois."),
          ],
          exercises: [
            ex(
              "ex-naturel-1",
              "situation",
              "moyen",
              "Préparer un thé",
              "Écrire un algorithme en langage naturel en séparant objets et actions.",
              `Décrivez en langage naturel la préparation d'une tasse de thé : listez l'environnement (les objets), puis les actions numérotées.`,
              `**Environnement** : bouilloire, eau, tasse, sachet de thé, sucre, cuillère.

**Actions** :
1. Remplir la bouilloire d'eau.
2. Faire chauffer l'eau.
3. Mettre le sachet de thé dans la tasse.
4. Verser l'eau chaude dans la tasse.
5. Laisser infuser 3 minutes.
6. Retirer le sachet.
7. Ajouter le sucre et remuer avec la cuillère.

D'autres ordres sont possibles (mettre le sachet après l'eau), mais pas tous : on ne verse pas l'eau avant de la chauffer.`,
            ),
            ex(
              "ex-naturel-2",
              "manipulation",
              "difficile",
              "Hanoï avec 4 disques",
              "Généraliser la résolution des tours de Hanoï.",
              `Utilisez l'entraînement interactif avec **4 disques**. Combien de déplacements faut-il au minimum ? Quelle stratégie permet de les réussir ?`,
              `Il faut **2⁴ − 1 = 15** déplacements.

**Stratégie** : déplacer les 3 petits disques sur la tour intermédiaire (7 déplacements, en appliquant la solution à 3 disques), puis le grand disque sur la destination (1 déplacement), puis les 3 petits disques sur la destination (7 déplacements) : 7 + 1 + 7 = 15. C'est un raisonnement **récursif** : la solution pour n disques utilise deux fois celle pour n − 1 disques.`,
            ),
          ],
        },
      ],
    },
    {
      slug: "pseudo-code",
      title: "Le pseudo-code",
      description: "La structure formelle d'un algorithme et ses instructions.",
      lessons: [
        {
          slug: PSEUDO,
          title: "Structure du pseudo-code et déclarations",
          summary: "En-tête, partie déclarative et corps ; identificateurs ; constantes, types et variables.",
          objectives: [
            "Connaître les trois parties d'un algorithme",
            "Reconnaître un identificateur correct",
            "Déclarer des constantes et des variables",
          ],
          durationMinutes: 16,
          sourcePages: "ASD1 28-31",
          body: `Le **pseudo-code** décrit les opérations de façon **formelle**, dans un langage simplifié qui ressemble à un langage de programmation, avec une syntaxe bien définie. Dans ce cours, sa structure est celle du langage **Pascal**, inventé dans les années 1970 à Zürich par **Niklaus Wirth** pour l'enseignement de la programmation.

## Les trois parties d'un algorithme

\`\`\`algo
Algorithme <identificateur> ;  (* En-tête de l'algorithme *)
[Déclarations]                 (* Partie déclarative de l'algorithme *)
Début                          (* Début du corps (instructions exécutables) *)
  <instructions> ;
Fin.                           (* Fin du corps de l'algorithme *)
\`\`\`

Le texte placé entre \`(*\` et \`*)\` est un **commentaire**, selon la syntaxe de Pascal : il est destiné au lecteur et n'est pas exécuté. Ce qui est entre crochets \`[ ]\` est facultatif.

![Les trois parties d'un algorithme](illus:structure-algorithme)

1. L'**en-tête** : le mot \`Algorithme\` (ou \`Algo\`) suivi du nom de l'algorithme.
2. La **partie déclarative** : les constantes, les variables, les types personnalisés et les sous-programmes.
3. Le **corps** : les instructions à exécuter, entre \`Début\` et \`Fin.\`

## Les identificateurs

Un **identificateur** est un nom composé de caractères **alphanumériques**, dont le **premier est obligatoirement une lettre**. Le caractère blanc (espace), les mots-clés du langage, les caractères accentués et la ponctuation sont interdits, **sauf le tiret bas** \`_\`.

![La règle d'écriture d'un identificateur (figure 3.6)](illus:identificateur)

| Corrects | Incorrects | Pourquoi |
| --- | --- | --- |
| \`a1\` | \`1a\` | commence par un chiffre |
| \`val_1\` | \`a b\` | contient un espace |
| \`chaine\` | \`x?1\`, \`z+2\` | contiennent une ponctuation ou un opérateur |
| \`caract12\` | \`Fin\` | est un mot-clé |
| \`prix_total\` | \`prix total\`, \`couleur-ciel\` | espace et tiret interdits |

## Déclarer des constantes

Une **constante** est déclarée dans la section \`Const\` par un identificateur et une valeur, **fixe**, qui ne peut pas être modifiée dans le corps. Son type est **implicite** : un nombre avec un point est un réel, sinon un entier ; des quotes indiquent un caractère, ou une chaîne s'il y a plusieurs caractères.

\`\`\`algo
Const Pi = 3.1415;
      k = 20;
      epsilon = 0.0001;
      existe = vrai;
      rep = 'yes';
      blanc = ' ';
\`\`\`

## Déclarer des variables

Toute **variable** (valeur modifiable) doit être déclarée dans la section \`Var\`, avec un identificateur et un **type**. Les variables de même type sont séparées par des virgules. Les types standards sont **entier**, **réel**, **caractère** et **booléen** (logique).

\`\`\`algo
Var
  i, j, k : entier;
  x, y, z : réel;
  c : caractère;
  trouve : booléen;
\`\`\`

Les **types personnalisés** (tableau, énumération, intervalle, structure, union…) se déclarent dans la section \`Type\` : ils sont présentés dans les modules 8 et 9.`,
          recap: `- Un algorithme a trois parties : **en-tête**, **partie déclarative**, **corps** (\`Début … Fin.\`).
- Un **identificateur** commence par une lettre ; seuls les lettres, chiffres et \`_\` sont permis, ni espace, ni accent, ni mot-clé.
- \`Const\` : valeurs fixes, de type implicite. \`Var\` : variables, avec leur type (entier, réel, caractère, booléen).`,
          definitions: [
            { term: "Pseudo-code", definition: "Une description formelle d'un algorithme, dans un langage simplifié proche d'un langage de programmation." },
            { term: "Identificateur", definition: "Le nom donné à un algorithme, une variable ou une constante : une lettre, puis des lettres, chiffres ou tirets bas." },
            { term: "Constante", definition: "Une valeur nommée qui ne change pas pendant l'exécution, déclarée dans la section Const." },
            { term: "Variable", definition: "Un emplacement nommé dont la valeur peut changer, déclaré avec son type dans la section Var." },
            { term: "Commentaire", definition: "Un texte destiné au lecteur, ignoré à l'exécution : (* … *) en pseudo-code." },
          ],
          examples: `**Une fiche d'inscription.** Les cases imprimées (« Nom », « Date de naissance ») sont les déclarations : elles disent ce qu'on va ranger et sous quelle forme. Le tampon de l'école en haut de la fiche ne change jamais : c'est une constante.`,
          pitfalls: `- **Utiliser un accent dans un identificateur** : \`moyenne_générale\` est interdit, écrivez \`moyenne_generale\`.
- **Utiliser un tiret** : \`prix-total\` se lit comme une soustraction. Utilisez \`prix_total\`.
- **Modifier une constante** dans le corps de l'algorithme : c'est interdit, déclarez plutôt une variable.`,
          check: [
            one("c-pseudo-1", "Lequel de ces identificateurs est correct ?", "prix_total", ["1prix", "prix total", "prix-total"], "Une lettre d'abord, puis lettres, chiffres ou tirets bas."),
            one("c-pseudo-2", "Dans quelle section déclare-t-on les variables ?", "Var", ["Const", "Type", "Début"], "Var, avec le type de chaque variable."),
            tf("c-pseudo-3", "La constante Pi = 3.1415 est de type réel.", true, "Une valeur avec un point est un réel."),
          ],
          exercises: [
            ex(
              "ex-pseudo-1",
              "identification",
              "facile",
              "Identificateurs corrects ou non",
              "Appliquer la règle d'écriture des identificateurs.",
              `Indiquez si chaque identificateur est correct ; sinon, dites pourquoi : \`note1\`, \`2emeNote\`, \`moy_gen\`, \`taux%\`, \`Debut\`, \`âge\`, \`nb_eleves\`, \`nom prenom\`.`,
              `- \`note1\` : correct.
- \`2emeNote\` : incorrect, commence par un chiffre.
- \`moy_gen\` : correct.
- \`taux%\` : incorrect, % est interdit.
- \`Debut\` : à éviter, car il se confond avec le mot-clé \`Début\` (le support interdit les mots-clés).
- \`âge\` : incorrect, caractère accentué.
- \`nb_eleves\` : correct.
- \`nom prenom\` : incorrect, contient un espace.`,
            ),
            ex(
              "ex-pseudo-2",
              "manipulation",
              "moyen",
              "Écrire une partie déclarative",
              "Déclarer constantes et variables avec les bons types.",
              `Écrivez la partie déclarative d'un algorithme qui calcule le prix TTC d'un article, avec un taux de TVA de 18 %, à partir du prix hors taxe et de la quantité. Il affiche aussi si une remise a été accordée.`,
              `\`\`\`algo
Algorithme PrixTTC;
Const
  TVA = 0.18;
Var
  prixHT, prixTTC : réel;
  quantite : entier;
  remise : booléen;
\`\`\`

Le taux est une **constante** (il ne change pas), la quantité un **entier**, les prix des **réels**, et l'information « remise accordée » un **booléen** (vrai ou faux).`,
            ),
          ],
        },
        {
          slug: CORPS,
          title: "Le corps de l'algorithme",
          summary: "Les familles d'instructions, et trois premiers algorithmes complets : somme, équation, aire du cercle.",
          objectives: [
            "Distinguer instructions séquentielles et structures de contrôle",
            "Lire et écrire un algorithme complet simple",
            "Utiliser un bloc Début … Fin là où une seule instruction est permise",
          ],
          durationMinutes: 18,
          sourcePages: "ASD1 31-34",
          body: `Le **corps de l'algorithme** contient les **instructions exécutables**, entre \`Début\` et \`Fin.\`, séparées par des points-virgules. On distingue :

- les **instructions séquentielles** : la **lecture** (\`Lire\`), l'**écriture** (\`Ecrire\`) et l'**affectation** (\`<-\` ou \`:=\`) ;
- les **structures de contrôle** : les **instructions conditionnelles** (\`Si\` : alternative simple ou composée ; \`Cas\` : choix multiple) et les **instructions itératives**, ou boucles (\`Pour … faire\`, \`Tant que … faire\`, \`Répéter … jusqu'à\`).

![Les types d'instructions (figure 3.12)](illus:types-instructions)

## Exemple 1 : la somme de deux entiers

**Entrée** : deux nombres a et b, entiers. **Sortie** : leur somme s, entière.

\`\`\`algo
Algorithme Somme;
Var a, b, s : entier;
Début
  Ecrire('Entrer a et b : ');
  Lire(a, b);
  s <- a + b;
  Ecrire('La somme = ', s);
Fin.
\`\`\`

## Exemple 2 : l'équation du premier degré ax + b = 0

**Entrée** : les coefficients a et b, réels. **Sortie** : la solution x, réelle, si elle existe.

\`\`\`algo
Algorithme Eq_1d;
Var a, b, x : réel;
Début
  Ecrire('Entrer a et b : ');
  Lire(a, b);
  Si (a = 0) alors      (* Une seule instruction autorisée après alors *)
    Ecrire('Division par zéro')
  Sinon                 (* Une seule instruction autorisée après sinon *)
    Début               (* Début du bloc *)
      x <- -b/a;
      Ecrire('x=', x);
    Fin;                (* Fin du bloc *)
Fin.
\`\`\`

Après \`Sinon\`, la syntaxe n'autorise **qu'une seule instruction**. Pour en exécuter plusieurs, on les regroupe dans un **bloc** \`Début … Fin\` : il devient une seule « macro-instruction ».

:::attention
Si l'on oublie le bloc, seule l'instruction \`x <- -b/a\` dépend du \`Sinon\` : \`Ecrire('x=', x)\` s'exécute **dans tous les cas**, y compris quand a = 0, et affiche une valeur indéterminée. L'algorithme se lit bien, mais il est faux : c'est une **erreur sémantique** (de logique).
:::

## Exemple 3 : la surface d'un cercle

**Entrée** : le rayon r, réel. **Sortie** : la surface surf, réelle. Le calcul demande π, déclaré comme **constante**.

\`\`\`algo
Algorithme Aire_Cercle;
Const Pi = 3.1415;
Var r, surf : réel;
Début
  Ecrire('Entrer le rayon : ');
  Lire(r);
  surf <- Pi*r*r;
  Ecrire('Surface du cercle =', surf);
Fin.
\`\`\`

Une instruction d'écriture peut contenir une expression de calcul : on peut supprimer la variable \`surf\` et écrire directement \`Ecrire('Surface du cercle =', Pi*r*r);\`.

## Exercice résolu : le mur de Berlin

« Quel âge avez-vous, Monsieur ? — J'ai deux fois votre âge, Monsieur, et l'année où le mur de Berlin a été détruit, j'avais votre âge. » Quel âge ont les deux hommes ?

- **Entrée** : la date d de la conversation (la date de destruction du mur, 1990, est une constante).
- **Sortie** : l'âge x du plus âgé et l'âge y du plus jeune.
- **Méthode** : y = d − 1990 et x = 2 × y.

\`\`\`algo
Algorithme Dialogue;
Const Date = 1990;
Var d, x, y : entier;
Début
  Ecrire('Entrer la date de la conversation : ');
  Lire(d);
  y <- d - Date;
  x <- 2*y;
  Ecrire('Âge du vieux bonhomme = ', x, ' âge du jeune = ', y);
Fin.
\`\`\`

Si la conversation a lieu en **2019**, le jeune homme a **29 ans** et le plus âgé **58 ans**. La date d est une **instance** du problème : le résultat en dépend.

:::complement
Le mur de Berlin est tombé le 9 novembre **1989** ; sa démolition officielle a commencé en juin **1990**. L'énoncé parle de sa destruction, d'où la constante 1990.
:::`,
          recap: `- Le corps contient des **instructions séquentielles** (Lire, Ecrire, affectation) et des **structures de contrôle** (conditions, boucles).
- Un **bloc** \`Début … Fin\` regroupe plusieurs instructions là où une seule est permise.
- Oublier un bloc peut produire une **erreur sémantique** : l'algorithme est lisible mais faux.
- Une instruction \`Ecrire\` peut contenir une expression, évaluée avant l'affichage.`,
          definitions: [
            { term: "Instruction séquentielle", definition: "Une instruction exécutée à son tour : lecture, écriture ou affectation." },
            { term: "Structure de contrôle", definition: "Une instruction qui choisit (condition) ou répète (boucle) l'exécution d'autres instructions." },
            { term: "Bloc", definition: "Une suite d'instructions entre Début et Fin, considérée comme une seule instruction." },
            { term: "Erreur sémantique", definition: "Une erreur de logique : l'algorithme est correctement écrit mais ne fait pas ce qu'il faut." },
            { term: "Instance", definition: "Un jeu de données particulier d'un problème. Le résultat dépend de l'instance." },
          ],
          examples: `**Un distributeur de boissons.** \`Lire\` : vous choisissez une boisson et insérez une pièce. Affectation : la machine calcule la monnaie à rendre. \`Ecrire\` : elle affiche « Merci » et rend la monnaie. Une condition (\`Si\` le montant est suffisant) décide si la boisson est servie.`,
          pitfalls: `- **Oublier le bloc Début … Fin** après \`alors\` ou \`sinon\` quand il y a plusieurs instructions.
- **Diviser par zéro.** Testez toujours le diviseur, comme dans l'équation ax + b = 0.
- **Confondre \`=\` et \`<-\`** en pseudo-code : \`=\` compare (dans un test) ou définit une constante ; \`<-\` affecte une valeur à une variable.`,
          check: [
            one("c-corps-1", "Que fait l'instruction s <- a + b ?", "Elle range la somme de a et b dans la variable s", ["Elle compare s à a + b", "Elle affiche a + b", "Elle lit s au clavier"], "<- est le symbole de l'affectation."),
            one("c-corps-2", "Pourquoi utiliser un bloc Début … Fin après Sinon ?", "Pour exécuter plusieurs instructions là où une seule est permise", ["Pour terminer l'algorithme", "Pour déclarer des variables", "Pour écrire un commentaire"], "Le bloc devient une seule instruction composée."),
            tf("c-corps-3", "Une instruction Ecrire peut contenir une expression de calcul.", true, "L'expression est évaluée, puis sa valeur est affichée."),
          ],
          exercises: [
            ex(
              "ex-corps-1",
              "manipulation",
              "facile",
              "Le périmètre d'un rectangle",
              "Écrire un algorithme séquentiel complet.",
              `Écrivez l'algorithme qui lit la longueur et la largeur d'un rectangle, puis affiche son périmètre et sa surface.`,
              `\`\`\`algo
Algorithme Rectangle;
Var longueur, largeur, perimetre, surface : réel;
Début
  Ecrire('Entrer la longueur et la largeur : ');
  Lire(longueur, largeur);
  perimetre <- 2*(longueur + largeur);
  surface <- longueur*largeur;
  Ecrire('Périmètre = ', perimetre, ' Surface = ', surface);
Fin.
\`\`\``,
            ),
            ex(
              "ex-corps-2",
              "manipulation",
              "moyen",
              "Convertir une durée",
              "Utiliser la division entière et le reste dans un algorithme.",
              `Écrivez l'algorithme qui lit une durée en secondes et l'affiche en heures, minutes et secondes. Utilisez \`div\` (quotient entier) et \`mod\` (reste). Exemple : 3 725 s = 1 h 2 min 5 s.`,
              `\`\`\`algo
Algorithme Duree;
Var total, h, m, s : entier;
Début
  Ecrire('Entrer une durée en secondes : ');
  Lire(total);
  h <- total div 3600;
  m <- (total mod 3600) div 60;
  s <- total mod 60;
  Ecrire(h, ' h ', m, ' min ', s, ' s');
Fin.
\`\`\`

Pour 3 725 : h = 3725 div 3600 = 1 ; (3725 mod 3600) = 125, et 125 div 60 = 2 ; 3725 mod 60 = 5.`,
            ),
          ],
        },
        {
          slug: ORGA,
          title: "Les organigrammes et les qualités d'un algorithme",
          summary: "Les symboles d'un organigramme, deux organigrammes du support, et les trois problèmes fondamentaux.",
          objectives: [
            "Connaître les symboles d'un organigramme",
            "Lire et dessiner un organigramme simple",
            "Définir la correction, la complétude et l'efficacité d'un algorithme",
          ],
          durationMinutes: 14,
          sourcePages: "ASD1 34-36",
          body: `Un **organigramme** est un diagramme où chaque figure représente une étape. Il n'existe pas de norme stricte, mais les symboles les plus courants sont les suivants.

![Les symboles d'un organigramme](illus:organigramme-symboles)

| Symbole | Signification |
| --- | --- |
| Rectangle aux coins arrondis | Début (ou fin) de l'algorithme |
| Parallélogramme | Opération d'entrée/sortie (Lire, Ecrire) |
| Losange | Test ou condition, avec deux sorties : oui (vrai) et non (faux) |
| Rectangle | Toute autre opération, un calcul par exemple |
| Triangle pointe en bas ou cercle | Fin de l'algorithme ; il peut y en avoir plusieurs |

**Exemple** : le produit des N premiers entiers, N étant lu en entrée. On lit N, on initialise P à 1 ; tant que N > 1, on fait P ← P × N et N ← N − 1 ; puis on affiche P. Pour N = 4, on obtient P = 4 × 3 × 2 = 24 : c'est la **factorielle** de N.

Cette représentation est de moins en moins utilisée aujourd'hui, car elle devient difficile à maîtriser pour des problèmes complexes. Elle reste très utile pour visualiser un raisonnement.

## Exercice résolu : la moyenne d'un élève

On calcule la moyenne annuelle d'un élève à partir de trois moyennes, puis on affiche s'il est admis (moyenne supérieure ou égale à 10) ou ajourné.

- **Entrée** : moy1, moy2 et moy3, réels. **Sortie** : moy, la moyenne générale, réelle.

![L'organigramme de la moyenne (figure 3.13)](illus:organigramme-moyenne)

Le losange introduit l'**alternative** : l'instruction conditionnelle **Si**, étudiée au module 6.

## Exercice résolu : l'équation ax + b = 0

On lit a et b ; si a = 0, on affiche « Division par zéro » ; sinon on calcule x = −b/a et on affiche « La solution x = », x. L'organigramme a deux branches qui se rejoignent avant la fin, comme celui de la moyenne.

## Les trois problèmes fondamentaux

![Les trois qualités d'un algorithme](illus:qualites-algorithme)

:::info
Trois problèmes fondamentaux caractérisent un algorithme :

- **La correction** : un algorithme est correct si, pour toute instance du problème, il **se termine** et produit une **sortie correcte**.
- **La complétude** : l'algorithme produit un résultat **pour tous les cas possibles**.
- **L'efficacité** : l'algorithme doit être **économe** en ressources de la machine, c'est-à-dire en **temps** (complexité temporelle) et en **espace mémoire** (complexité spatiale).
:::`,
          recap: `- Organigramme : **ovale** (début), **parallélogramme** (entrée/sortie), **losange** (test), **rectangle** (calcul), **triangle ou cercle** (fin).
- Le losange a deux sorties, oui et non : c'est l'alternative.
- Trois qualités : **correction** (se termine, résultat juste), **complétude** (tous les cas), **efficacité** (temps et mémoire).`,
          definitions: [
            { term: "Organigramme", definition: "La représentation graphique d'un algorithme : chaque figure représente une étape." },
            { term: "Correction", definition: "Un algorithme est correct si, pour toute instance, il se termine et produit le bon résultat." },
            { term: "Complétude", definition: "L'algorithme produit un résultat pour tous les cas possibles." },
            { term: "Efficacité", definition: "L'algorithme économise les ressources : le temps (complexité temporelle) et la mémoire (complexité spatiale)." },
            { term: "Factorielle", definition: "Le produit des entiers de 1 à n, noté n! : 4! = 1 × 2 × 3 × 4 = 24." },
          ],
          examples: `**Un panneau de décision dans un service d'urgences.** « Le patient respire-t-il ? » (losange) ; oui : « Prendre la tension » (rectangle) ; non : « Appeler le réanimateur » (sortie). Chaque branche est complète : aucun cas n'est oublié, c'est la complétude.`,
          pitfalls: `- **Oublier une branche du losange.** Les deux sorties, oui et non, doivent mener quelque part.
- **Croire qu'un algorithme qui marche sur un exemple est correct.** Il doit être correct pour toute instance, y compris a = 0 ou une note de 10 exactement.
- **Négliger la terminaison.** Un algorithme qui boucle sans fin n'est pas correct, même s'il ne se trompe jamais.`,
          check: [
            one("c-orga-1", "Quel symbole représente un test dans un organigramme ?", "Le losange", ["Le parallélogramme", "Le rectangle", "L'ovale"], "Le losange a deux sorties : oui et non."),
            one("c-orga-2", "Un algorithme qui produit un résultat pour tous les cas possibles est :", "Complet", ["Efficace", "Séquentiel", "Récursif"], "C'est la complétude."),
            tf("c-orga-3", "L'efficacité concerne le temps d'exécution et la mémoire utilisée.", true, "Complexité temporelle et complexité spatiale."),
          ],
          exercises: [
            ex(
              "ex-orga-1",
              "manipulation",
              "moyen",
              "Dessiner un organigramme",
              "Traduire un problème en organigramme avec un test.",
              `Dessinez l'organigramme qui lit un nombre entier et affiche « pair » ou « impair ». Indication : un nombre est pair si le reste de sa division par 2 est nul.`,
              `1. **Début** (ovale).
2. **Lire(n)** (parallélogramme).
3. **n mod 2 = 0 ?** (losange).
4. Branche **oui** : **Ecrire('pair')** (parallélogramme).
5. Branche **non** : **Ecrire('impair')** (parallélogramme).
6. Les deux branches se rejoignent, puis **Fin** (triangle).`,
            ),
            ex(
              "ex-orga-2",
              "comprehension",
              "difficile",
              "Correct, complet, efficace ?",
              "Évaluer un algorithme selon les trois problèmes fondamentaux.",
              `Un algorithme lit a et b, puis affiche a/b. Est-il correct ? Complet ? Que faut-il ajouter ?`,
              `Il n'est **pas complet** : pour b = 0, la division est impossible et aucun résultat correct n'est produit. Il n'est donc **pas correct** pour toutes les instances.

Il faut ajouter un **test** : Si (b = 0) alors Ecrire('Division par zéro') sinon Ecrire(a/b). Il est alors correct et complet. Il est aussi efficace : une seule opération.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("ecrire-un-algorithme", "Écrire un algorithme", [
    at(NOTION, "facile")(one("m3-q1", "Quelles sont les trois façons de décrire un algorithme ?", "Langage naturel, pseudo-code et organigramme", ["C, Pascal et Python", "Entrée, traitement et sortie", "Constantes, variables et types"], "Ce sont les trois formes du langage de description d'algorithmes.")),
    at(NATUREL, "moyen")(one("m3-q2", "Qui a imaginé le jeu des tours de Hanoï ?", "Édouard Lucas", ["Blaise Pascal", "Niklaus Wirth", "Euclide"], "Le mathématicien français Édouard Lucas (1842-1891).")),
    at(PSEUDO, "facile")(one("m3-q3", "Lequel de ces identificateurs est incorrect ?", "couleur-ciel", ["val_1", "caract12", "a1"], "Le tiret est interdit ; seul le tiret bas est permis.")),
    at(PSEUDO, "moyen")(one("m3-q4", "Quel est le type implicite de la constante rep = 'yes' ?", "Une chaîne de caractères", ["Un entier", "Un réel", "Un booléen"], "Des quotes autour de plusieurs caractères indiquent une chaîne.")),
    at(CORPS, "moyen")(one("m3-q5", "Lesquelles sont des instructions séquentielles ?", "Lire, Ecrire et l'affectation", ["Si et Cas", "Pour et Tant que", "Début et Fin"], "Les autres sont des structures de contrôle.")),
    at(ORGA, "facile")(one("m3-q6", "Quel symbole représente une entrée ou une sortie dans un organigramme ?", "Le parallélogramme", ["Le losange", "Le rectangle", "Le triangle"], "Lire et Ecrire sont dessinés dans un parallélogramme.")),
    at(ORGA, "moyen")(tf("m3-q7", "Un algorithme correct doit se terminer pour toute instance du problème.", true, "La terminaison fait partie de la correction.")),
  ]),
  exam: moduleExam("ecrire-un-algorithme", "Écrire un algorithme", 3, [
    at(NOTION, "facile")(one("m3-e1", "Qu'est-ce qu'un algorithme ?", "Une procédure de calcul non ambiguë qui transforme des données en résultat", ["Un programme compilé", "Un schéma de l'ordinateur", "Une liste de variables"], "Il précise la relation entre les données d'entrée et le résultat.")),
    at(NATUREL, "moyen")(one("m3-e2", "Aux tours de Hanoï avec 3 disques, quel est le premier déplacement de la solution optimale ?", "Le petit disque vers la tour de destination", ["Le grand disque vers la destination", "Le petit disque vers la tour intermédiaire", "Le moyen disque vers la destination"], "1. Déplacer Pdisque de Dep vers Des.")),
    at(NATUREL, "difficile")(one("m3-e3", "Combien de déplacements faut-il au minimum avec 5 disques ?", "31", ["15", "25", "32"], "2⁵ − 1 = 31.")),
    at(PSEUDO, "facile")(one("m3-e4", "Quelles sont les trois parties d'un algorithme ?", "En-tête, partie déclarative, corps", ["Début, milieu, fin", "Entrée, calcul, sortie", "Const, Var, Type"], "Algorithme nom ; déclarations ; Début … Fin.")),
    at(PSEUDO, "moyen")(one("m3-e5", "Pourquoi l'identificateur 1a est-il incorrect ?", "Il commence par un chiffre", ["Il est trop court", "Il contient une majuscule", "Il contient un tiret bas"], "Le premier caractère doit être une lettre.")),
    at(PSEUDO, "moyen")(one("m3-e6", "Comment écrit-on un commentaire en pseudo-code ?", "Entre (* et *)", ["Entre { et }", "Après //", "Entre guillemets"], "C'est la syntaxe de Pascal reprise par le support.")),
    at(CORPS, "moyen")(one("m3-e7", "Dans l'algorithme de l'équation, que se passe-t-il si l'on oublie le bloc Début … Fin après Sinon ?", "Ecrire('x=', x) s'exécute aussi quand a = 0", ["L'algorithme ne s'exécute pas", "La division par zéro est évitée", "Rien ne change"], "Seule la première instruction dépend du Sinon : c'est une erreur sémantique.")),
    at(CORPS, "difficile")(one("m3-e8", "Dans l'exercice du mur de Berlin, quels âges obtient-on pour une conversation en 2019 ?", "29 ans et 58 ans", ["19 ans et 38 ans", "30 ans et 60 ans", "29 ans et 59 ans"], "y = 2019 − 1990 = 29 et x = 2 × 29 = 58.")),
    at(ORGA, "facile")(one("m3-e9", "Quel symbole représente un calcul dans un organigramme ?", "Le rectangle", ["Le losange", "Le parallélogramme", "Le cercle"], "Toute opération autre qu'une entrée/sortie ou un test.")),
    at(ORGA, "moyen")(one("m3-e10", "Que calcule l'organigramme « P ← 1 ; tant que N > 1 : P ← P × N, N ← N − 1 » ?", "La factorielle de N", ["La somme des N premiers entiers", "Le carré de N", "Le PGCD"], "Pour N = 4 : 4 × 3 × 2 = 24 = 4!.")),
    at(ORGA, "moyen")(many("m3-e11", "Quelles sont les qualités attendues d'un algorithme selon le support ?", ["La correction", "La complétude", "L'efficacité"], ["La longueur", "La couleur de l'organigramme"], "Ce sont les trois problèmes fondamentaux.")),
  ]),
};
