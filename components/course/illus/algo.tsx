import type { ReactElement } from "react";
import {
  Arrow, BAD, Box, Diamond, Dot, EndTriangle, GOOD, L, Para, PathArrow, Rect, SOFT, SOLID, SURFACE, Svg, T, TINT, Tag, Terminal, WARM, WARM_TINT,
} from "./primitives";

/** Algorithmique et programmation en C (chapitres 3 à 7 du polycopié). */
export const algoDrawings: Record<string, () => ReactElement> = {
  "recette-algorithme": () => (
    <Svg h={220}>
      <Box x={14} y={30} w={170} h={150} r={14} c={SOFT} />
      <T x={99} y={52} b s={13.5} c="fill-highlight">Environnement</T>
      {["œufs, farine, sucre", "lait, beurre", "bol, fouet, louche", "poêle, feu"].map((t, i) => (
        <T key={t} x={99} y={80 + i * 22} s={12.5}>{t}</T>
      ))}
      <Arrow x1={188} y1={105} x2={222} y2={105} anim />
      <Box x={224} y={45} w={120} h={120} r={12} c={SOLID} />
      <T x={284} y={92} b c="fill-primary-foreground">Recette</T>
      <T x={284} y={112} s={12} c="fill-primary-foreground">(l&apos;algorithme)</T>
      <T x={284} y={132} s={12} c="fill-primary-foreground">9 actions</T>
      <Arrow x1={346} y1={105} x2={380} y2={105} anim />
      <circle cx={426} cy={105} r={40} className={WARM_TINT} strokeWidth={1.5} />
      <circle cx={426} cy={105} r={26} className="fill-warning/40 stroke-warning" strokeWidth={1.5} />
      <T x={426} y={160} b s={13}>Résultat</T>
      <T x={426} y={176} s={12} c="fill-muted-foreground">des crêpes</T>
      <T x={240} y={210} s={12} c="fill-muted-foreground">Les objets (données) d&apos;un côté, les actions qui les transforment de l&apos;autre.</T>
    </Svg>
  ),
  riviere: () => (
    <Svg h={230}>
      <rect x={160} y={20} width={160} height={180} className="fill-primary/15" />
      <path d="M160 60 q20 10 40 0 t40 0 t40 0 t40 0 M160 120 q20 10 40 0 t40 0 t40 0 t40 0 M160 170 q20 10 40 0 t40 0 t40 0 t40 0" className="fill-none stroke-primary/40" strokeWidth={1.5} />
      <Box x={14} y={20} w={146} h={180} r={0} c="fill-success/10 stroke-success/40" />
      <Box x={320} y={20} w={146} h={180} r={0} c="fill-success/10 stroke-success/40" />
      <T x={87} y={42} b s={13.5}>Rive 1</T>
      <T x={393} y={42} b s={13.5}>Rive 2</T>
      <g className="anim-float">
        <path d="M190 110h100l-14 22h-72Z" className="fill-warning/60 stroke-warning" strokeWidth={1.5} />
        <T x={240} y={104} s={12} b>barque (2 places)</T>
      </g>
      {[
        ["Berger", 60],
        ["Loup", 92],
        ["Chèvre", 124],
        ["Chou", 156],
      ].map(([who, y]) => (
        <g key={who as string}>
          <Dot x={44} y={(y as number) - 4} r={7} c={who === "Chèvre" ? WARM : who === "Chou" ? "fill-success stroke-success" : SOLID} />
          <T x={58} y={y as number} a="start" s={13}>{who}</T>
        </g>
      ))}
      <T x={240} y={222} s={12} c="fill-muted-foreground">Ni la chèvre seule avec le chou, ni le loup seul avec la chèvre.</T>
    </Svg>
  ),
  "structure-algorithme": () => (
    <Svg h={250}>
      <Box x={20} y={20} w={440} h={56} r={10} c={TINT} />
      <T x={40} y={44} a="start" b mono s={14}>Algorithme Somme ;</T>
      <T x={40} y={64} a="start" s={12} c="fill-muted-foreground">En-tête : le mot Algorithme et le nom (identificateur)</T>
      <Box x={20} y={86} w={440} h={64} r={10} c={WARM_TINT} />
      <T x={40} y={108} a="start" b mono s={14}>Const … ; Type … ; Var a, b, s : entier ;</T>
      <T x={40} y={130} a="start" s={12} c="fill-muted-foreground">Partie déclarative : constantes, types, variables, sous-programmes</T>
      <Box x={20} y={160} w={440} h={74} r={10} c={SURFACE} />
      <T x={40} y={182} a="start" b mono s={14}>Début</T>
      <T x={60} y={200} a="start" mono s={13}>instructions ;</T>
      <T x={40} y={218} a="start" b mono s={14}>Fin.</T>
      <T x={300} y={200} s={12} c="fill-muted-foreground">Corps : les instructions exécutables</T>
    </Svg>
  ),
  identificateur: () => (
    <Svg h={276}>
      <T x={240} y={20} b s={13.5}>Règle d&apos;écriture d&apos;un identificateur</T>
      <g transform="translate(0 24)">
      <Arrow x1={20} y1={110} x2={70} y2={110} />
      <Box x={72} y={94} w={84} h={32} r={16} c={WARM} />
      <T x={114} y={115} b c="fill-highlight-foreground">Lettre</T>
      <Arrow x1={158} y1={110} x2={440} y2={110} />
      <PathArrow points={[[190, 110], [190, 64], [230, 64]]} />
      <Box x={232} y={50} w={80} h={30} r={15} />
      <T x={272} y={70} s={13}>Lettre</T>
      <PathArrow points={[[314, 64], [370, 64], [370, 104]]} />
      <PathArrow points={[[190, 110], [190, 160], [230, 160]]} />
      <Box x={232} y={146} w={80} h={30} r={15} />
      <T x={272} y={166} s={13}>Chiffre</T>
      <PathArrow points={[[314, 160], [370, 160], [370, 116]]} />
      <PathArrow points={[[190, 160], [190, 208], [230, 208]]} />
      <Box x={232} y={194} w={80} h={30} r={15} />
      <T x={272} y={214} s={13} mono b>_</T>
      <PathArrow points={[[314, 208], [400, 208], [400, 116]]} />
      <PathArrow points={[[400, 110], [400, 30], [170, 30], [170, 104]]} c="foreground" dash />
      <T x={285} y={44} s={11} c="fill-muted-foreground">autant de fois qu&apos;on veut</T>
      <Tag x={20} y={226} w={210} c={GOOD}>a1 · val_1 · prix_total</Tag>
      <Tag x={250} y={226} w={210} c={BAD}>1a · a b · couleur-ciel</Tag>
      </g>
    </Svg>
  ),
  "types-instructions": () => (
    <Svg h={250}>
      <Tag x={190} y={10} w={100} c={SOLID}>Instructions</Tag>
      <L x1={240} y1={34} x2={120} y2={62} />
      <L x1={240} y1={34} x2={360} y2={62} />
      <Box x={40} y={62} w={160} h={30} r={8} c={TINT} />
      <T x={120} y={82} b s={13}>Séquentielles</T>
      <Box x={280} y={62} w={160} h={30} r={8} c={WARM_TINT} />
      <T x={360} y={82} b s={13}>Structures de contrôle</T>
      {[
        ["Lecture", "Lire"],
        ["Écriture", "Ecrire"],
        ["Affectation", "<- ou :="],
      ].map(([t, sub], i) => (
        <g key={t}>
          <L x1={120} y1={92} x2={50 + i * 70} y2={124} c="stroke-primary/60" />
          <T x={50 + i * 70} y={140} b s={12.5}>{t}</T>
          <T x={50 + i * 70} y={157} s={11.5} c="fill-muted-foreground" mono>{sub}</T>
        </g>
      ))}
      <L x1={360} y1={92} x2={310} y2={124} c="stroke-highlight/70" />
      <L x1={360} y1={92} x2={420} y2={124} c="stroke-highlight/70" />
      <T x={310} y={140} b s={12.5}>Conditionnelles</T>
      <T x={310} y={158} s={11.5} c="fill-muted-foreground">Si (simple, composée)</T>
      <T x={310} y={174} s={11.5} c="fill-muted-foreground">Cas (choix multiple)</T>
      <T x={420} y={140} b s={12.5}>Itératives</T>
      <T x={420} y={158} s={11.5} c="fill-muted-foreground">Pour … faire</T>
      <T x={420} y={174} s={11.5} c="fill-muted-foreground">Tant que … faire</T>
      <T x={420} y={190} s={11.5} c="fill-muted-foreground">Répéter … jusqu&apos;à</T>
      <T x={240} y={238} s={12} c="fill-muted-foreground">La figure 3.12 du support : toutes les instructions d&apos;un algorithme.</T>
    </Svg>
  ),
  "organigramme-symboles": () => (
    <Svg h={200}>
      <Terminal x={70} y={50} w={100} label="Début" />
      <T x={70} y={96} s={12} c="fill-muted-foreground">début, fin</T>
      <Para x={190} y={50} w={96} label="Lire(x)" />
      <T x={190} y={96} s={12} c="fill-muted-foreground">entrée / sortie</T>
      <Rect x={310} y={50} w={100} label="P ← P*N" />
      <T x={310} y={96} s={12} c="fill-muted-foreground">calcul</T>
      <Diamond x={420} y={50} w={96} h={56} label="N > 1 ?" />
      <T x={420} y={96} s={12} c="fill-muted-foreground">test (oui / non)</T>
      <EndTriangle x={150} y={124} />
      <circle cx={260} cy={146} r={22} className={SURFACE} strokeWidth={1.5} />
      <T x={260} y={151} s={12.5} b>Fin</T>
      <T x={205} y={190} s={12} c="fill-muted-foreground">deux façons de dessiner la fin</T>
      <Arrow x1={330} y1={146} x2={400} y2={146} />
      <T x={365} y={170} s={12} c="fill-muted-foreground">sens de lecture</T>
    </Svg>
  ),
  "organigramme-moyenne": () => (
    <Svg h={440}>
      <Terminal x={240} y={24} label="Début" />
      <Arrow x1={240} y1={40} x2={240} y2={60} />
      <Para x={240} y={76} w={190} label="Lire(moy1, moy2, moy3)" />
      <Arrow x1={240} y1={92} x2={240} y2={112} />
      <Rect x={240} y={128} w={240} label="moy ← (moy1+moy2+moy3)/3" />
      <Arrow x1={240} y1={144} x2={240} y2={164} />
      <Para x={240} y={180} w={190} label="Ecrire('Moyenne= ', moy)" />
      <Arrow x1={240} y1={196} x2={240} y2={214} />
      <Diamond x={240} y={248} w={140} h={64} label="moy ≥ 10 ?" />
      <PathArrow points={[[170, 248], [110, 248], [110, 290]]} c="success" />
      <T x={140} y={240} s={12} b c="fill-success">oui</T>
      <PathArrow points={[[310, 248], [366, 248], [366, 290]]} c="destructive" />
      <T x={340} y={240} s={12} b c="fill-destructive">non</T>
      <Para x={110} y={306} w={170} label="Ecrire('Etudiant admis')" c={GOOD} s={11} />
      <Para x={366} y={306} w={190} label="Ecrire('Etudiant ajourné')" c={BAD} s={11} />
      <PathArrow points={[[110, 322], [110, 352], [240, 352], [240, 368]]} c="foreground" />
      <PathArrow points={[[366, 322], [366, 352], [240, 352]]} c="foreground" />
      <EndTriangle x={240} y={370} />
      <T x={240} y={430} s={12} c="fill-muted-foreground">Figure 3.13 : la moyenne de trois notes, puis admis ou ajourné.</T>
    </Svg>
  ),
  "qualites-algorithme": () => (
    <Svg h={190}>
      {[
        ["Correction", "Il se termine et", "donne le bon résultat."],
        ["Complétude", "Il donne un résultat", "dans tous les cas."],
        ["Efficacité", "Il économise le temps", "et la mémoire."],
      ].map(([title, l1, l2], i) => (
        <g key={title}>
          <Box x={14 + i * 156} y={20} w={142} h={150} r={14} c={[TINT, WARM_TINT, GOOD][i]} />
          <circle cx={85 + i * 156} cy={58} r={20} className={[SOLID, WARM, "fill-success stroke-success"][i]} strokeWidth={1.5} />
          <T x={85 + i * 156} y={64} b s={16} c="fill-primary-foreground">{i + 1}</T>
          <T x={85 + i * 156} y={102} b>{title}</T>
          <T x={85 + i * 156} y={128} s={11.5}>{l1}</T>
          <T x={85 + i * 156} y={145} s={11.5}>{l2}</T>
        </g>
      ))}
    </Svg>
  ),
  "chaine-compilation": () => (
    <Svg h={250}>
      {[
        ["Problème", "+ données", SOFT],
        ["Algorithme", "pseudo-code", TINT],
        ["Programme", "source (.c)", SURFACE],
        ["Traducteur", "compilateur", SOLID],
        ["Code objet", "binaire (.o)", SURFACE],
        ["Édition", "des liens", WARM_TINT],
        ["Exécution", "→ résultat", "fill-success/15 stroke-success"],
      ].map(([a, b, c], i) => {
        const col = i % 4;
        const row = i < 4 ? 0 : 1;
        const x = row === 0 ? 14 + col * 118 : 72 + (i - 4) * 118;
        const y = row === 0 ? 40 : 150;
        return (
          <g key={a}>
            <Box x={x} y={y} w={96} h={56} r={10} c={c} />
            <T x={x + 48} y={y + 24} b s={13} c={c === SOLID ? "fill-primary-foreground" : "fill-foreground"}>{a}</T>
            <T x={x + 48} y={y + 42} s={11} c={c === SOLID ? "fill-primary-foreground" : "fill-muted-foreground"}>{b}</T>
          </g>
        );
      })}
      <Arrow x1={110} y1={68} x2={130} y2={68} />
      <T x={120} y={30} s={10.5} c="fill-highlight" b>analyse</T>
      <Arrow x1={228} y1={68} x2={248} y2={68} />
      <T x={238} y={30} s={10.5} c="fill-highlight" b>codage</T>
      <Arrow x1={346} y1={68} x2={366} y2={68} />
      <PathArrow points={[[414, 96], [414, 124], [120, 124], [120, 148]]} />
      <Arrow x1={168} y1={178} x2={188} y2={178} />
      <Arrow x1={286} y1={178} x2={306} y2={178} />
      <T x={256} y={232} s={11.5} c="fill-muted-foreground">L&apos;édition des liens assemble les fichiers objets et les bibliothèques en un exécutable.</T>
    </Svg>
  ),
  "compilateur-interpreteur": () => (
    <Svg h={250}>
      <T x={120} y={22} b c="fill-primary">Compilateur</T>
      <Box x={20} y={36} w={200} h={160} r={12} c={TINT} />
      <Box x={40} y={52} w={70} h={86} r={4} c={SURFACE} />
      {[0, 1, 2, 3, 4].map((i) => <L key={i} x1={48} y1={66 + i * 14} x2={102} y2={66 + i * 14} c="stroke-foreground/30" />)}
      <Arrow x1={114} y1={95} x2={140} y2={95} />
      <Box x={142} y={70} w={60} h={50} r={6} c={SOLID} />
      <T x={172} y={100} s={11} b c="fill-primary-foreground">.exe</T>
      <T x={120} y={160} s={12}>Traduit tout le programme,</T>
      <T x={120} y={178} s={12}>une fois, avant l&apos;exécution.</T>
      <T x={120} y={222} s={11.5} c="fill-muted-foreground">C, C++, Pascal, Fortran</T>
      <T x={360} y={22} b c="fill-highlight">Interpréteur</T>
      <Box x={260} y={36} w={200} h={160} r={12} c={WARM_TINT} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Box x={280} y={52 + i * 30} w={70} h={22} r={4} c={i === 1 ? WARM : SURFACE} />
          <Arrow x1={354} y1={63 + i * 30} x2={386} y2={63 + i * 30} c="highlight" />
          <T x={414} y={67 + i * 30} s={11} b>exécute</T>
        </g>
      ))}
      <T x={360} y={160} s={12}>Traduit et exécute</T>
      <T x={360} y={178} s={12}>instruction par instruction.</T>
      <T x={360} y={222} s={11.5} c="fill-muted-foreground">Basic, Lisp, Ruby, Python</T>
    </Svg>
  ),
  "structure-programme-c": () => (
    <Svg h={300}>
      {[
        ["#include <stdio.h>", "Directives au préprocesseur", "fill-[hsl(var(--code-pre))]"],
        ["#define PI 3.14159", "", "fill-[hsl(var(--code-pre))]"],
        ["int main()", "main : le point de départ", "fill-[hsl(var(--code-kw))]"],
        ["{", "", "fill-ink-foreground"],
        ["    float rayon;", "Déclarations des variables", "fill-[hsl(var(--code-type))]"],
        ["    scanf(\"%f\", &rayon);", "Instructions, terminées par ;", "fill-ink-foreground"],
        ["    printf(\"%f\", PI*rayon*rayon);", "", "fill-ink-foreground"],
        ["    return 0;", "Valeur renvoyée au système", "fill-[hsl(var(--code-num))]"],
        ["}", "", "fill-ink-foreground"],
      ].map(([code, note, c], i) => (
        <g key={i}>
          {i === 0 && <Box x={8} y={10} w={270} h={262} r={10} c="fill-ink stroke-ink-soft" />}
          <T x={22} y={34 + i * 28} a="start" mono s={12} c={c}>{code}</T>
          {note && (
            <>
              <L x1={282} y1={30 + i * 28} x2={294} y2={30 + i * 28} c="stroke-highlight" />
              <T x={298} y={34 + i * 28} a="start" s={11.5} b c="fill-highlight">{note}</T>
            </>
          )}
        </g>
      ))}
    </Svg>
  ),
  "variable-memoire": () => (
    <Svg h={220}>
      <T x={240} y={22} b s={13.5}>Une variable = un nom, un type, une case mémoire, une valeur</T>
      {[
        ["i", "int", "12", "4 octets"],
        ["x", "float", "3.5", "4 octets"],
        ["c", "char", "'A'", "1 octet"],
        ["PI", "constante", "3.1415", "aucune case"],
      ].map(([name, type, value, size], i) => (
        <g key={name}>
          <T x={60 + i * 116} y={60} b s={16} mono>{name}</T>
          <T x={60 + i * 116} y={78} s={12} c="fill-muted-foreground">{type}</T>
          <Box x={14 + i * 116} y={90} w={92} h={56} r={8} c={i === 3 ? `${SOFT}` : i === 0 ? WARM_TINT : TINT} dash={i === 3} />
          <T x={60 + i * 116} y={124} b s={16} mono>{value}</T>
          <T x={60 + i * 116} y={168} s={12} c="fill-muted-foreground">{size}</T>
        </g>
      ))}
      <T x={240} y={206} s={12} c="fill-muted-foreground">Une constante définie par #define est remplacée par sa valeur avant la compilation.</T>
    </Svg>
  ),
  "types-c": () => (
    <Svg h={260}>
      <T x={240} y={20} b s={13.5}>Taille en mémoire des types de base (compilateur Dev-C++)</T>
      {[
        ["char", 1, "un caractère, code ASCII"],
        ["short int", 2, "−32 768 à 32 767"],
        ["int", 4, "−2 147 483 648 à 2 147 483 647"],
        ["long int", 4, "comme int sur Dev-C++"],
        ["float", 4, "3,4·10⁻³⁸ à 3,4·10³⁸"],
        ["double", 8, "1,79·10⁻³⁰⁸ à 1,79·10³⁰⁸"],
        ["long double", 10, "3,4·10⁻⁴⁹³² à 3,4·10⁴⁹³²"],
      ].map(([name, bytes, range], i) => (
        <g key={name as string}>
          <T x={100} y={50 + i * 30} a="end" b mono s={13}>{name}</T>
          {Array.from({ length: bytes as number }, (_, k) => (
            <rect key={k} x={110 + k * 17} y={38 + i * 30} width={15} height={17} rx={2} className={i < 4 ? "fill-primary/70" : "fill-highlight/70"} />
          ))}
          <T x={110 + (bytes as number) * 17 + 8} y={51 + i * 30} a="start" s={11.5} c="fill-muted-foreground">{bytes} o · {range}</T>
        </g>
      ))}
      <T x={240} y={254} s={11.5} c="fill-muted-foreground">Chaque carré représente un octet (8 bits). sizeof(type) donne cette taille.</T>
    </Svg>
  ),
  "priorite-operateurs": () => (
    <Svg h={230}>
      <T x={240} y={22} b s={13.5}>3 + 5 * 3 vaut 18, pas 24</T>
      <Box x={150} y={40} w={180} h={40} r={8} c={SURFACE} />
      <T x={240} y={66} mono b s={18}>3 + 5 * 3</T>
      <path d="M230 84 v14 h48 v-14" className="fill-none stroke-highlight" strokeWidth={2} />
      <T x={254} y={116} b c="fill-highlight" mono>15</T>
      <T x={330} y={116} a="start" s={12} c="fill-highlight">1. la multiplication d&apos;abord</T>
      <path d="M166 84 v44 h112 v-10" className="fill-none stroke-primary" strokeWidth={2} />
      <T x={222} y={152} b c="fill-primary" mono>18</T>
      <T x={330} y={152} a="start" s={12} c="fill-primary">2. puis l&apos;addition</T>
      {[
        ["1", "− unaire"],
        ["2", "*  /  %"],
        ["3", "+  −"],
      ].map(([n, ops], i) => (
        <g key={n}>
          <Box x={40 + i * 140} y={176} w={124} h={36} r={8} c={i === 0 ? WARM_TINT : TINT} />
          <T x={62 + i * 140} y={199} b c="fill-primary">{n}</T>
          <T x={114 + i * 140} y={199} mono b>{ops}</T>
        </g>
      ))}
    </Svg>
  ),
  "trace-memoire-ecran": () => (
    <Svg h={240}>
      <T x={120} y={22} b s={13.5}>Mémoire</T>
      <Box x={30} y={34} w={180} h={34} r={4} c={SOFT} />
      <T x={75} y={56} b mono>x</T>
      <T x={165} y={56} b mono>y</T>
      {[
        ["12", "32", ""],
        ["44", "32", "x"],
        ["44", "12", "y"],
        ["32", "12", "x"],
      ].map(([x, y, changed], i) => (
        <g key={i}>
          <T x={18} y={92 + i * 32} s={12} c="fill-muted-foreground">{i + 1}</T>
          <Box x={30} y={74 + i * 32} w={90} h={28} r={2} c={changed === "x" ? WARM_TINT : SURFACE} />
          <Box x={120} y={74 + i * 32} w={90} h={28} r={2} c={changed === "y" ? WARM_TINT : SURFACE} />
          <T x={75} y={93 + i * 32} mono>{x}</T>
          <T x={165} y={93 + i * 32} mono>{y}</T>
        </g>
      ))}
      <T x={350} y={22} b s={13.5}>Écran</T>
      <Box x={262} y={34} w={176} h={130} r={10} c="fill-ink stroke-ink-soft" />
      <T x={350} y={74} mono s={13} c="fill-[hsl(var(--code-str))]">x=12 y=32</T>
      <T x={350} y={124} mono s={13} c="fill-[hsl(var(--code-str))]">x=32 y=12</T>
      <Box x={320} y={166} w={60} h={10} r={2} c={SOFT} />
      <Box x={300} y={176} w={100} h={8} r={4} c={SOFT} />
      <T x={240} y={226} s={12} c="fill-muted-foreground">La trace suit chaque instruction : ce qui change en mémoire, ce qui s&apos;affiche.</T>
    </Svg>
  ),
  "entrees-sorties": () => (
    <Svg h={220}>
      <Box x={20} y={60} w={110} h={70} r={10} c={TINT} />
      <T x={75} y={92} b>Clavier</T>
      <T x={75} y={110} s={11.5} c="fill-muted-foreground" mono>stdin</T>
      <Arrow x1={132} y1={95} x2={180} y2={95} anim />
      <T x={156} y={84} s={11.5} b mono c="fill-primary">scanf</T>
      <Box x={182} y={40} w={116} h={110} r={12} c={SOLID} />
      <T x={240} y={86} b c="fill-primary-foreground">Programme</T>
      <T x={240} y={106} s={12} c="fill-primary-foreground">variables en</T>
      <T x={240} y={122} s={12} c="fill-primary-foreground">mémoire</T>
      <Arrow x1={300} y1={95} x2={348} y2={95} anim />
      <T x={324} y={84} s={11.5} b mono c="fill-highlight">printf</T>
      <Box x={350} y={60} w={110} h={70} r={10} c={WARM_TINT} />
      <T x={405} y={92} b>Écran</T>
      <T x={405} y={110} s={11.5} c="fill-muted-foreground" mono>stdout</T>
      <T x={240} y={180} s={12.5} mono>scanf(&quot;%d&quot;, &amp;n);   printf(&quot;n = %d\n&quot;, n);</T>
      <T x={240} y={204} s={11.5} c="fill-muted-foreground">Lire : récupérer la valeur, puis la ranger à l&apos;adresse de la variable (&amp;n).</T>
    </Svg>
  ),
  "si-alors": () => (
    <Svg h={272}>
      <Arrow x1={240} y1={10} x2={240} y2={40} />
      <Diamond x={240} y={74} w={150} h={64} label="Condition" />
      <PathArrow points={[[315, 74], [380, 74], [380, 130]]} c="success" />
      <T x={348} y={66} s={12} b c="fill-success">vrai</T>
      <Rect x={380} y={146} w={110} label="bloc" c={GOOD} />
      <PathArrow points={[[380, 162], [380, 206], [240, 206], [240, 240]]} c="foreground" />
      <PathArrow points={[[165, 74], [100, 74], [100, 206], [240, 206]]} c="destructive" />
      <T x={132} y={66} s={12} b c="fill-destructive">faux</T>
      <T x={232} y={262} s={12.5} mono a="end">Si (Condition) alors bloc ;</T>
      <T x={252} y={262} s={12.5} mono a="start">if (Condition) bloc;</T>
    </Svg>
  ),
  "si-sinon": () => (
    <Svg h={250}>
      <Arrow x1={240} y1={10} x2={240} y2={40} />
      <Diamond x={240} y={74} w={150} h={64} label="Condition" />
      <PathArrow points={[[315, 74], [380, 74], [380, 124]]} c="success" />
      <T x={348} y={66} s={12} b c="fill-success">vrai</T>
      <Rect x={380} y={140} w={110} label="bloc1" c={GOOD} />
      <PathArrow points={[[165, 74], [100, 74], [100, 124]]} c="destructive" />
      <T x={132} y={66} s={12} b c="fill-destructive">faux</T>
      <Rect x={100} y={140} w={110} label="bloc2" c={BAD} />
      <PathArrow points={[[100, 156], [100, 196], [240, 196], [240, 222]]} c="foreground" />
      <PathArrow points={[[380, 156], [380, 196], [240, 196]]} c="foreground" />
      <T x={240} y={244} s={12.5} mono>if (Condition) bloc1; else bloc2;</T>
    </Svg>
  ),
  "choix-multiple": () => (
    <Svg h={260}>
      <Box x={170} y={14} w={140} h={34} r={8} c={SOLID} />
      <T x={240} y={36} b mono c="fill-primary-foreground">switch (c)</T>
      {[
        ["case '+'", "a + b"],
        ["case '-'", "a - b"],
        ["case '*'", "a * b"],
        ["case '/'", "a / b"],
        ["default", "erreur"],
      ].map(([label, action], i) => {
        const x = 50 + i * 95;
        return (
          <g key={label}>
            <PathArrow points={[[240, 48], [240, 70], [x, 70], [x, 92]]} c={i === 4 ? "highlight" : "primary"} />
            <Box x={x - 42} y={94} w={84} h={30} r={6} c={i === 4 ? WARM_TINT : TINT} />
            <T x={x} y={114} s={12} mono b>{label}</T>
            <Box x={x - 42} y={138} w={84} h={30} r={3} />
            <T x={x} y={158} s={12} mono>{action}</T>
            <Arrow x1={x} y1={124} x2={x} y2={136} c="foreground" />
            <PathArrow points={[[x, 168], [x, 200], [240, 200]]} c="foreground" />
            {i < 4 && <T x={x + 5} y={190} s={10.5} a="start" c="fill-highlight" b mono>break;</T>}
          </g>
        );
      })}
      <Arrow x1={240} y1={200} x2={240} y2={226} c="foreground" />
      <T x={240} y={248} s={11.5} c="fill-muted-foreground">Sans break, l&apos;exécution continue dans le case suivant.</T>
    </Svg>
  ),
  branchement: () => (
    <Svg h={220}>
      {[
        ["break", "sort de la boucle ou du switch", SOLID],
        ["continue", "passe au tour de boucle suivant", TINT],
        ["return", "quitte la fonction en cours", WARM_TINT],
        ["exit(statut)", "termine tout le programme", BAD],
        ["goto étiquette", "saut sans retour (à éviter)", SOFT],
      ].map(([kw, text, c], i) => (
        <g key={kw}>
          <Box x={30} y={14 + i * 40} w={150} h={32} r={8} c={c} />
          <T x={105} y={35 + i * 40} mono b c={c === SOLID ? "fill-primary-foreground" : "fill-foreground"}>{kw}</T>
          <Arrow x1={184} y1={30 + i * 40} x2={214} y2={30 + i * 40} c="foreground" />
          <T x={222} y={35 + i * 40} a="start" s={13}>{text}</T>
        </g>
      ))}
    </Svg>
  ),
  "tant-que": () => (
    <Svg h={260}>
      <Arrow x1={200} y1={10} x2={200} y2={46} />
      <Diamond x={200} y={80} w={150} h={64} label="Condition" />
      <PathArrow points={[[200, 112], [200, 150]]} c="success" />
      <T x={214} y={136} s={12} b a="start" c="fill-success">vrai</T>
      <Rect x={200} y={166} w={120} label="bloc" c={GOOD} />
      <PathArrow points={[[260, 166], [330, 166], [330, 30], [200, 30]]} c="primary" />
      <T x={340} y={100} s={12} b a="start" c="fill-primary">on recommence</T>
      <PathArrow points={[[125, 80], [70, 80], [70, 220]]} c="destructive" />
      <T x={92} y={72} s={12} b c="fill-destructive">faux</T>
      <T x={70} y={240} s={12} b>suite</T>
      <T x={300} y={226} s={12.5} mono>while (Condition) bloc;</T>
      <T x={300} y={246} s={11.5} c="fill-muted-foreground">Testée avant : 0 tour possible</T>
    </Svg>
  ),
  "faire-tant-que": () => (
    <Svg h={260}>
      <Arrow x1={200} y1={10} x2={200} y2={40} />
      <Rect x={200} y={56} w={120} label="bloc" c={GOOD} />
      <Arrow x1={200} y1={72} x2={200} y2={110} />
      <Diamond x={200} y={142} w={150} h={64} label="Condition" />
      <PathArrow points={[[275, 142], [330, 142], [330, 30], [200, 30]]} c="success" />
      <T x={300} y={134} s={12} b c="fill-success">vrai</T>
      <PathArrow points={[[200, 174], [200, 220]]} c="destructive" />
      <T x={214} y={200} s={12} b a="start" c="fill-destructive">faux</T>
      <T x={200} y={240} s={12} b>suite</T>
      <T x={370} y={210} s={12.5} mono>do bloc;</T>
      <T x={370} y={228} s={12.5} mono>while (Condition);</T>
      <T x={370} y={248} s={11.5} c="fill-muted-foreground">Testée après : 1 tour au moins</T>
    </Svg>
  ),
  "boucle-pour": () => (
    <Svg h={230}>
      <T x={240} y={40} mono b s={18}>for (i = 1; i &lt;= n; i++)</T>
      <path d="M108 50 v20" className="stroke-primary" strokeWidth={2} />
      <path d="M232 50 v20" className="stroke-highlight" strokeWidth={2} />
      <path d="M330 50 v20" className="stroke-success" strokeWidth={2} />
      <Box x={40} y={74} w={136} h={64} r={10} c={TINT} />
      <T x={108} y={98} b s={13}>1. Initialisation</T>
      <T x={108} y={116} s={11.5}>une seule fois,</T>
      <T x={108} y={130} s={11.5}>avant la boucle</T>
      <Box x={176 - 4 + 8} y={74} w={110} h={64} r={10} c={WARM_TINT} />
      <T x={235} y={98} b s={13}>2. Test</T>
      <T x={235} y={116} s={11.5}>avant chaque</T>
      <T x={235} y={130} s={11.5}>tour</T>
      <Box x={294} y={74} w={146} h={64} r={10} c={GOOD} />
      <T x={367} y={98} b s={13}>3. Progression</T>
      <T x={367} y={116} s={11.5}>à la fin de</T>
      <T x={367} y={130} s={11.5}>chaque tour</T>
      <T x={240} y={170} s={12.5} mono>i = 1; while (i &lt;= n) {"{"} bloc; i++; {"}"}</T>
      <T x={240} y={196} s={11.5} c="fill-muted-foreground">La boucle for est une écriture condensée de cette boucle while.</T>
    </Svg>
  ),
  "boucles-imbriquees": () => (
    <Svg h={240}>
      {[
        ["Permis", "la boucle interne|se termine avant", "ok"],
        ["Permis", "les deux se terminent|ensemble", "ok"],
        ["Interdit", "les boucles|se chevauchent", "ko"],
      ].map(([title, text, kind], i) => {
        const x = 30 + i * 150;
        return (
          <g key={i}>
            <path d={`M${x + 30} 30 h-20 v130 h20`} className="fill-none stroke-primary" strokeWidth={3} />
            {i === 0 && <path d={`M${x + 50} 60 h-14 v60 h14`} className="fill-none stroke-highlight" strokeWidth={3} />}
            {i === 1 && <path d={`M${x + 50} 60 h-14 v100 h14`} className="fill-none stroke-highlight" strokeWidth={3} />}
            {i === 2 && <path d={`M${x + 50} 70 h-14 v120 h14`} className="fill-none stroke-destructive" strokeWidth={3} />}
            <Tag x={x + 40} y={30} w={80} c={kind === "ok" ? GOOD : BAD}>{title}</Tag>
            <T x={x + 64} y={214} s={11.5} c="fill-muted-foreground">{text.split("|")[0]}</T>
            <T x={x + 64} y={230} s={11.5} c="fill-muted-foreground">{text.split("|")[1]}</T>
          </g>
        );
      })}
    </Svg>
  ),
  "break-continue": () => (
    <Svg h={230}>
      <T x={120} y={22} b mono c="fill-primary">break</T>
      <T x={360} y={22} b mono c="fill-highlight">continue</T>
      {[0, 1].map((side) => {
        const x = side * 240;
        return (
          <g key={side}>
            <Box x={x + 30} y={36} w={180} h={150} r={10} c={side ? WARM_TINT : TINT} />
            <T x={x + 120} y={58} s={12.5} mono b>for (…) {"{"}</T>
            <T x={x + 120} y={84} s={12.5} mono>instruction 1;</T>
            <T x={x + 120} y={110} s={12.5} mono b c={side ? "fill-highlight" : "fill-primary"}>{side ? "if (…) continue;" : "if (…) break;"}</T>
            <T x={x + 120} y={136} s={12.5} mono>instruction 2;</T>
            <T x={x + 120} y={162} s={12.5} mono b>{"}"}</T>
          </g>
        );
      })}
      <PathArrow points={[[198, 106], [222, 106], [222, 200], [120, 200], [120, 214]]} c="primary" />
      <T x={120} y={226} s={11} c="fill-muted-foreground">sortie de la boucle</T>
      <PathArrow points={[[438, 106], [456, 106], [456, 54], [436, 54]]} c="highlight" />
      <T x={360} y={210} s={11} c="fill-muted-foreground">retour au tour suivant</T>
    </Svg>
  ),
  "tableau-1d": () => (
    <Svg h={200}>
      <T x={240} y={22} b s={13.5}>int T[5] = {"{"}12, 1, 5, 22, 13{"}"};</T>
      {[12, 1, 5, 22, 13].map((v, i) => (
        <g key={i}>
          <T x={100 + i * 70} y={52} s={12} c="fill-muted-foreground">indice {i}</T>
          <Box x={66 + i * 70} y={60} w={68} h={48} r={2} c={i === 3 ? WARM_TINT : TINT} />
          <T x={100 + i * 70} y={90} b s={18} mono>{v}</T>
          <T x={100 + i * 70} y={130} s={13} mono b c={i === 3 ? "fill-highlight" : "fill-primary"}>T[{i}]</T>
        </g>
      ))}
      <L x1={66} y1={150} x2={416} y2={150} c="stroke-foreground/30" />
      <T x={240} y={172} s={12.5}>5 cases de même type, numérotées à partir de 0 : la dernière est T[4].</T>
      <T x={240} y={192} s={11.5} c="fill-muted-foreground">En pseudo-code : T : Tableau[1..5] d&apos;entiers (indices de 1 à 5).</T>
    </Svg>
  ),
  matrice: () => (
    <Svg h={250}>
      <T x={240} y={22} b s={13.5}>int A[3][4] : 3 lignes, 4 colonnes</T>
      {[0, 1, 2, 3].map((j) => <T key={j} x={150 + j * 62} y={50} s={12} c="fill-muted-foreground">col {j}</T>)}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <T x={90} y={84 + i * 50} s={12} c="fill-muted-foreground">ligne {i}</T>
          {[0, 1, 2, 3].map((j) => (
            <g key={j}>
              <Box x={120 + j * 62} y={60 + i * 50} w={60} h={46} r={2} c={i === 1 && j === 2 ? WARM_TINT : i === 1 || j === 2 ? TINT : SURFACE} />
              <T x={150 + j * 62} y={88 + i * 50} s={12} mono>A[{i}][{j}]</T>
            </g>
          ))}
        </g>
      ))}
      <T x={240} y={232} s={12} c="fill-muted-foreground">A[1][2] : 2e ligne, 3e colonne. En mémoire, les lignes sont rangées l&apos;une après l&apos;autre.</T>
    </Svg>
  ),
  "chaine-memoire": () => (
    <Svg h={200}>
      <T x={240} y={22} b s={13.5}>char chaine[] = &quot;HELLO&quot;; occupe 6 octets</T>
      {["H", "E", "L", "L", "O", "\\0"].map((c, i) => (
        <g key={i}>
          <Box x={60 + i * 62} y={44} w={60} h={50} r={2} c={i === 5 ? WARM_TINT : TINT} />
          <T x={90 + i * 62} y={75} b mono s={17} c={i === 5 ? "fill-highlight" : "fill-foreground"}>&apos;{c}&apos;</T>
          <T x={90 + i * 62} y={112} s={12} mono c="fill-muted-foreground">[{i}]</T>
        </g>
      ))}
      <PathArrow points={[[418, 140], [418, 98]]} c="highlight" />
      <T x={418} y={158} s={12} b c="fill-highlight">fin de chaîne</T>
      <T x={180} y={158} s={12}>longueur 5 = strlen(chaine)</T>
      <T x={240} y={188} s={11.5} c="fill-muted-foreground">Une chaîne de n caractères a besoin de n + 1 octets.</T>
    </Svg>
  ),
  "decalage-insertion": () => (
    <Svg h={230}>
      <T x={240} y={20} b s={13.5}>Insérer 10 en position 3 : décaler à droite, en partant de la fin</T>
      {[1, 2, 3, 4, 5, 6].map((v, i) => (
        <g key={i}>
          <Box x={40 + i * 60} y={40} w={58} h={40} r={2} c={i >= 2 ? WARM_TINT : TINT} />
          <T x={69 + i * 60} y={66} mono b>{v}</T>
        </g>
      ))}
      <Box x={400} y={40} w={58} h={40} r={2} dash c={SOFT} />
      {[5, 4, 3, 2].map((i, k) => (
        <path key={i} d={`M${69 + i * 60} 82 q30 ${18 + k * 2} 60 0`} className="fill-none stroke-highlight" strokeWidth={1.6} />
      ))}
      {[1, 2, 10, 3, 4, 5, 6].map((v, i) => (
        <g key={i}>
          <Box x={40 + i * 60} y={140} w={58} h={40} r={2} c={i === 2 ? SOLID : TINT} />
          <T x={69 + i * 60} y={166} mono b c={i === 2 ? "fill-primary-foreground" : "fill-foreground"}>{v}</T>
        </g>
      ))}
      <T x={240} y={212} s={12} c="fill-muted-foreground">for (i = n; i &gt; p-1; i--) T[i] = T[i-1];  puis  T[p-1] = val;  n++;</T>
    </Svg>
  ),
  enumeration: () => (
    <Svg h={200}>
      <T x={240} y={18} b mono s={13.5}>enum couleur_claire</T>
      <T x={240} y={38} b mono s={12.5}>{"{"}blanc, gris = 50, bleu_ciel, rose = 70, vert_eau{"}"};</T>
      {[
        ["blanc", 0, false],
        ["gris", 50, true],
        ["bleu_ciel", 51, false],
        ["rose", 70, true],
        ["vert_eau", 71, false],
      ].map(([name, value, forced], i) => (
        <g key={name as string}>
          <Box x={20 + i * 90} y={56} w={84} h={70} r={10} c={forced ? WARM_TINT : TINT} />
          <T x={62 + i * 90} y={82} s={12.5} mono b>{name}</T>
          <T x={62 + i * 90} y={112} b s={20}>{value as number}</T>
          <T x={62 + i * 90} y={146} s={10.5} c={forced ? "fill-highlight" : "fill-muted-foreground"}>{forced ? "valeur imposée" : i === 0 ? "départ à 0" : "précédente + 1"}</T>
        </g>
      ))}
      <T x={240} y={182} s={12} c="fill-muted-foreground">Chaque constante d&apos;une énumération est un entier.</T>
    </Svg>
  ),
  "structure-champs": () => (
    <Svg h={250}>
      <T x={240} y={22} b s={13.5}>struct Etudiant E[100]; un tableau de structures</T>
      <Box x={60} y={40} w={360} h={170} r={14} c={SOFT} />
      <T x={240} y={62} b mono>E[10]</T>
      {[
        ["nom", "char[30]", "\"Gates\""],
        ["prenom", "char[25]", "\"William Henry\""],
        ["code", "int", "1024"],
      ].map(([field, type, value], i) => (
        <g key={field}>
          <Box x={80} y={74 + i * 34} w={320} h={28} r={4} c={TINT} />
          <T x={100} y={93 + i * 34} a="start" mono b s={12.5}>.{field}</T>
          <T x={190} y={93 + i * 34} a="start" s={11.5} c="fill-muted-foreground">{type}</T>
          <T x={288} y={93 + i * 34} a="start" mono s={11.5}>{value}</T>
        </g>
      ))}
      <Box x={80} y={176} w={320} h={28} r={4} c={WARM_TINT} />
      <T x={100} y={195} a="start" mono b s={12.5}>.dns</T>
      <T x={190} y={195} a="start" s={11.5} c="fill-muted-foreground">struct Date</T>
      <T x={288} y={195} a="start" mono s={11.5}>{"{"}28, 10, 1955{"}"}</T>
      <T x={240} y={236} s={12} c="fill-muted-foreground">Accès à un champ avec le point : E[10].dns.an vaut 1955.</T>
    </Svg>
  ),
  "struct-union": () => (
    <Svg h={250}>
      <T x={240} y={22} b s={13.5}>Mêmes champs : char code[10], int jour, float note, double moyenne</T>
      <T x={30} y={60} a="start" b mono>struct</T>
      {[
        [10, "code", TINT],
        [2, "", SOFT],
        [4, "jour", WARM_TINT],
        [4, "note", GOOD],
        [4, "", SOFT],
        [8, "moyenne", SOLID],
      ].reduce<{ x: number; els: ReactElement[] }>(
        (acc, [size, label, c], i) => {
          const w = (size as number) * 12.5;
          acc.els.push(
            <g key={i}>
              <rect x={acc.x} y={72} width={w} height={36} className={c as string} strokeWidth={1} />
              {label && <T x={acc.x + w / 2} y={95} s={11} b c={c === SOLID ? "fill-primary-foreground" : "fill-foreground"}>{label}</T>}
            </g>,
          );
          acc.x += w;
          return acc;
        },
        { x: 30, els: [] },
      ).els}
      <T x={430} y={130} a="end" s={12} b>32 octets : chaque champ a sa place</T>
      <T x={30} y={170} a="start" b mono>union</T>
      <rect x={30} y={182} width={200} height={36} className={SOLID} strokeWidth={1} />
      <rect x={30} y={182} width={125} height={36} className="fill-accent/70 stroke-primary" strokeWidth={1} />
      <rect x={30} y={182} width={50} height={36} className="fill-highlight/40 stroke-highlight" strokeWidth={1} />
      <T x={55} y={205} s={10.5} b>jour</T>
      <T x={118} y={205} s={10.5} b>code</T>
      <T x={192} y={205} s={10.5} b c="fill-primary-foreground">moyenne</T>
      <T x={430} y={205} a="end" s={12} b>16 octets : un seul champ à la fois</T>
      <T x={240} y={242} s={11.5} c="fill-muted-foreground">La taille d&apos;une union est celle de son plus grand membre (arrondie à l&apos;alignement).</T>
    </Svg>
  ),
};

export const algoKeys = Object.keys(algoDrawings);
