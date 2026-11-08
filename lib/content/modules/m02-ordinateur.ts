import { at, ex, moduleExam, one, many, practiceQuiz, tf } from "../helpers";
import type { SeedModule } from "../types";

const COUCHES = "structure-ordinateur";
const MEMOIRE = "memoire-centrale";
const UCT = "unite-centrale-traitement";
const LOGICIEL = "peripheriques-et-logiciels";

export const m02: SeedModule = {
  slug: "notions-preliminaires-ordinateur",
  title: "L'ordinateur : notions préliminaires",
  description:
    "Comment fonctionne un ordinateur avant d'apprendre à le programmer : couche matérielle et couche logicielle, mémoire, processeur, bus, périphériques et système d'exploitation.",
  objectives: [
    "Décrire la structure en couches d'un ordinateur",
    "Expliquer le rôle de la mémoire centrale et calculer des tailles en octets",
    "Décrire l'exécution d'une instruction par le processeur",
    "Distinguer système d'exploitation, utilitaires et logiciels d'application",
  ],
  illustration: "von-neumann",
  coverImage: "carte-electronique",
  chapters: [
    {
      slug: "couche-materielle",
      title: "La couche matérielle",
      description: "Le modèle de von Neumann : processeur, mémoire et échanges.",
      lessons: [
        {
          slug: COUCHES,
          title: "La structure simplifiée d'un ordinateur",
          summary: "Le bit, les deux couches de l'ordinateur et le modèle de von Neumann.",
          objectives: [
            "Définir le bit",
            "Distinguer la couche matérielle de la couche logicielle",
            "Nommer les trois circuits principaux du modèle de von Neumann",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 14-16",
          body: `Un ordinateur est une machine capable de trois choses :

- **lire et restituer** de l'information : ce sont les **entrées/sorties** ;
- **traiter** l'information : c'est le rôle du **processeur** ;
- **stocker** l'information : c'est le rôle de la **mémoire**.

Toute information y est représentée sous forme de **bits** (*binary digits*), c'est-à-dire de positions binaires, **0 ou 1**. Le bit est l'information minimale représentable : il se traduit par la **présence ou l'absence d'une tension** (ou d'un courant électrique) sur un fil conducteur.

## Deux couches

L'architecture de l'ordinateur repose sur deux couches :

- la **couche matérielle** (*hardware*) : l'ensemble des composants physiques ;
- la **couche logicielle** (*software*) : les programmes qui font fonctionner le matériel.

![La structure en couches d'un ordinateur (figure 2.1)](illus:couches-ordinateur)

## Le modèle de von Neumann

La couche matérielle comprend trois circuits principaux, selon le modèle décrit par **John von Neumann** :

- **L'unité centrale de traitement**, ou **processeur** (*CPU, Central Processing Unit*), qui exécute les programmes. Elle comprend :
  - l'**unité de commande** (Cmde ou CTRL), qui décortique et organise les opérations à réaliser : calculs, comparaisons ou lectures/écritures ;
  - l'**unité arithmétique et logique** (**UAL**), qui réalise les opérations arithmétiques (addition, soustraction, multiplication, division) et logiques (tests et comparaisons).
- **La mémoire centrale**, où résident les données d'entrée, les résultats et les programmes. On distingue la **mémoire vive** (RAM, volatile) et la **mémoire morte** (ROM, non volatile).
- **Les périphériques**, qui permettent les échanges avec l'extérieur : en entrée, en sortie, ou les deux.

![Le schéma fonctionnel d'un ordinateur (figure 2.4)](illus:von-neumann)

## Les bus

Entre la mémoire et les périphériques, une **unité d'échange** assure le dialogue grâce à des **bus** : des ensembles de fils conducteurs parallèles qui véhiculent des bits. On distingue trois bus :

| Bus | Sens | Rôle |
| --- | --- | --- |
| **Bus de données** | bidirectionnel | transporte les données entre le processeur, la mémoire et les périphériques |
| **Bus d'adresses** | unidirectionnel | transporte les adresses mémoire, du processeur vers les autres organes |
| **Bus de commande** | bidirectionnel | transporte les ordres et les signaux de synchronisation de l'unité de commande |

![Les trois bus (figure 2.2)](illus:bus-systeme)

## La carte mère

Tous ces composants sont assemblés sur une **carte mère** (*motherboard*) : un circuit imprimé muni de connecteurs (*slots*) pour le processeur, la mémoire et les cartes d'extension. La **ROM** de la carte mère contient le **BIOS**, programme qui gère la configuration de base du matériel et fait le lien avec le système d'exploitation. Ses réglages sont conservés grâce au **CMOS**, alimenté par une pile.

![Une carte mère annotée (figure 2.3)](figure:carte-mere)`,
          recap: `- Un ordinateur **lit**, **traite** et **stocke** de l'information, codée en **bits** (0 ou 1).
- Deux couches : **matérielle** (hardware) et **logicielle** (software).
- Modèle de **von Neumann** : **processeur** (unité de commande + UAL), **mémoire centrale**, **périphériques**.
- Trois **bus** : données (bidirectionnel), adresses (unidirectionnel), commande (bidirectionnel).`,
          definitions: [
            { term: "Bit", definition: "Binary digit : la plus petite information représentable, 0 ou 1, traduite par la présence ou l'absence d'une tension." },
            { term: "Hardware", definition: "La couche matérielle : l'ensemble des composants physiques de l'ordinateur." },
            { term: "Software", definition: "La couche logicielle : l'ensemble des programmes qui font fonctionner le matériel." },
            { term: "UAL", definition: "Unité arithmétique et logique : la partie du processeur qui calcule et compare." },
            { term: "Bus", definition: "Ensemble de fils conducteurs parallèles qui véhiculent des bits entre les composants." },
          ],
          examples: `**Un restaurant.** Le chef (l'**unité de commande**) lit la commande et répartit le travail ; le cuisinier (l'**UAL**) prépare ; le garde-manger (la **mémoire**) contient les ingrédients et les recettes ; les serveurs (les **bus**) transportent tout entre la cuisine et la salle, où se trouvent les clients (les **périphériques**).`,
          pitfalls: `- **Croire que l'ordinateur comprend autre chose que des bits.** Texte, image, son : tout est codé en 0 et en 1.
- **Inverser les sens des bus.** Seul le bus d'adresses est à sens unique : c'est le processeur qui désigne les cases mémoire.
- **Penser que la ROM s'efface à l'extinction.** C'est la RAM qui est volatile ; la ROM conserve le BIOS.`,
          check: [
            one("c-couches-1", "Quelles sont les deux couches d'un ordinateur ?", "La couche matérielle et la couche logicielle", ["Le processeur et la mémoire", "Le clavier et l'écran", "La RAM et la ROM"], "Hardware et software."),
            one("c-couches-2", "Quel bus est unidirectionnel ?", "Le bus d'adresses", ["Le bus de données", "Le bus de commande", "Aucun"], "Les adresses vont du processeur vers la mémoire et les périphériques."),
            tf("c-couches-3", "L'UAL réalise les calculs et les comparaisons.", true, "C'est l'unité arithmétique et logique du processeur."),
          ],
          exercises: [
            ex(
              "ex-couches-1",
              "classement",
              "facile",
              "Matériel ou logiciel ?",
              "Distinguer la couche matérielle de la couche logicielle.",
              `Classez dans la couche **matérielle** ou **logicielle** : processeur, Windows, barrette de RAM, traitement de texte, carte mère, interpréteur de commandes, disque dur, navigateur web.`,
              `- **Matérielle** : processeur, barrette de RAM, carte mère, disque dur.
- **Logicielle** : Windows (système d'exploitation), interpréteur de commandes (utilitaire), traitement de texte et navigateur web (logiciels d'application).`,
            ),
          ],
        },
        {
          slug: MEMOIRE,
          title: "La mémoire centrale",
          summary: "RAM et ROM, mots mémoire et adresses, et les unités de mesure : octet, Ko, Mo, Go, To.",
          objectives: [
            "Distinguer RAM et ROM",
            "Comprendre la notion de mot mémoire et d'adresse",
            "Convertir des tailles entre octets, Ko, Mo, Go et To",
          ],
          durationMinutes: 14,
          sourcePages: "ASD1 16-18",
          body: `La **mémoire centrale** (MC), aussi appelée mémoire principale ou **mémoire vive**, est une mémoire à accès aléatoire : la **RAM** (*Random Access Memory*).

## RAM et ROM

| | RAM | ROM |
| --- | --- | --- |
| Nom | Random Access Memory, mémoire vive | Read Only Memory, mémoire morte |
| Contenu | les programmes en cours d'exécution, le noyau du système, les données en cours de traitement | des informations programmées à la fabrication : le **BIOS**, le **POST** (test au démarrage) |
| Volatilité | **volatile** : tout s'efface à la mise hors tension | **non volatile** : le contenu reste |
| Écriture | lecture et écriture | lecture seule |

Il existe deux types de RAM : la **DRAM** (mémoire dynamique, la RAM classique) et la **SRAM** (mémoire statique, très rapide, utilisée comme **mémoire cache** pour accélérer les processeurs). La mémoire centrale se présente sous forme de **barrettes** fixées sur la carte mère.

![Deux barrettes de mémoire vive](photo:memoire-vive)

Comme la RAM est volatile et coûteuse, on utilise aussi des **mémoires de masse** (ou secondaires) : disque dur, clé USB… Elles conservent les informations longtemps et à faible coût.

## Mots mémoire et adresses

La mémoire est un ensemble de **cellules**, appelées **mots mémoire**. Chaque mot est repéré par un **numéro**, son **adresse**, et possède un **contenu** (une instruction ou une donnée). Un mot mémoire peut faire 16, 32, 64 bits ou plus.

![La mémoire : des mots repérés par leur adresse](illus:memoire-mots)

L'information est stockée en bits, regroupés **par huit** : un groupe de 8 bits forme un **octet** (*byte* en anglais).

## Les unités de mesure

- 1 octet = 2³ bits = **8 bits**. Un octet peut prendre les valeurs de **0 à 255** (2⁸ = 256 valeurs).
- 1 Ko (kilooctet) = 1 024 octets = **2¹⁰** octets.
- 1 Mo (mégaoctet) = 1 024 Ko = 2²⁰ octets.
- 1 Go (gigaoctet) = 1 024 Mo = 2³⁰ octets.
- 1 To (téraoctet) = 1 024 Go = **2⁴⁰** octets.

Il faut log₂(N) bits pour donner une adresse à N mots. Par exemple, une mémoire de **256 mots** demande log₂(256) = log₂(2⁸) = **8 bits** d'adresse. Avec **32 bits** d'adressage, on peut désigner **2³²** mots différents.

Le temps nécessaire pour lire ou écrire un mot est le **temps d'accès** : de la nanoseconde (10⁻⁹ s) à la microseconde (10⁻⁶ s).

:::info
Deux registres font le lien avec la mémoire : le **registre d'adresse mémoire**, qui contient l'adresse du mot à lire ou à écrire, et le **registre d'information mémoire**, qui reçoit le mot lu ou à écrire.
:::

:::complement
**1 000 ou 1 024 ?** Dans le système international, kilo veut dire 1 000. Les informaticiens utilisent souvent 1 024 = 2¹⁰, la puissance de 2 la plus proche. Une norme distingue désormais le **Kio** (kibioctet, 1 024 octets) du **ko** (1 000 octets). Ce cours suit la convention du support : 1 Ko = 1 024 octets.
:::`,
          recap: `- La **RAM** est volatile (programmes et données en cours) ; la **ROM** est en lecture seule et non volatile (BIOS).
- La mémoire est un ensemble de **mots**, chacun repéré par une **adresse**.
- 1 octet = 8 bits (0 à 255) ; 1 Ko = 1 024 octets = 2¹⁰ ; 1 To = 2⁴⁰ octets.
- N mots demandent **log₂(N)** bits d'adresse : 256 mots, 8 bits.`,
          definitions: [
            { term: "RAM", definition: "Random Access Memory : la mémoire vive, volatile, qui contient les programmes et les données en cours d'utilisation." },
            { term: "ROM", definition: "Read Only Memory : la mémoire morte, en lecture seule et non volatile. Elle contient notamment le BIOS." },
            { term: "Mot mémoire", definition: "Une cellule de la mémoire, repérée par son adresse, qui contient une instruction ou une donnée." },
            { term: "Octet", definition: "Un groupe de 8 bits. Il peut prendre 256 valeurs, de 0 à 255. En anglais : byte." },
            { term: "Temps d'accès", definition: "Le temps nécessaire pour lire ou écrire un mot mémoire, de l'ordre de la nanoseconde à la microseconde." },
          ],
          examples: `**Une rue et ses maisons.** Chaque maison (un mot mémoire) a un numéro (son adresse) et des habitants (son contenu). Pour livrer un colis, le facteur n'a besoin que du numéro. Avec 3 chiffres, on numérote 1 000 maisons ; avec 8 bits, on numérote 2⁸ = 256 mots.`,
          pitfalls: `- **Confondre l'adresse et le contenu d'un mot.** L'adresse dit *où* ; le contenu dit *quoi*.
- **Oublier d'enregistrer.** Ce qui n'est qu'en RAM disparaît à l'extinction.
- **Mélanger bit et octet.** Un octet contient 8 bits : 16 Mbit/s font 2 Mo/s.`,
          check: [
            one("c-memoire-1", "Combien de valeurs différentes un octet peut-il prendre ?", "256", ["8", "255", "1 024"], "2⁸ = 256 valeurs, de 0 à 255."),
            one("c-memoire-2", "Combien de bits d'adresse faut-il pour 256 mots mémoire ?", "8", ["16", "32", "256"], "log₂(256) = 8."),
            tf("c-memoire-3", "Le contenu de la RAM est perdu à la mise hors tension.", true, "La RAM est volatile."),
          ],
          exercises: [
            ex(
              "ex-memoire-1",
              "comprehension",
              "moyen",
              "Calculer avec les puissances de 2",
              "Manipuler les unités de mesure et les tailles d'adresse.",
              `1. Combien d'octets dans 4 Ko ?
2. Combien de Ko dans 2 Mo ?
3. Combien de bits d'adresse faut-il pour une mémoire de 1 024 mots ?
4. Combien de mots peut-on adresser avec 16 bits ?`,
              `1. 4 × 1 024 = **4 096 octets**.
2. 2 × 1 024 = **2 048 Ko**.
3. 1 024 = 2¹⁰ : il faut **10 bits**.
4. 2¹⁶ = **65 536 mots**.`,
            ),
            ex(
              "ex-memoire-2",
              "classement",
              "facile",
              "RAM ou ROM ?",
              "Distinguer les deux grands types de mémoire centrale.",
              `Pour chaque phrase, indiquez s'il s'agit de la RAM ou de la ROM :
1. Elle contient le BIOS.
2. Elle contient le document que vous êtes en train de taper.
3. Elle se vide quand on coupe le courant.
4. Son contenu est programmé à la fabrication.`,
              `1. **ROM** — 2. **RAM** — 3. **RAM** — 4. **ROM**.`,
            ),
          ],
        },
        {
          slug: UCT,
          title: "L'unité centrale de traitement",
          summary: "Les registres du processeur, l'horloge, et les étapes de l'exécution d'une instruction.",
          objectives: [
            "Nommer les registres du processeur et leur rôle",
            "Décrire les étapes d'exécution d'une instruction",
            "Expliquer le rôle de l'horloge",
          ],
          durationMinutes: 12,
          sourcePages: "ASD1 18-20",
          body: `L'unité centrale de traitement comprend l'**UAL**, l'**unité de commande**, et au minimum trois **registres** (de petites mémoires très rapides, internes au processeur) :

- le **registre de données** (RD), qui contient les données transitant entre l'unité centrale et l'extérieur ;
- l'**accumulateur** (Acc), qui contient les opérandes et les résultats des opérations de l'UAL ;
- le **registre d'état**, composé de bits indicateurs (*drapeaux* ou *flags*) sur le déroulement de l'opération en cours.

L'**UAL** contient les circuits qui réalisent les opérations **arithmétiques** (+, -, ×, /), **logiques** (négation, et, ou, ou exclusif) et le **décalage**.

## L'unité de commande, chef d'orchestre

L'unité de commande commande et gère tous les organes de l'ordinateur : elle contrôle les échanges et l'enchaînement des instructions. Elle comprend :

- le **registre instruction** (RI), qui contient l'instruction en cours d'exécution ;
- le **compteur ordinal** (CO), qui calcule l'adresse de la **prochaine instruction** à exécuter ;
- le **registre adresse** (RA) ;
- le **décodeur d'instructions**, qui analyse l'instruction du RI et met en œuvre l'UAL, l'unité d'échange ou la mémoire ;
- l'**horloge**, qui cadence le travail en lançant des « tops » à intervalles réguliers. Sa fréquence s'exprime en **hertz** : MHz ou **GHz**. Chaque top correspond à une micro-commande.

## L'exécution d'une instruction

![Le cycle d'exécution d'une instruction](illus:cycle-instruction)

1. Le programme et ses données sont d'abord **chargés en mémoire centrale**.
2. L'instruction dont l'adresse est pointée par le **CO** est chargée dans le **RI**. Le CO est **incrémenté** pour pointer sur l'instruction suivante, **sauf en cas de branchement** vers une instruction située plus haut ou plus bas.
3. L'unité de commande **décode** le contenu du RI : le **code opération** et les **champs adresse** des données.
4. Elle déclenche le traitement en envoyant des signaux : à l'**UAL** pour un calcul ou une comparaison, ou à l'**unité d'échange** pour une entrée/sortie. Le résultat peut être rangé en mémoire centrale.

Les instructions sont donc exécutées **une par une, séquentiellement** : c'est ce que vous retrouverez dans la notion de **séquence** en algorithmique.

![Un processeur sur une carte électronique](photo:carte-electronique)`,
          recap: `- Registres du processeur : **RD** (données), **Acc** (opérandes et résultats), **registre d'état** (drapeaux).
- Unité de commande : **RI** (instruction en cours), **CO** (adresse de la suivante), **RA**, **décodeur**, **horloge** (en GHz).
- Exécution : charger, **chercher** l'instruction (CO → RI), **décoder**, **exécuter** ; le CO est incrémenté sauf branchement.`,
          definitions: [
            { term: "Registre", definition: "Une petite mémoire très rapide, interne au processeur." },
            { term: "Compteur ordinal (CO)", definition: "Le registre qui contient l'adresse de la prochaine instruction à exécuter." },
            { term: "Registre instruction (RI)", definition: "Le registre qui contient l'instruction en cours d'exécution." },
            { term: "Horloge", definition: "Le circuit qui cadence le processeur par des tops réguliers. Sa fréquence s'exprime en MHz ou GHz." },
            { term: "Branchement", definition: "Un saut vers une instruction qui n'est pas la suivante : le CO n'est alors pas simplement incrémenté." },
          ],
          examples: `**Un processeur à 3 GHz** reçoit 3 milliards de tops d'horloge par seconde. Si une instruction simple demande quelques tops, il exécute des centaines de millions d'instructions par seconde, toujours une après l'autre selon le compteur ordinal.`,
          pitfalls: `- **Confondre le CO et le RI.** Le RI contient l'instruction *en cours* ; le CO contient l'*adresse* de la *suivante*.
- **Croire que les instructions s'exécutent dans n'importe quel ordre.** Elles suivent le CO, sauf branchement.
- **Penser que l'UAL décide.** Elle calcule ; c'est l'unité de commande qui organise.`,
          check: [
            one("c-uct-1", "Que contient le compteur ordinal ?", "L'adresse de la prochaine instruction à exécuter", ["L'instruction en cours", "Le résultat du dernier calcul", "La fréquence de l'horloge"], "Le CO pointe sur l'instruction suivante."),
            one("c-uct-2", "Dans quelle unité s'exprime la fréquence de l'horloge ?", "En hertz (MHz, GHz)", ["En octets", "En bits", "En secondes"], "Un processeur à 3 GHz reçoit 3 milliards de tops par seconde."),
            tf("c-uct-3", "En cas de branchement, le CO n'est pas simplement incrémenté.", true, "Il reçoit l'adresse de l'instruction vers laquelle on saute."),
          ],
          exercises: [
            ex(
              "ex-uct-1",
              "comprehension",
              "moyen",
              "Remettre les étapes dans l'ordre",
              "Décrire le cycle d'exécution d'une instruction.",
              `Remettez dans l'ordre : décoder le code opération ; charger le programme en mémoire centrale ; envoyer les signaux à l'UAL ; charger dans le RI l'instruction pointée par le CO ; incrémenter le CO.`,
              `1. Charger le programme en mémoire centrale.
2. Charger dans le RI l'instruction pointée par le CO.
3. Incrémenter le CO (sauf branchement).
4. Décoder le code opération.
5. Envoyer les signaux à l'UAL (ou à l'unité d'échange).`,
            ),
          ],
        },
      ],
    },
    {
      slug: "echanges-et-logiciels",
      title: "Échanges, périphériques et logiciels",
      description: "L'unité d'échange, les périphériques et la couche logicielle.",
      lessons: [
        {
          slug: LOGICIEL,
          title: "Périphériques et couche logicielle",
          summary: "Le DMA, les périphériques de communication et de stockage, et les trois familles de logiciels.",
          objectives: [
            "Expliquer le rôle de l'unité d'échange et du DMA",
            "Classer les périphériques d'entrée, de sortie et de stockage",
            "Distinguer système d'exploitation, utilitaires et logiciels d'application",
          ],
          durationMinutes: 16,
          sourcePages: "ASD1 20-22",
          body: `## L'unité d'échange

L'**unité d'échange** transfère l'information entre l'unité centrale et les périphériques. Trois dispositifs sont mis en œuvre : le **DMA**, les **bus** et le **canal d'entrée/sortie**.

Le **DMA** (*Direct Memory Access*) comprend un registre d'adresse, un registre de comptage, un registre de commande, une mémoire tampon et un processeur. Pour un transfert, le processeur lui indique l'adresse de rangement de la première information, le périphérique concerné, le sens du transfert et le nombre d'informations. Le DMA transfère alors les données en ajoutant 1 à l'adresse et en retirant 1 au compteur, puis **signale la fin du transfert** au processeur, qui a pu travailler entre-temps.

## Les périphériques

**Pour communiquer**, on distingue :

- les **périphériques réseau** : modems, cartes son, vidéo ou graphiques intégrées à la carte mère ;
- les **périphériques d'entrée/sortie** :
  - d'**entrée** : clavier, souris, scanner, microphone, lecteur de codes-barres, capteurs ;
  - de **sortie** : écran, imprimante, haut-parleurs, table traçante ;
  - **mixtes** : modem, webcam, lecteur-graveur de CD et DVD.

**Pour stocker**, la mémoire centrale étant chère et volatile, on utilise des mémoires secondaires :

- le **disque dur** : des plateaux métalliques recouverts d'un revêtement magnétique, qui tournent à vitesse constante. Des têtes de lecture/écriture se déplacent et écrivent les bits sur des **pistes concentriques**. Ses caractéristiques : vitesse de transfert, vitesse de rotation, capacité ;
- les **supports optiques** : CD, DVD, Blu-ray ;
- la **clé USB**, à mémoire flash.

![La structure physique d'un disque dur (figure 2.5)](illus:disque-dur)

:::info
Stocker de l'information hors de la mémoire centrale suppose de manipuler des **fichiers**. C'est le **système d'exploitation** qui fournit les opérations (les *appels système*) pour les créer, les détruire, les écrire ou les modifier.
:::

## La couche logicielle

Elle regroupe tous les programmes de l'ordinateur, en trois familles.

![Le système d'exploitation et ses couches](illus:systeme-exploitation)

**1. Le système d'exploitation** (*OS, Operating System*) gère l'ordinateur et fait le lien entre le matériel et les applications. Il comprend :

- le **noyau** (*kernel*), chargé au démarrage : il gère le processeur, la mémoire, les travaux, les ressources partagées, les entrées/sorties et le réseau ;
- les **logiciels de base** : interfaces graphiques, éditeurs de textes, **compilateurs**, assembleurs, interpréteurs, éditeurs de liens.

Il offre deux interfaces : l'**API** (entre l'ordinateur et les applications) et l'**IHM** (interface homme-machine, avec l'utilisateur). Ses quatre parties essentielles : **la gestion des programmes, les entrées/sorties, la gestion de la mémoire et le système de fichiers**.

**2. Les utilitaires** : les services de base, comme l'interface graphique, l'interpréteur de commandes ou le gestionnaire d'impression.

**3. Les logiciels d'application** : bureautique (traitement de texte, tableur), comptabilité, navigation Internet, jeux vidéo, **gestion de bases de données** (Oracle, Access, MySQL…), conception assistée par ordinateur (CAO).

| Système | Éditeur | Remarques |
| --- | --- | --- |
| Windows | Microsoft | issu de MS-DOS ; système de fichiers NTFS |
| macOS | Apple | système de fichiers HFS Plus, puis APFS |
| GNU/Linux | communauté | noyau Linux (1991) ; distributions Ubuntu, Debian, Fedora ; fichiers ext3, ext4 |
| Android, iOS | Google, Apple | pour smartphones et tablettes |

:::miseajour
Le support s'arrête à Windows 10. Windows 11 est sorti en 2021, et le support de Windows 10 a pris fin en octobre 2025. Sur macOS, le système de fichiers APFS a remplacé HFS Plus depuis 2017.
:::`,
          recap: `- L'**unité d'échange** (DMA, bus, canal d'E/S) transfère les données sans occuper le processeur.
- Périphériques **d'entrée**, **de sortie**, **mixtes**, et **de stockage** (disque dur, supports optiques, clé USB).
- Le **système d'exploitation** = **noyau** + logiciels de base ; il gère programmes, E/S, mémoire et fichiers.
- Trois familles de logiciels : **système d'exploitation**, **utilitaires**, **logiciels d'application**.`,
          definitions: [
            { term: "DMA", definition: "Direct Memory Access : le dispositif qui transfère des données entre la mémoire et un périphérique sans mobiliser le processeur." },
            { term: "Périphérique", definition: "Un matériel spécialisé qui permet de communiquer avec l'extérieur ou de stocker l'information." },
            { term: "Système d'exploitation", definition: "L'ensemble de programmes qui gère l'ordinateur et fait le lien entre le matériel et les applications." },
            { term: "Noyau (kernel)", definition: "La partie du système d'exploitation chargée au démarrage, qui gère processeur, mémoire, E/S et ressources." },
            { term: "API et IHM", definition: "Les deux interfaces du système : avec les applications (API) et avec l'utilisateur (interface homme-machine)." },
          ],
          examples: `**Copier un film sur une clé USB.** Le système d'exploitation crée le fichier (appel système), le DMA transfère les données de la mémoire vers la clé, et pendant ce temps le processeur reste disponible : vous pouvez continuer à travailler.`,
          pitfalls: `- **Classer la webcam en simple entrée.** Le support la range parmi les périphériques mixtes (entrée et sortie).
- **Confondre système d'exploitation et logiciel d'application.** Windows gère la machine ; un traitement de texte s'exécute grâce à lui.
- **Croire que le compilateur est une application comme une autre.** C'est un logiciel de base du système de programmation : vous l'utiliserez pour traduire vos programmes C.`,
          check: [
            one("c-logiciel-1", "Lequel de ces périphériques est un périphérique d'entrée ?", "Le scanner", ["L'imprimante", "L'écran", "Les haut-parleurs"], "Le scanner fait entrer une image dans l'ordinateur."),
            one("c-logiciel-2", "Quelle partie du système d'exploitation est chargée au démarrage et gère la mémoire et le processeur ?", "Le noyau", ["L'interpréteur de commandes", "Le compilateur", "Le navigateur"], "Le noyau (kernel) est le cœur du système."),
            tf("c-logiciel-3", "Un SGBD comme MySQL est un logiciel d'application.", true, "Le support le classe parmi les logiciels d'application."),
          ],
          exercises: [
            ex(
              "ex-logiciel-1",
              "classement",
              "facile",
              "Classer les périphériques",
              "Distinguer les périphériques d'entrée, de sortie, mixtes et de stockage.",
              `Classez : clavier, imprimante, webcam, disque dur, microphone, écran, clé USB, lecteur de codes-barres, table traçante.`,
              `- **Entrée** : clavier, microphone, lecteur de codes-barres.
- **Sortie** : imprimante, écran, table traçante.
- **Mixte** : webcam.
- **Stockage** : disque dur, clé USB.`,
            ),
            ex(
              "ex-logiciel-2",
              "classement",
              "moyen",
              "Les trois familles de logiciels",
              "Distinguer système d'exploitation, utilitaires et logiciels d'application.",
              `Classez : Linux, un tableur, l'interpréteur de commandes, un gestionnaire d'impression, MySQL, Android, un jeu vidéo.`,
              `- **Systèmes d'exploitation** : Linux, Android.
- **Utilitaires** : l'interpréteur de commandes, le gestionnaire d'impression.
- **Logiciels d'application** : le tableur, MySQL (gestion de bases de données), le jeu vidéo.`,
            ),
          ],
        },
      ],
    },
  ],
  quiz: practiceQuiz("notions-preliminaires-ordinateur", "L'ordinateur : notions préliminaires", [
    at(COUCHES, "facile")(one("m2-q1", "Que désigne le mot hardware ?", "La couche matérielle", ["La couche logicielle", "Le système d'exploitation", "Un langage de programmation"], "Hardware : les composants physiques.")),
    at(COUCHES, "moyen")(one("m2-q2", "Quelles sont les deux unités du processeur ?", "L'unité de commande et l'UAL", ["La RAM et la ROM", "Le BIOS et le POST", "Le bus et le DMA"], "L'unité de commande organise, l'UAL calcule.")),
    at(MEMOIRE, "facile")(one("m2-q3", "1 Ko vaut, selon la convention du support :", "1 024 octets", ["1 000 bits", "8 octets", "1 024 bits"], "1 Ko = 2¹⁰ = 1 024 octets.")),
    at(MEMOIRE, "moyen")(one("m2-q4", "Quelle mémoire contient le BIOS ?", "La ROM", ["La RAM", "Le disque dur", "La mémoire cache"], "Le BIOS est enregistré dans la ROM de la carte mère.")),
    at(UCT, "moyen")(one("m2-q5", "Quel registre contient l'instruction en cours d'exécution ?", "Le registre instruction (RI)", ["Le compteur ordinal (CO)", "L'accumulateur", "Le registre d'état"], "Le RI contient l'instruction en cours ; le CO, l'adresse de la suivante.")),
    at(LOGICIEL, "facile")(one("m2-q6", "Qu'est-ce que le DMA ?", "Un dispositif d'accès direct à la mémoire pour les transferts", ["Un type de disque dur", "Un langage", "Une mémoire morte"], "Direct Memory Access.")),
    at(LOGICIEL, "moyen")(many("m2-q7", "Quelles sont les parties essentielles d'un système d'exploitation ?", ["La gestion de la mémoire", "Le système de fichiers", "Les entrées/sorties"], ["Le traitement de texte", "Le tableur"], "Gestion des programmes, entrées/sorties, mémoire et système de fichiers.")),
  ]),
  exam: moduleExam("notions-preliminaires-ordinateur", "L'ordinateur : notions préliminaires", 2, [
    at(COUCHES, "facile")(one("m2-e1", "Comment l'ordinateur représente-t-il l'information ?", "Sous forme de bits, 0 ou 1", ["Sous forme de lettres", "Sous forme décimale", "Sous forme d'images"], "Le bit est l'information minimale.")),
    at(COUCHES, "moyen")(one("m2-e2", "Quel bus transporte les ordres et les signaux de synchronisation ?", "Le bus de commande", ["Le bus d'adresses", "Le bus de données", "Le bus USB"], "Le bus de commande relie l'unité de commande aux autres organes.")),
    at(COUCHES, "facile")(tf("m2-e3", "Dans le modèle de von Neumann, programmes et données sont rangés en mémoire centrale.", true, "C'est l'idée clé de cette architecture.")),
    at(MEMOIRE, "moyen")(one("m2-e4", "Une mémoire de 1 024 mots demande des adresses de :", "10 bits", ["8 bits", "16 bits", "1 024 bits"], "1 024 = 2¹⁰.")),
    at(MEMOIRE, "difficile")(one("m2-e5", "Combien d'octets contient 1 To ?", "2⁴⁰ octets", ["2¹⁰ octets", "2²⁰ octets", "2³⁰ octets"], "1 To = 1 024⁴ octets = 2⁴⁰.")),
    at(MEMOIRE, "moyen")(one("m2-e6", "Quelle mémoire sert de mémoire cache pour accélérer le processeur ?", "La SRAM", ["La DRAM", "La ROM", "Le disque dur"], "La mémoire vive statique, très rapide.")),
    at(UCT, "moyen")(one("m2-e7", "Que fait le décodeur d'instructions ?", "Il analyse l'instruction du RI et met en œuvre l'UAL, l'unité d'échange ou la mémoire", ["Il stocke les données", "Il cadence le processeur", "Il affiche le résultat"], "Il décode le code opération et les adresses.")),
    at(UCT, "difficile")(one("m2-e8", "Après le chargement d'une instruction dans le RI, que devient le CO, sauf branchement ?", "Il est incrémenté pour pointer sur l'instruction suivante", ["Il est remis à zéro", "Il reçoit le résultat du calcul", "Il ne change pas"], "Les instructions s'exécutent séquentiellement.")),
    at(LOGICIEL, "facile")(one("m2-e9", "Lequel de ces périphériques est mixte (entrée et sortie) ?", "La webcam", ["Le clavier", "L'écran", "La souris"], "Le support classe le modem, la webcam et les lecteurs-graveurs parmi les périphériques mixtes.")),
    at(LOGICIEL, "moyen")(one("m2-e10", "Quelle interface relie le système d'exploitation aux applications ?", "L'API", ["L'IHM", "Le BIOS", "Le DMA"], "L'IHM est l'interface avec l'utilisateur.")),
    at(LOGICIEL, "moyen")(one("m2-e11", "Sur un disque dur, comment les bits sont-ils écrits ?", "Sur des pistes concentriques de plateaux magnétiques", ["Dans des barrettes de mémoire", "Sur un ruban perforé", "Dans des registres"], "Les têtes de lecture/écriture écrivent les bits en série sur des pistes.")),
  ]),
};
