/**
 * Coloration syntaxique légère des blocs de code des leçons : pseudo-code (syntaxe
 * proche de Pascal, celle du support), langage C ou C++, et SQL. Pas de dépendance :
 * un simple découpage en jetons suffit pour ces trois langages.
 */

export type TokenKind = "kw" | "type" | "str" | "num" | "com" | "pre" | "fn" | "op" | "plain";
export type Token = { kind: TokenKind; text: string };

export type CodeLanguage = "algo" | "c" | "sql" | "console" | "text";

const C_KEYWORDS = new Set(
  "auto break case const continue default do else enum extern for goto if register return sizeof static struct switch typedef union volatile while using namespace true false NULL".split(" "),
);
const C_TYPES = new Set("char double float int long short signed unsigned void bool FILE size_t".split(" "));
const C_FUNCTIONS = new Set(
  "printf scanf getchar putchar puts gets fgets strlen strcpy strncpy strcat strncat strcmp strchr atoi atol atof itoa ltoa ultoa malloc exit pow sqrt fabs abs exp log log10 sin cos tan asin acos atan sinh cosh tanh floor ceil main cin cout endl".split(" "),
);

const ALGO_KEYWORDS = new Set(
  [
    "algorithme", "algo", "const", "type", "var", "début", "debut", "fin", "si", "alors", "sinon", "tant", "tantque", "que",
    "faire", "pour", "à", "a", "répéter", "repeter", "jusqu'à", "jusqua", "cas", "parmi", "mod", "div", "et", "ou", "non",
    "de", "tableau", "fonction", "procédure", "retourner",
  ].map((w) => w.toLowerCase()),
);
const ALGO_TYPES = new Set(
  ["entier", "entiers", "réel", "réels", "reel", "caractère", "caractères", "caractere", "booléen", "booleen", "chaîne", "chaine", "vrai", "faux", "d'entiers", "dentiers"].map(
    (w) => w.toLowerCase(),
  ),
);
const ALGO_FUNCTIONS = new Set(["lire", "ecrire", "écrire"]);

const SQL_KEYWORDS = new Set(
  (
    "select from where and or not in exists between like is null order by asc desc limit offset distinct as join inner left right outer cross on " +
    "group having union intersect except all create table primary key foreign references insert into values update set delete cascade default " +
    "unique check constraint index view drop alter add case when then else end"
  ).split(" "),
);
const SQL_TYPES = new Set("integer int smallint bigint text char varchar float double real date numeric boolean".split(" "));
const SQL_FUNCTIONS = new Set("count sum avg min max group_concat upper lower length round abs".split(" "));

function push(tokens: Token[], kind: TokenKind, text: string) {
  const last = tokens[tokens.length - 1];
  if (last && last.kind === kind && kind === "plain") last.text += text;
  else tokens.push({ kind, text });
}

function tokenizeC(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let lineStart = true;
  while (i < code.length) {
    const rest = code.slice(i);
    const ch = code[i];
    if (lineStart && /^[ \t]*#/.test(rest)) {
      const end = rest.indexOf("\n");
      const line = end === -1 ? rest : rest.slice(0, end);
      // La directive, puis un éventuel commentaire en fin de ligne.
      const comment = line.search(/\/\/|\/\*/);
      push(tokens, "pre", comment === -1 ? line : line.slice(0, comment));
      if (comment !== -1) push(tokens, "com", line.slice(comment));
      i += line.length;
      continue;
    }
    if (ch === "\n") {
      push(tokens, "plain", ch);
      lineStart = true;
      i++;
      continue;
    }
    if (ch !== " " && ch !== "\t") lineStart = false;
    if (rest.startsWith("//")) {
      const end = rest.indexOf("\n");
      const text = end === -1 ? rest : rest.slice(0, end);
      push(tokens, "com", text);
      i += text.length;
    } else if (rest.startsWith("/*")) {
      const end = rest.indexOf("*/", 2);
      const text = end === -1 ? rest : rest.slice(0, end + 2);
      push(tokens, "com", text);
      i += text.length;
    } else if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < code.length && code[j] !== ch && code[j] !== "\n") j += code[j] === "\\" ? 2 : 1;
      push(tokens, "str", code.slice(i, j + 1));
      i = j + 1;
    } else if (/\d/.test(ch) || (ch === "." && /\d/.test(code[i + 1] ?? ""))) {
      const m = rest.match(/^(0x[\da-f]+|\d*\.?\d+(e[+-]?\d+)?)[a-z]*/i)!;
      push(tokens, "num", m[0]);
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(ch)) {
      const word = rest.match(/^[A-Za-z_]\w*/)![0];
      const kind: TokenKind = C_TYPES.has(word) ? "type" : C_KEYWORDS.has(word) ? "kw" : C_FUNCTIONS.has(word) ? "fn" : "plain";
      push(tokens, kind, word);
      i += word.length;
    } else if (/[-+*/%=<>!&|^~?:]/.test(ch)) {
      const op = rest.match(/^(<<|>>|<=|>=|==|!=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|->|[-+*/%=<>!&|^~?:])/)![0];
      push(tokens, "op", op);
      i += op.length;
    } else {
      push(tokens, "plain", ch);
      i++;
    }
  }
  return tokens;
}

function tokenizeAlgo(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < code.length) {
    const rest = code.slice(i);
    const ch = code[i];
    if (rest.startsWith("(*")) {
      const end = rest.indexOf("*)", 2);
      const text = end === -1 ? rest : rest.slice(0, end + 2);
      push(tokens, "com", text);
      i += text.length;
    } else if (rest.startsWith("//")) {
      const end = rest.indexOf("\n");
      const text = end === -1 ? rest : rest.slice(0, end);
      push(tokens, "com", text);
      i += text.length;
    } else if (ch === "'" || ch === '"') {
      // « jusqu'à » contient une apostrophe : ce n'est pas une chaîne.
      if (/jusqu$/i.test(code.slice(Math.max(0, i - 5), i))) {
        push(tokens, "kw", ch);
        i++;
        continue;
      }
      const end = code.indexOf(ch, i + 1);
      const stop = end === -1 || code.slice(i, end).includes("\n") ? code.indexOf("\n", i) : end + 1;
      const text = code.slice(i, stop === -1 ? code.length : stop);
      push(tokens, "str", text);
      i += text.length;
    } else if (/\d/.test(ch)) {
      const m = rest.match(/^\d+(\.\d+)?/)!;
      push(tokens, "num", m[0]);
      i += m[0].length;
    } else if (/[\p{L}_]/u.test(ch)) {
      const word = rest.match(/^[\p{L}_][\p{L}\d_]*/u)![0];
      const lower = word.toLowerCase();
      const kind: TokenKind = ALGO_TYPES.has(lower)
        ? "type"
        : ALGO_KEYWORDS.has(lower)
          ? "kw"
          : ALGO_FUNCTIONS.has(lower)
            ? "fn"
            : "plain";
      push(tokens, kind, word);
      i += word.length;
    } else if (rest.startsWith("<-") || rest.startsWith("←") || rest.startsWith(":=") || rest.startsWith("<>") || rest.startsWith("<=") || rest.startsWith(">=")) {
      const op = rest.startsWith("←") ? "←" : rest.slice(0, 2);
      push(tokens, "op", op);
      i += op.length;
    } else if (/[-+*/=<>≤≥≠]/.test(ch)) {
      push(tokens, "op", ch);
      i++;
    } else {
      push(tokens, "plain", ch);
      i++;
    }
  }
  return tokens;
}

function tokenizeSql(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < code.length) {
    const rest = code.slice(i);
    const ch = code[i];
    if (rest.startsWith("--")) {
      const end = rest.indexOf("\n");
      const text = end === -1 ? rest : rest.slice(0, end);
      push(tokens, "com", text);
      i += text.length;
    } else if (ch === "'") {
      let j = i + 1;
      while (j < code.length && !(code[j] === "'" && code[j + 1] !== "'")) j += code[j] === "'" ? 2 : 1;
      push(tokens, "str", code.slice(i, j + 1));
      i = j + 1;
    } else if (/\d/.test(ch)) {
      const m = rest.match(/^\d+(\.\d+)?/)!;
      push(tokens, "num", m[0]);
      i += m[0].length;
    } else if (/[\p{L}_]/u.test(ch)) {
      const word = rest.match(/^[\p{L}_][\p{L}\d_]*/u)![0];
      const lower = word.toLowerCase();
      const isCall = code[i + word.length] === "(";
      const kind: TokenKind =
        SQL_FUNCTIONS.has(lower) && isCall ? "fn" : SQL_KEYWORDS.has(lower) ? "kw" : SQL_TYPES.has(lower) ? "type" : "plain";
      push(tokens, kind, word);
      i += word.length;
    } else if (/[=<>!*]/.test(ch)) {
      const op = rest.match(/^(<>|<=|>=|!=|[=<>*])/)![0];
      push(tokens, "op", op);
      i += op.length;
    } else {
      push(tokens, "plain", ch);
      i++;
    }
  }
  return tokens;
}

export function tokenize(code: string, language: CodeLanguage): Token[] {
  switch (language) {
    case "c":
      return tokenizeC(code);
    case "algo":
      return tokenizeAlgo(code);
    case "sql":
      return tokenizeSql(code);
    default:
      return [{ kind: "plain", text: code }];
  }
}

/** Langue d'un bloc de code d'après sa classe Markdown (```c, ```algo, ```sql-playlists…). */
export function parseCodeLanguage(className: string | undefined): {
  language: CodeLanguage;
  runnable: boolean;
  database: "festival" | "playlists";
  label: string;
} {
  const raw = className?.match(/language-([\w-]+)/)?.[1]?.toLowerCase() ?? "text";
  const base = raw.split("-")[0];
  const variant = raw.slice(base.length + 1);
  if (base === "sql") {
    const flags = variant.split("-");
    return {
      language: "sql",
      runnable: !flags.includes("syntaxe"),
      database: flags.includes("playlists") ? "playlists" : "festival",
      label: flags.includes("syntaxe") ? "Syntaxe SQL" : flags.includes("erreur") ? "SQL · provoque une erreur" : "SQL",
    };
  }
  if (base === "c" || base === "cpp") return { language: "c", runnable: false, database: "festival", label: base === "cpp" ? "C++" : "Langage C" };
  if (base === "algo") return { language: "algo", runnable: false, database: "festival", label: "Pseudo-code" };
  if (base === "console") return { language: "console", runnable: false, database: "festival", label: "Exécution" };
  return { language: "text", runnable: false, database: "festival", label: "" };
}

/** Classes Tailwind de chaque type de jeton, lisibles en clair comme en sombre. */
export const TOKEN_CLASS: Record<TokenKind, string> = {
  kw: "text-[hsl(var(--code-kw))] font-bold",
  type: "text-[hsl(var(--code-type))]",
  str: "text-[hsl(var(--code-str))]",
  num: "text-[hsl(var(--code-num))]",
  com: "text-[hsl(var(--code-com))] italic",
  pre: "text-[hsl(var(--code-pre))]",
  fn: "text-[hsl(var(--code-fn))]",
  op: "text-[hsl(var(--code-op))]",
  plain: "",
};
