/**
 * Traces d'algorithmes : l'exécution pas à pas des algorithmes du cours, en montrant
 * à chaque instruction le contenu de la mémoire (les variables) et de l'écran.
 * C'est la notion de « trace » du support (section 3.6.1, figures des pages 53-54).
 *
 * Chaque trace simule fidèlement le pseudo-code affiché : la ligne surlignée est
 * celle qui vient de s'exécuter, et les variables modifiées sont mises en valeur.
 */

export type TraceValue = number | string | boolean | null | (number | string)[];

export type TraceStep = {
  /** Indice (à partir de 0) de la ligne du pseudo-code qui vient d'être exécutée. */
  line: number;
  vars: Record<string, TraceValue>;
  changed: string[];
  screen: string[];
  note?: string;
};

export type TraceInput = {
  name: string;
  label: string;
  kind: "int" | "list" | "text";
  value: string;
};

export type TraceProgram = {
  title: string;
  description: string;
  lines: string[];
  variables: string[];
  inputs?: TraceInput[];
  run: (inputs: Record<string, string>) => TraceStep[];
};

const MAX_STEPS = 600;

/** Enregistreur : chaque appel à step() fige l'état de la mémoire et de l'écran. */
class Recorder {
  vars: Record<string, TraceValue>;
  screen: string[] = [];
  steps: TraceStep[] = [];

  constructor(names: string[]) {
    this.vars = Object.fromEntries(names.map((n) => [n, null]));
  }

  step(line: number, changes: Record<string, TraceValue> = {}, note?: string) {
    if (this.steps.length >= MAX_STEPS) throw new Error("Trace trop longue : choisissez des valeurs plus petites.");
    for (const [k, v] of Object.entries(changes)) this.vars[k] = Array.isArray(v) ? [...v] : v;
    this.steps.push({
      line,
      vars: Object.fromEntries(Object.entries(this.vars).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v])),
      changed: Object.keys(changes),
      screen: [...this.screen],
      note,
    });
  }

  /** Ecrire : une nouvelle ligne à l'écran. */
  print(line: number, text: string, note?: string) {
    this.screen.push(text);
    this.step(line, {}, note);
  }

  /** Lire : la valeur tapée s'affiche à la suite de l'invite, puis est rangée en mémoire. */
  read(line: number, changes: Record<string, TraceValue>, typed: string) {
    if (this.screen.length) this.screen[this.screen.length - 1] += typed;
    else this.screen.push(typed);
    this.step(line, changes, `Lecture : ${Object.keys(changes).join(", ")} reçoit ce qui est tapé au clavier.`);
  }
}

const int = (raw: string, name: string, min = -1_000_000, max = 1_000_000) => {
  const value = Number(raw.trim());
  if (!Number.isInteger(value)) throw new Error(`${name} doit être un nombre entier.`);
  if (value < min || value > max) throw new Error(`${name} doit être compris entre ${min} et ${max}.`);
  return value;
};

const list = (raw: string, name: string, maxLength = 12) => {
  const values = raw
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((v) => Number(v));
  if (values.length === 0 || values.some((v) => !Number.isFinite(v))) throw new Error(`${name} : saisissez des nombres séparés par des espaces.`);
  if (values.length > maxLength) throw new Error(`${name} : ${maxLength} valeurs au plus.`);
  return values;
};

const cond = (ok: boolean) => (ok ? "vrai" : "faux");

export const TRACES: Record<string, TraceProgram> = {
  "trace-permutation": {
    title: "Permuter deux variables sans variable auxiliaire",
    description: "Exemple de trace du support : x vaut 12 et y vaut 32, on échange leurs valeurs par des additions et des soustractions.",
    lines: [
      "Algorithme Permutation1;",
      "Var x, y : entier;",
      "Début",
      "  x <- 12; y <- 32;              (* 1 *)",
      "  Ecrire('x=', x, ' y=', y);     (* 2 *)",
      "  x <- x + y;                    (* 3 *)",
      "  y <- x - y;                    (* 4 *)",
      "  x <- x - y;                    (* 5 *)",
      "  Ecrire('x=', x, ' y=', y);     (* 6 *)",
      "Fin.",
    ],
    variables: ["x", "y"],
    run: () => {
      const r = new Recorder(["x", "y"]);
      r.step(2, {}, "Début : les variables sont déclarées, leur contenu est encore indéterminé.");
      r.step(3, { x: 12, y: 32 }, "Deux affectations : x reçoit 12, puis y reçoit 32.");
      r.print(4, "x=12 y=32");
      r.step(5, { x: 44 }, "x reçoit x + y = 12 + 32 = 44.");
      r.step(6, { y: 12 }, "y reçoit x - y = 44 - 32 = 12 : y contient l'ancienne valeur de x.");
      r.step(7, { x: 32 }, "x reçoit x - y = 44 - 12 = 32 : x contient l'ancienne valeur de y.");
      r.print(8, "x=32 y=12", "Les deux valeurs sont échangées.");
      r.step(9, {}, "Fin de l'algorithme.");
      return r.steps;
    },
  },

  "trace-permutation-aux": {
    title: "Permuter deux variables avec une variable auxiliaire",
    description: "La méthode la plus sûre : une troisième variable z garde une copie de x pendant l'échange.",
    lines: [
      "Algorithme Permutation2;",
      "Var x, y, z : entier;",
      "Début",
      "  x <- 12; y <- 32;              (* 1 *)",
      "  Ecrire('x=', x, ' y=', y);     (* 2 *)",
      "  z <- x;                        (* 3 *)",
      "  x <- y;                        (* 4 *)",
      "  y <- z;                        (* 5 *)",
      "  Ecrire('x=', x, ' y=', y);     (* 6 *)",
      "Fin.",
    ],
    variables: ["x", "y", "z"],
    run: () => {
      const r = new Recorder(["x", "y", "z"]);
      r.step(2, {}, "Début : trois cases mémoire sont réservées.");
      r.step(3, { x: 12, y: 32 });
      r.print(4, "x=12 y=32");
      r.step(5, { z: 12 }, "z garde une copie de x, avant que x ne soit écrasé.");
      r.step(6, { x: 32 }, "x reçoit la valeur de y : l'ancienne valeur de x est perdue… mais z l'a gardée.");
      r.step(7, { y: 12 }, "y reçoit la copie conservée dans z.");
      r.print(8, "x=32 y=12");
      r.step(9, {}, "Fin de l'algorithme.");
      return r.steps;
    },
  },

  "trace-affectations": {
    title: "Valeurs de A et B après une suite d'affectations",
    description: "Chaque affectation calcule d'abord l'expression de droite, puis range le résultat dans la variable de gauche.",
    lines: ["Algorithme Trace_a;", "Var A, B : entier;", "Début", "  A <- 5;", "  B <- A*A - A*2 + 4;", "  A <- A + B;", "  B <- A - B;", "Fin."],
    variables: ["A", "B"],
    run: () => {
      const r = new Recorder(["A", "B"]);
      r.step(2, {}, "Début.");
      r.step(3, { A: 5 });
      r.step(4, { B: 19 }, "A*A - A*2 + 4 = 25 - 10 + 4 = 19 (la multiplication est prioritaire).");
      r.step(5, { A: 24 }, "A + B = 5 + 19 = 24.");
      r.step(6, { B: 5 }, "A - B = 24 - 19 = 5 : B retrouve l'ancienne valeur de A.");
      r.step(7, {}, "Fin : A vaut 24 et B vaut 5.");
      return r.steps;
    },
  },

  "trace-affectations-b": {
    title: "Que fait cet algorithme ? Valeurs finales de A, B et C",
    description: "Exercice de trace du support : suivez chaque case mémoire, ligne après ligne.",
    lines: [
      "Début",
      "  A <- 2;",
      "  A <- A + 2;",
      "  B <- A*2 + A;",
      "  C <- 4;",
      "  C <- B - C;",
      "  C <- C + A - B;",
      "  A <- B - C*A;",
      "  A <- (B - A)*C;",
      "  B <- (A + C)*B;",
      "Fin.",
    ],
    variables: ["A", "B", "C"],
    run: () => {
      const r = new Recorder(["A", "B", "C"]);
      r.step(0, {}, "Début.");
      r.step(1, { A: 2 });
      r.step(2, { A: 4 }, "A + 2 = 2 + 2 = 4.");
      r.step(3, { B: 12 }, "A*2 + A = 8 + 4 = 12.");
      r.step(4, { C: 4 });
      r.step(5, { C: 8 }, "B - C = 12 - 4 = 8.");
      r.step(6, { C: 0 }, "C + A - B = 8 + 4 - 12 = 0.");
      r.step(7, { A: 12 }, "B - C*A = 12 - 0*4 = 12.");
      r.step(8, { A: 0 }, "(B - A)*C = (12 - 12)*0 = 0.");
      r.step(9, { B: 0 }, "(A + C)*B = (0 + 0)*12 = 0.");
      r.step(10, {}, "Fin : A, B et C valent tous 0.");
      return r.steps;
    },
  },

  "trace-somme": {
    title: "Somme cumulée s = 1 + 2 + … + n (boucle Tant que)",
    description: "Modifiez n, puis suivez la boucle : la condition est testée avant chaque tour.",
    lines: [
      "Algorithme somme_cumulee;",
      "Var i, n, s : entier;",
      "Début",
      "  Ecrire('Entrer la valeur de n : ');",
      "  Lire(n);",
      "  s <- 0; i <- 1;",
      "  Tant que i <= n faire",
      "  Début",
      "    s <- s + i;",
      "    i <- i + 1;",
      "  Fin;",
      "  Ecrire('s=', s);",
      "Fin.",
    ],
    variables: ["n", "i", "s"],
    inputs: [{ name: "n", label: "Valeur de n", kind: "int", value: "4" }],
    run: (inputs) => {
      const n = int(inputs.n, "n", 0, 30);
      const r = new Recorder(["n", "i", "s"]);
      r.step(2, {}, "Début.");
      r.print(3, "Entrer la valeur de n : ");
      r.read(4, { n }, String(n));
      let s = 0;
      let i = 1;
      r.step(5, { s, i }, "Initialisation : la somme part de 0, le compteur de 1.");
      for (;;) {
        r.step(6, {}, `Condition : i <= n, soit ${i} <= ${n} : ${cond(i <= n)}.${i <= n ? "" : " On sort de la boucle."}`);
        if (i > n) break;
        s += i;
        r.step(8, { s }, `s reçoit s + i = ${s - i} + ${i} = ${s}.`);
        i += 1;
        r.step(9, { i }, `i augmente de 1 : il vaut ${i}.`);
      }
      r.print(11, `s=${s}`);
      r.step(12, {}, `Fin : 1 + 2 + … + ${n} = ${s}.`);
      return r.steps;
    },
  },

  "trace-factorielle": {
    title: "Factorielle n! = 1 × 2 × … × n (boucle Tant que)",
    description: "Le produit part de 1, l'élément neutre de la multiplication.",
    lines: [
      "Algorithme factorielle;",
      "Var i, n, f : entier;",
      "Début",
      "  Ecrire('Entrer la valeur de n : ');",
      "  Lire(n);",
      "  f <- 1; i <- 1;",
      "  Tant que i <= n faire",
      "  Début",
      "    f <- f * i;",
      "    i <- i + 1;",
      "  Fin;",
      "  Ecrire(n, '! = ', f);",
      "Fin.",
    ],
    variables: ["n", "i", "f"],
    inputs: [{ name: "n", label: "Valeur de n", kind: "int", value: "5" }],
    run: (inputs) => {
      const n = int(inputs.n, "n", 0, 12);
      const r = new Recorder(["n", "i", "f"]);
      r.step(2, {}, "Début.");
      r.print(3, "Entrer la valeur de n : ");
      r.read(4, { n }, String(n));
      let f = 1;
      let i = 1;
      r.step(5, { f, i });
      for (;;) {
        r.step(6, {}, `Condition : ${i} <= ${n} : ${cond(i <= n)}.${i <= n ? "" : " Sortie de la boucle."}`);
        if (i > n) break;
        f *= i;
        r.step(8, { f }, `f reçoit f * i = ${f / i} × ${i} = ${f}.`);
        i += 1;
        r.step(9, { i });
      }
      r.print(11, `${n}! = ${f}`);
      r.step(12, {}, n === 0 ? "Fin : par convention 0! = 1, et la boucle ne s'exécute pas." : "Fin.");
      return r.steps;
    },
  },

  "trace-pgcd": {
    title: "PGCD par la méthode d'Euclide (divisions successives)",
    description: "On divise a par b, puis b par le reste, jusqu'à obtenir un reste nul : le dernier diviseur est le PGCD.",
    lines: [
      "Algorithme pgcd;",
      "Var a, b, r : entier;",
      "Début",
      "  Ecrire('Entrer a et b avec b non nul : ');",
      "  Lire(a, b);",
      "  Tantque (b <> 0) faire",
      "  Début",
      "    r <- a mod b;",
      "    a <- b;",
      "    b <- r;",
      "  Fin;",
      "  Ecrire('PGCD=', a);",
      "Fin.",
    ],
    variables: ["a", "b", "r"],
    inputs: [
      { name: "a", label: "a", kind: "int", value: "84" },
      { name: "b", label: "b (non nul)", kind: "int", value: "36" },
    ],
    run: (inputs) => {
      let a = int(inputs.a, "a", 1, 100_000);
      let b = int(inputs.b, "b", 1, 100_000);
      const r = new Recorder(["a", "b", "r"]);
      r.step(2, {}, "Début.");
      r.print(3, "Entrer a et b avec b non nul : ");
      r.read(4, { a, b }, `${a} ${b}`);
      for (;;) {
        r.step(5, {}, `Condition : b <> 0, soit ${b} <> 0 : ${cond(b !== 0)}.`);
        if (b === 0) break;
        const rest = a % b;
        r.step(7, { r: rest }, `r reçoit le reste de la division de ${a} par ${b} : ${a} = ${b} × ${Math.floor(a / b)} + ${rest}.`);
        a = b;
        r.step(8, { a });
        b = rest;
        r.step(9, { b });
      }
      r.print(11, `PGCD=${a}`);
      r.step(12, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-pgcd-differences": {
    title: "PGCD par différences successives",
    description: "PGCD(a, b) = PGCD(a - b, b) si a > b, et PGCD(a, b - a) sinon, jusqu'à ce que a = b.",
    lines: [
      "Algorithme pgcd;",
      "Var a, b : entier;",
      "Début",
      "  Ecrire('Entrer a et b : ');",
      "  Lire(a, b);",
      "  Tantque (a <> b) faire",
      "    Si (a > b) alors a <- a - b",
      "    sinon b <- b - a;",
      "  Ecrire('PGCD=', a);",
      "Fin.",
    ],
    variables: ["a", "b"],
    inputs: [
      { name: "a", label: "a", kind: "int", value: "84" },
      { name: "b", label: "b", kind: "int", value: "36" },
    ],
    run: (inputs) => {
      let a = int(inputs.a, "a", 1, 5_000);
      let b = int(inputs.b, "b", 1, 5_000);
      const r = new Recorder(["a", "b"]);
      r.step(2, {}, "Début.");
      r.print(3, "Entrer a et b : ");
      r.read(4, { a, b }, `${a} ${b}`);
      for (;;) {
        r.step(5, {}, `Condition : a <> b, soit ${a} <> ${b} : ${cond(a !== b)}.`);
        if (a === b) break;
        if (a > b) {
          a -= b;
          r.step(6, { a }, `${a + b} > ${b} : a reçoit a - b = ${a}.`);
        } else {
          b -= a;
          r.step(7, { b }, `${a} < ${b + a} : b reçoit b - a = ${b}.`);
        }
      }
      r.print(8, `PGCD=${a}`);
      r.step(9, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-max": {
    title: "Le plus grand de trois nombres (méthode du maximum provisoire)",
    description: "On suppose que a est le maximum, puis on le remplace dès qu'une valeur plus grande se présente.",
    lines: [
      "Algorithme comparaison;",
      "Var a, b, c, Max : entier;",
      "Début",
      "  Ecrire('Entrer a, b et c : ');",
      "  Lire(a, b, c);",
      "  Max <- a;",
      "  Si (b > Max) alors Max <- b;",
      "  Si (c > Max) alors Max <- c;",
      "  Ecrire('Max=', Max);",
      "Fin.",
    ],
    variables: ["a", "b", "c", "Max"],
    inputs: [
      { name: "a", label: "a", kind: "int", value: "7" },
      { name: "b", label: "b", kind: "int", value: "15" },
      { name: "c", label: "c", kind: "int", value: "9" },
    ],
    run: (inputs) => {
      const a = int(inputs.a, "a");
      const b = int(inputs.b, "b");
      const c = int(inputs.c, "c");
      const r = new Recorder(["a", "b", "c", "Max"]);
      r.step(2, {}, "Début.");
      r.print(3, "Entrer a, b et c : ");
      r.read(4, { a, b, c }, `${a} ${b} ${c}`);
      let max = a;
      r.step(5, { Max: max }, "On considère a priori que le maximum est a.");
      if (b > max) {
        max = b;
        r.step(6, { Max: max }, `${b} > ${a} : vrai, Max reçoit b.`);
      } else r.step(6, {}, `${b} > ${max} : faux, Max ne change pas.`);
      if (c > max) {
        const old = max;
        max = c;
        r.step(7, { Max: max }, `${c} > ${old} : vrai, Max reçoit c.`);
      } else r.step(7, {}, `${c} > ${max} : faux, Max ne change pas.`);
      r.print(8, `Max=${max}`);
      r.step(9, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-chiffres": {
    title: "Nombre de chiffres d'un entier",
    description: "On divise par 10 (division entière) jusqu'à arriver à 0, en comptant les divisions.",
    lines: [
      "Algorithme nb_chiffres;",
      "Var nombre, aux, compteur : entier;",
      "Début",
      "  Ecrire('Entrez un nombre entier : ');",
      "  Lire(nombre);",
      "  compteur <- 0;",
      "  Si (nombre = 0) alors compteur <- 1",
      "  Sinon Début",
      "    aux <- nombre;",
      "    Si (aux < 0) alors aux <- -aux;",
      "    Tant que (aux <> 0) faire",
      "    Début aux <- aux div 10; compteur <- compteur + 1; Fin;",
      "  Fin;",
      "  Ecrire('Le nombre ', nombre, ' contient ', compteur, ' chiffre(s)');",
      "Fin.",
    ],
    variables: ["nombre", "aux", "compteur"],
    inputs: [{ name: "nombre", label: "Nombre", kind: "int", value: "-2025" }],
    run: (inputs) => {
      const nombre = int(inputs.nombre, "Le nombre", -999_999_999, 999_999_999);
      const r = new Recorder(["nombre", "aux", "compteur"]);
      r.step(2, {}, "Début.");
      r.print(3, "Entrez un nombre entier : ");
      r.read(4, { nombre }, String(nombre));
      let compteur = 0;
      r.step(5, { compteur });
      if (nombre === 0) {
        compteur = 1;
        r.step(6, { compteur }, "Cas particulier : 0 s'écrit avec un chiffre.");
      } else {
        r.step(6, {}, "nombre = 0 : faux, on passe au Sinon.");
        let aux = nombre;
        r.step(8, { aux }, "aux est une copie : nombre reste intact pour l'affichage.");
        if (aux < 0) {
          aux = -aux;
          r.step(9, { aux }, "Le signe ne compte pas : on travaille sur la valeur absolue.");
        } else r.step(9, {}, "aux < 0 : faux.");
        for (;;) {
          r.step(10, {}, `Condition : aux <> 0, soit ${aux} <> 0 : ${cond(aux !== 0)}.`);
          if (aux === 0) break;
          aux = Math.trunc(aux / 10);
          compteur += 1;
          r.step(11, { aux, compteur }, `Division entière par 10 : un chiffre de moins à droite. compteur = ${compteur}.`);
        }
      }
      r.print(13, `Le nombre ${nombre} contient ${compteur} chiffre(s)`);
      r.step(14, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-premier": {
    title: "Le nombre n est-il premier ?",
    description: "On cherche un diviseur entre 2 et n - 1 ; dès qu'on en trouve un, break arrête la boucle.",
    lines: [
      "Algorithme premier;",
      "Var n, i : entier; estPremier : booléen;",
      "Début",
      "  Ecrire('Entrez un nombre : '); Lire(n);",
      "  estPremier <- vrai;",
      "  Si (n <= 1) alors estPremier <- faux",
      "  Sinon",
      "    Pour i <- 2 à n - 1 faire",
      "      Si (n mod i = 0) alors",
      "      Début estPremier <- faux; break; Fin;",
      "  Si estPremier alors Ecrire(n, ' est un nombre premier.')",
      "  Sinon Ecrire(n, ' n''est pas un nombre premier.');",
      "Fin.",
    ],
    variables: ["n", "i", "estPremier"],
    inputs: [{ name: "n", label: "n", kind: "int", value: "21" }],
    run: (inputs) => {
      const n = int(inputs.n, "n", -100, 400);
      const r = new Recorder(["n", "i", "estPremier"]);
      r.step(2, {}, "Début.");
      r.screen.push("Entrez un nombre : ");
      r.read(3, { n }, String(n));
      let premier = true;
      r.step(4, { estPremier: true }, "On suppose n premier tant qu'aucun diviseur n'est trouvé.");
      if (n <= 1) {
        premier = false;
        r.step(5, { estPremier: false }, "Un nombre inférieur ou égal à 1 n'est pas premier.");
      } else {
        r.step(5, {}, `${n} <= 1 : faux.`);
        for (let i = 2; i < n; i++) {
          r.step(7, { i }, `i prend la valeur ${i}.`);
          const divides = n % i === 0;
          r.step(8, {}, `${n} mod ${i} = ${n % i} : ${divides ? "i divise n" : "i ne divise pas n"}.`);
          if (divides) {
            premier = false;
            r.step(9, { estPremier: false }, "Un diviseur est trouvé : break quitte la boucle immédiatement.");
            break;
          }
        }
      }
      if (premier) r.print(10, `${n} est un nombre premier.`);
      else r.print(11, `${n} n'est pas un nombre premier.`);
      r.step(12, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-recherche": {
    title: "Rechercher une valeur x dans un tableau",
    description: "On avance tant qu'on n'a ni atteint la fin du tableau, ni trouvé x. Les indices commencent à 0, comme en C.",
    lines: [
      "Algorithme recherche;",
      "Var T : Tableau[0..n-1] de réels; x : réel; i, n : entier;",
      "Début",
      "  (* T et n sont déjà lus *)",
      "  Ecrire('Entrer la valeur x à chercher : '); Lire(x);",
      "  i <- 0;",
      "  Tant que (i < n ET T[i] <> x) faire",
      "    i <- i + 1;",
      "  Si (i < n) alors Ecrire('trouvée à la position ', i + 1)",
      "  Sinon Ecrire('ne se trouve pas dans T');",
      "Fin.",
    ],
    variables: ["T", "n", "x", "i"],
    inputs: [
      { name: "T", label: "Tableau T", kind: "list", value: "10 3 2 5 0 20 15 22" },
      { name: "x", label: "Valeur x", kind: "int", value: "0" },
    ],
    run: (inputs) => {
      const T = list(inputs.T, "T");
      const x = int(inputs.x, "x");
      const n = T.length;
      const r = new Recorder(["T", "n", "x", "i"]);
      r.step(3, { T, n }, `Le tableau contient ${n} éléments, d'indice 0 à ${n - 1}.`);
      r.screen.push("Entrer la valeur x à chercher : ");
      r.read(4, { x }, String(x));
      let i = 0;
      r.step(5, { i });
      for (;;) {
        const inside = i < n;
        const different = inside && T[i] !== x;
        r.step(
          6,
          {},
          inside
            ? `i < n (${i} < ${n}) : vrai ; T[${i}] = ${T[i]} ${different ? "≠" : "="} ${x}. ${different ? "On continue." : "Trouvé : on sort."}`
            : `i < n (${i} < ${n}) : faux, on a parcouru tout le tableau.`,
        );
        if (!different) break;
        i += 1;
        r.step(7, { i });
      }
      if (i < n) r.print(8, `la valeur ${x} est trouvée à la position ${i + 1}`, "La position affichée commence à 1 : on ajoute 1 à l'indice.");
      else r.print(9, `la valeur ${x} ne se trouve pas dans T`);
      r.step(10, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-minmax": {
    title: "Minimum et maximum d'un tableau",
    description: "min et max partent du premier élément, puis chaque élément suivant est comparé aux deux.",
    lines: [
      "Algo minmax;",
      "Var i, min, max : entier; T : Tableau[1..n] d'entiers;",
      "Début",
      "  (* T est déjà lu *)",
      "  min <- T[1]; max <- T[1];",
      "  Pour i <- 2 à n faire",
      "  Début",
      "    Si (T[i] < min) alors min <- T[i];",
      "    Si (T[i] > max) alors max <- T[i];",
      "  Fin;",
      "  Ecrire('Le min est : ', min, ' Le max est : ', max);",
      "Fin.",
    ],
    variables: ["T", "i", "min", "max"],
    inputs: [{ name: "T", label: "Tableau T", kind: "list", value: "12 1 5 22 13" }],
    run: (inputs) => {
      const T = list(inputs.T, "T");
      const r = new Recorder(["T", "i", "min", "max"]);
      r.step(3, { T }, "Ici, les indices vont de 1 à n, comme dans le pseudo-code du support.");
      let min = T[0];
      let max = T[0];
      r.step(4, { min, max }, "Le premier élément est à la fois le plus petit et le plus grand vu jusqu'ici.");
      for (let i = 2; i <= T.length; i++) {
        const v = T[i - 1];
        r.step(5, { i }, `i = ${i} : on examine T[${i}] = ${v}.`);
        if (v < min) {
          min = v;
          r.step(7, { min }, `${v} < ancien min : min reçoit ${v}.`);
        } else r.step(7, {}, `${v} < ${min} : faux.`);
        if (v > max) {
          max = v;
          r.step(8, { max }, `${v} > ancien max : max reçoit ${v}.`);
        } else r.step(8, {}, `${v} > ${max} : faux.`);
      }
      r.print(10, `Le min est : ${min} Le max est : ${max}`);
      r.step(11, {}, "Fin.");
      return r.steps;
    },
  },

  "trace-zeros": {
    title: "Éliminer les valeurs nulles d'un tableau",
    description: "L'indice p marque la prochaine case libre : chaque valeur non nulle y est recopiée.",
    lines: [
      "(* T et n sont déjà lus *)",
      "p <- 0; i <- 0;",
      "Tant que (i < n) faire",
      "Début",
      "  Si (T[i] <> 0) alors",
      "  Début T[p] <- T[i]; p <- p + 1; Fin;",
      "  i <- i + 1;",
      "Fin;",
      "Ecrire('Tableau final : ', T[0..p-1]);",
    ],
    variables: ["T", "n", "i", "p"],
    inputs: [{ name: "T", label: "Tableau T", kind: "list", value: "10 0 0 8 0 2 0 0" }],
    run: (inputs) => {
      const T = list(inputs.T, "T");
      const n = T.length;
      const r = new Recorder(["T", "n", "i", "p"]);
      r.step(0, { T, n });
      let p = 0;
      let i = 0;
      r.step(1, { p, i });
      for (;;) {
        r.step(2, {}, `i < n : ${i} < ${n} : ${cond(i < n)}.`);
        if (i >= n) break;
        if (T[i] !== 0) {
          r.step(4, {}, `T[${i}] = ${T[i]} est non nul : on le garde.`);
          T[p] = T[i];
          p += 1;
          r.step(5, { T, p }, `Recopié en T[${p - 1}] ; p vaut maintenant ${p}.`);
        } else r.step(4, {}, `T[${i}] = 0 : on l'ignore.`);
        i += 1;
        r.step(6, { i });
      }
      r.print(8, `Tableau final : ${T.slice(0, p).join(" ")}`, `Les ${p} premières cases contiennent les valeurs non nulles, dans l'ordre.`);
      return r.steps;
    },
  },

  "trace-insertion": {
    title: "Insérer une valeur à une position donnée",
    description: "On décale d'abord les éléments vers la droite, en partant de la fin, pour libérer la case.",
    lines: [
      "(* T, n, val et p sont déjà lus ; 1 <= p <= n + 1 *)",
      "Pour i <- n à p faire (* en décroissant *)",
      "  T[i] <- T[i-1];",
      "T[p-1] <- val;",
      "n <- n + 1;",
      "Ecrire('Tableau après insertion : ', T);",
    ],
    variables: ["T", "n", "val", "p", "i"],
    inputs: [
      { name: "T", label: "Tableau T", kind: "list", value: "1 2 3 4 5 6 7 8" },
      { name: "val", label: "Valeur à insérer", kind: "int", value: "10" },
      { name: "p", label: "Position p", kind: "int", value: "3" },
    ],
    run: (inputs) => {
      const T: (number | string)[] = list(inputs.T, "T", 11);
      const val = int(inputs.val, "La valeur");
      const n0 = T.length;
      const p = int(inputs.p, "La position", 1, n0 + 1);
      const r = new Recorder(["T", "n", "val", "p", "i"]);
      r.step(0, { T, n: n0, val, p });
      T.push("");
      for (let i = n0; i > p - 1; i--) {
        T[i] = T[i - 1];
        r.step(2, { i, T }, `T[${i}] reçoit T[${i - 1}] = ${T[i]}.`);
      }
      T[p - 1] = val;
      r.step(3, { T }, `La case d'indice ${p - 1} (position ${p}) reçoit ${val}.`);
      r.step(4, { n: n0 + 1 }, "Le tableau compte un élément de plus.");
      r.print(5, `Tableau après insertion : ${T.join(" ")}`);
      return r.steps;
    },
  },

  "trace-miroir": {
    title: "Le mot miroir d'une chaîne de caractères",
    description: "miroir[i] reçoit le caractère situé à la même distance de la fin du mot : mot[n - i - 1].",
    lines: [
      "Lire(mot);",
      "n <- longueur(mot);",
      "Pour i <- 0 à n - 1 faire",
      "  miroir[i] <- mot[n - i - 1];",
      "miroir[n] <- '\\0'; (* fin de chaîne *)",
      "Ecrire('Le mot miroir est : ', miroir);",
    ],
    variables: ["mot", "n", "i", "miroir"],
    inputs: [{ name: "mot", label: "Mot", kind: "text", value: "taratata" }],
    run: (inputs) => {
      const mot = inputs.mot.trim();
      if (!mot) throw new Error("Saisissez un mot.");
      if (mot.length > 16) throw new Error("16 caractères au plus.");
      const r = new Recorder(["mot", "n", "i", "miroir"]);
      r.read(0, { mot: [...mot] }, mot);
      const n = mot.length;
      r.step(1, { n }, `Le mot compte ${n} caractères.`);
      const miroir: string[] = [];
      for (let i = 0; i < n; i++) {
        miroir[i] = mot[n - i - 1];
        r.step(3, { i, miroir }, `miroir[${i}] reçoit mot[${n - i - 1}] = '${mot[n - i - 1]}'.`);
      }
      r.step(4, { miroir: [...miroir, "\\0"] }, "Sans ce caractère '\\0', la chaîne n'aurait pas de fin en C.");
      r.print(5, `Le mot miroir est : ${miroir.join("")}`);
      return r.steps;
    },
  },
};

export const TRACE_KEYS = Object.keys(TRACES);
