import type { ReactElement } from "react";
import { Arrow, Box, Dot, L, SOFT, SOLID, SURFACE, Svg, T, TINT, WARM, WARM_TINT } from "./primitives";

/** Libellé sur une ou deux lignes, coupé au mot le plus proche du milieu. */
function TwoLines({ x, y, text, s = 12.5 }: { x: number; y: number; text: string; s?: number }) {
  const words = text.split(" ");
  if (words.length === 1) return <T x={x} y={y + 4} s={s} b>{text}</T>;
  let cut = 1;
  let best = Infinity;
  for (let k = 1; k < words.length; k++) {
    const gap = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
    if (gap < best) {
      best = gap;
      cut = k;
    }
  }
  return (
    <>
      <T x={x} y={y - 4} s={s} b>{words.slice(0, cut).join(" ")}</T>
      <T x={x} y={y + 13} s={s} b>{words.slice(cut).join(" ")}</T>
    </>
  );
}

/** Histoire de l'informatique et architecture de l'ordinateur (chapitres 1 et 2 du polycopié). */
export const machineDrawings: Record<string, () => ReactElement> = {
  generations: () => (
    <Svg h={300}>
      <L x1={12} y1={150} x2={470} y2={150} c="stroke-foreground/30" />
      {[
        ["1re", "1945-1955", "Tubes à vide", "ENIAC, UNIVAC I"],
        ["2e", "1955-1965", "Transistors", "COBOL, FORTRAN"],
        ["3e", "1966-1973", "Circuits intégrés", "Systèmes d'exploitation"],
        ["4e", "1974-1979", "Microprocesseurs", "Intel 4004, Apple II"],
        ["5e", "1980-2014", "Réseaux, IA", "Internet, smartphones"],
      ].map(([gen, years, tech, ex], i) => {
        const x = 85 + i * 78;
        const up = i % 2 === 0;
        return (
          <g key={gen}>
            <Dot x={x} y={150} r={9} c={i === 4 ? `${WARM} anim-pulse` : SOLID} />
            <L x1={x} y1={up ? 141 : 159} x2={x} y2={up ? 108 : 192} c="stroke-primary/60" />
            <Box x={x - 70} y={up ? 30 : 192} w={140} h={78} r={8} c={i === 4 ? WARM_TINT : TINT} />
            <T x={x} y={up ? 50 : 212} b s={14}>{gen} génération</T>
            <T x={x} y={up ? 67 : 229} s={11.5} c="fill-muted-foreground">{years}</T>
            <T x={x} y={up ? 86 : 248} s={12} b>{tech}</T>
            <T x={x} y={up ? 101 : 263} s={11} c="fill-muted-foreground">{ex}</T>
          </g>
        );
      })}
      <T x={240} y={290} s={12.5} c="fill-muted-foreground">Depuis 2022-2023 : l&apos;ère de l&apos;IA générative et des grands modèles de langage</T>
    </Svg>
  ),
  "frise-informatique": () => (
    <Svg h={290} w={500}>
      <L x1={20} y1={145} x2={480} y2={145} c="stroke-primary" />
      {[
        [1642, "Pascaline", "Blaise Pascal"],
        [1805, "Cartes perforées", "J.-M. Jacquard"],
        [1833, "Machine analytique", "Babbage, Lovelace"],
        [1847, "Logique binaire", "George Boole"],
        [1936, "Machine de Turing", "Alan Turing"],
        [1945, "Architecture", "von Neumann"],
        [1946, "ENIAC", "Mauchly, Eckert"],
        [1972, "Langage C", "Ritchie, Thompson"],
        [1989, "World Wide Web", "Tim Berners-Lee"],
      ].map(([year, what, who], i) => {
        const x = 46 + i * 51;
        const up = i % 2 === 0;
        return (
          <g key={year as number}>
            <Dot x={x} y={145} r={6} c={i === 7 ? WARM : SOLID} />
            <L x1={x} y1={up ? 139 : 151} x2={x} y2={up ? 104 : 186} c="stroke-primary/50" />
            <T x={x} y={up ? 96 : 202} b s={14} c={i === 7 ? "fill-highlight" : "fill-primary"}>{year}</T>
            <T x={x} y={up ? 78 : 220} s={10.5} b>{what}</T>
            <T x={x} y={up ? 63 : 235} s={9.5} c="fill-muted-foreground">{who}</T>
          </g>
        );
      })}
      <T x={250} y={278} s={12} c="fill-muted-foreground">Quelques dates du chapitre 1 : du calcul mécanique au Web</T>
    </Svg>
  ),
  "algorithme-principe": () => (
    <Svg h={200}>
      <Box x={20} y={60} w={120} h={80} r={10} c={TINT} />
      <T x={80} y={95} b>Données</T>
      <T x={80} y={115} s={12.5} c="fill-muted-foreground">d&apos;entrée</T>
      <Arrow x1={142} y1={100} x2={182} y2={100} anim />
      <Box x={184} y={40} w={116} h={120} r={12} c={SOLID} />
      <T x={242} y={92} b c="fill-primary-foreground">Algorithme</T>
      <T x={242} y={112} s={12} c="fill-primary-foreground">suite finie</T>
      <T x={242} y={127} s={12} c="fill-primary-foreground">d&apos;opérations</T>
      <Arrow x1={302} y1={100} x2={342} y2={100} anim />
      <Box x={344} y={60} w={120} h={80} r={10} c={WARM_TINT} />
      <T x={404} y={95} b>Résultat</T>
      <T x={404} y={115} s={12.5} c="fill-muted-foreground">en sortie</T>
      <T x={240} y={186} s={12.5} c="fill-muted-foreground">Des données, une suite finie d&apos;opérations ordonnées, un résultat.</T>
    </Svg>
  ),
  "couches-ordinateur": () => (
    <Svg h={290}>
      <T x={240} y={22} b>Utilisateurs</T>
      <Arrow x1={240} y1={30} x2={240} y2={52} />
      <Box x={40} y={56} w={400} h={220} r={18} c={SOFT} />
      <T x={240} y={80} b c="fill-primary">Couche logicielle (software)</T>
      {["Système d'exploitation", "Utilitaires", "Logiciels d'application"].map((t, i) => (
        <g key={t}>
          <Box x={56 + i * 126} y={92} w={116} h={56} r={8} c={TINT} />
          <TwoLines x={114 + i * 126} y={124} text={t} />
        </g>
      ))}
      <T x={240} y={176} b c="fill-highlight">Couche matérielle (hardware)</T>
      {["Unité centrale de traitement", "Mémoire centrale", "Périphériques"].map((t, i) => (
        <g key={t}>
          <Box x={56 + i * 126} y={188} w={116} h={64} r={8} c={WARM_TINT} />
          <TwoLines x={114 + i * 126} y={224} text={t} />
        </g>
      ))}
    </Svg>
  ),
  "von-neumann": () => (
    <Svg h={300}>
      <Box x={20} y={20} w={170} h={200} r={10} c={SOFT} />
      <T x={105} y={40} b s={13.5}>Processeur (UCT)</T>
      <Box x={40} y={56} w={130} h={56} c={SOLID} />
      <T x={105} y={80} b c="fill-primary-foreground">UAL</T>
      <T x={105} y={98} s={11} c="fill-primary-foreground">calculs et comparaisons</T>
      <Box x={40} y={140} w={130} h={56} c={TINT} />
      <T x={105} y={164} b s={13}>Unité de commande</T>
      <T x={105} y={182} s={11} c="fill-muted-foreground">CO, RI, décodeur, horloge</T>
      <Arrow x1={105} y1={138} x2={105} y2={114} c="highlight" dash />
      <Box x={300} y={20} w={160} h={200} r={10} c={SURFACE} />
      <T x={380} y={40} b s={13.5}>Mémoire centrale</T>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Box x={316} y={54 + i * 26} w={128} h={20} r={2} c={i === 1 ? WARM_TINT : TINT} />
          <T x={380} y={68 + i * 26} s={10.5} mono>{["0001 1010 0110 1001", "1010 0001 1111 0010", "0110 1100 0000 0111", "1111 0000 1010 0101"][i]}</T>
        </g>
      ))}
      <T x={380} y={180} s={12.5} b>Programmes</T>
      <T x={380} y={198} s={12.5} b>et données</T>
      <Arrow x1={194} y1={70} x2={296} y2={70} anim />
      <T x={245} y={62} s={11} c="fill-muted-foreground">résultats</T>
      <Arrow x1={296} y1={110} x2={194} y2={110} anim />
      <T x={245} y={104} s={11} c="fill-muted-foreground">données</T>
      <Arrow x1={296} y1={160} x2={194} y2={160} anim />
      <T x={245} y={154} s={11} c="fill-muted-foreground">instructions</T>
      <Box x={40} y={244} w={150} h={34} r={8} c={WARM_TINT} />
      <T x={115} y={266} s={12.5} b>Unité d&apos;échange (bus)</T>
      <Arrow x1={105} y1={222} x2={105} y2={242} c="highlight" dash />
      <Arrow x1={192} y1={261} x2={238} y2={261} />
      <Box x={240} y={244} w={100} h={34} r={8} />
      <T x={290} y={266} s={12.5} b>Périphériques</T>
      <Arrow x1={342} y1={261} x2={362} y2={261} />
      <Box x={364} y={238} w={110} h={46} r={8} />
      <T x={419} y={257} s={11.5} b>Mémoire</T>
      <T x={419} y={273} s={11.5} b>de masse</T>
    </Svg>
  ),
  "bus-systeme": () => (
    <Svg h={230}>
      <Box x={20} y={20} w={130} h={190} r={10} c={SOFT} />
      <T x={85} y={44} b s={13.5}>Processeur</T>
      <Box x={40} y={60} w={90} h={40} c={SOLID} />
      <T x={85} y={85} b c="fill-primary-foreground">UAL</T>
      <Box x={40} y={140} w={90} h={40} c={TINT} />
      <T x={85} y={165} b>U. Cmde</T>
      <Box x={330} y={20} w={130} h={190} r={10} c={SURFACE} />
      <T x={395} y={44} b s={13.5}>Mémoire</T>
      <T x={395} y={110} s={13}>Programmes</T>
      <T x={395} y={130} s={13}>Données</T>
      <Arrow x1={152} y1={72} x2={326} y2={72} />
      <T x={240} y={66} s={12} b>Bus d&apos;adresses (→)</T>
      <Arrow x1={152} y1={118} x2={326} y2={118} anim />
      <Arrow x1={326} y1={128} x2={152} y2={128} anim />
      <T x={240} y={112} s={12} b>Bus de données (↔)</T>
      <Arrow x1={152} y1={176} x2={326} y2={176} c="highlight" />
      <Arrow x1={326} y1={186} x2={152} y2={186} c="highlight" />
      <T x={240} y={170} s={12} b>Bus de commande (↔)</T>
    </Svg>
  ),
  "memoire-mots": () => (
    <Svg h={260}>
      <T x={90} y={24} b s={13.5}>Adresse</T>
      <T x={290} y={24} b s={13.5}>Contenu (un mot de 16 bits)</T>
      {["0", "1", "2", "3", "…", "255"].map((addr, i) => (
        <g key={addr}>
          <Box x={50} y={36 + i * 34} w={80} h={28} r={4} c={i === 2 ? WARM_TINT : TINT} />
          <T x={90} y={55 + i * 34} mono b>{addr}</T>
          <Box x={160} y={36 + i * 34} w={260} h={28} r={4} c={i === 2 ? WARM_TINT : SURFACE} />
          <T x={290} y={55 + i * 34} mono s={13}>{["0000 0000 0001 0100", "1010 0000 0000 0011", "0000 0000 0010 0000", "1111 1111 0000 0001", "…", "0101 0101 0101 0101"][i]}</T>
          <L x1={132} y1={50 + i * 34} x2={158} y2={50 + i * 34} c="stroke-primary/50" />
        </g>
      ))}
      <T x={240} y={250} s={12} c="fill-muted-foreground">256 mots = 2⁸ : il faut log₂(256) = 8 bits pour écrire chaque adresse.</T>
    </Svg>
  ),
  "cycle-instruction": () => (
    <Svg h={280}>
      <circle cx={240} cy={140} r={92} className="fill-none stroke-primary/25" strokeWidth={14} />
      <circle cx={240} cy={140} r={92} className="fill-none stroke-primary anim-dash" strokeWidth={2} strokeDasharray="6 6" />
      {[
        [240, 34, "1. Chercher", "l'instruction pointée par le CO", "et la ranger dans le RI"],
        [380, 186, "2. Décoder", "code opération", "et adresse des données"],
        [100, 186, "3. Exécuter", "UAL, mémoire", "ou unité d'échange"],
      ].map(([x, y, title, l1, l2], i) => (
        <g key={title as string}>
          <Box x={(x as number) - 82} y={(y as number) - 24} w={164} h={66} r={12} c={i === 0 ? SOLID : i === 1 ? TINT : WARM_TINT} />
          <T x={x as number} y={(y as number) - 3} b c={i === 0 ? "fill-primary-foreground" : "fill-foreground"}>{title}</T>
          <T x={x as number} y={(y as number) + 14} s={11} c={i === 0 ? "fill-primary-foreground" : "fill-muted-foreground"}>{l1}</T>
          <T x={x as number} y={(y as number) + 28} s={11} c={i === 0 ? "fill-primary-foreground" : "fill-muted-foreground"}>{l2}</T>
        </g>
      ))}
      <T x={240} y={136} b s={14}>CO ← CO + 1</T>
      <T x={240} y={154} s={11.5} c="fill-muted-foreground">sauf branchement</T>
      <T x={240} y={272} s={12} c="fill-muted-foreground">L&apos;horloge cadence chaque étape (en MHz ou GHz).</T>
    </Svg>
  ),
  "disque-dur": () => (
    <Svg h={250}>
      <Box x={60} y={30} w={300} h={190} r={18} c={SOFT} />
      <circle cx={200} cy={125} r={78} className="fill-foreground/70 stroke-foreground/40" strokeWidth={1.5} />
      {[60, 44, 28].map((r) => (
        <circle key={r} cx={200} cy={125} r={r} className="fill-none stroke-card/40" strokeWidth={1} />
      ))}
      <circle cx={200} cy={125} r={16} className="fill-highlight stroke-highlight" />
      <g className="anim-pulse" style={{ transformOrigin: "320px 70px" }}>
        <path d="M320 70L232 112" className="stroke-primary" strokeWidth={8} strokeLinecap="round" />
        <circle cx={320} cy={70} r={12} className="fill-primary" />
      </g>
      <L x1={380} y1={60} x2={330} y2={68} c="stroke-foreground/50" />
      <T x={386} y={64} a="start" s={13} b>Actuateur</T>
      <L x1={380} y1={110} x2={236} y2={112} c="stroke-foreground/50" />
      <T x={386} y={114} a="start" s={13} b>Tête de lecture</T>
      <L x1={380} y1={150} x2={214} y2={130} c="stroke-foreground/50" />
      <T x={386} y={154} a="start" s={13} b>Moteur</T>
      <L x1={380} y1={190} x2={262} y2={170} c="stroke-foreground/50" />
      <T x={386} y={194} a="start" s={13} b>Plateaux</T>
      <T x={210} y={242} s={12} c="fill-muted-foreground">Les bits sont écrits sur des pistes concentriques.</T>
    </Svg>
  ),
  "systeme-exploitation": () => (
    <Svg h={280}>
      {[
        [160, "Utilisateur (IHM)", WARM_TINT],
        [126, "Applications (API)", TINT],
        [92, "Logiciels de base", SURFACE],
        [58, "Noyau (kernel)", SOLID],
      ].map(([r, label, c], i) => (
        <g key={label as string}>
          <ellipse cx={168} cy={148} rx={r as number} ry={(r as number) * 0.8} className={c as string} strokeWidth={1.5} />
          <T x={168} y={i === 3 ? 140 : 148 - (r as number) * 0.8 + 19} b s={12.5} c={i === 3 ? "fill-primary-foreground" : "fill-foreground"}>{label}</T>
        </g>
      ))}
      <Box x={148} y={150} w={40} h={22} r={4} c={WARM} />
      <T x={168} y={166} s={11} b c="fill-highlight-foreground">CPU</T>
      {[
        "1. Gestion des programmes",
        "2. Entrées / sorties",
        "3. Gestion de la mémoire",
        "4. Système de fichiers",
      ].map((t, i) => (
        <g key={t}>
          <Dot x={392} y={80 + i * 40} r={5} />
          <T x={402} y={85 + i * 40} a="start" s={11.5} b>{t.split(" ").slice(0, 3).join(" ")}</T>
          <T x={402} y={100 + i * 40} a="start" s={11.5} b>{t.split(" ").slice(3).join(" ")}</T>
        </g>
      ))}
      <T x={420} y={60} s={12.5} b c="fill-primary">Le système</T>
    </Svg>
  ),
};

export const machineKeys = Object.keys(machineDrawings);
