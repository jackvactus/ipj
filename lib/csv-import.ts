import type { Role } from "@/lib/types";

export type ImportedUser = { line: number; name: string; email: string; role: Role };
export type ImportProblem = { line: number; text: string; reason: string };

const ROLES: Record<string, Role> = {
  etudiant: "student", etudiante: "student", student: "student",
  enseignant: "teacher", enseignante: "teacher", professeur: "teacher", prof: "teacher", teacher: "teacher",
  administrateur: "admin", administratrice: "admin", admin: "admin",
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const plain = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Tableur enregistré en CSV : le séparateur dépend de la langue du logiciel. */
const separatorOf = (line: string) => (line.includes(";") ? ";" : line.includes("\t") ? "\t" : ",");
const cells = (line: string) => line.split(separatorOf(line)).map((cell) => cell.trim().replace(/^"(.*)"$/, "$1").trim());

/**
 * Lit une liste d'utilisateurs : une personne par ligne, « nom ; email ; rôle ».
 * Le rôle est facultatif (étudiant par défaut) et une ligne de titres est ignorée.
 */
export function parseUserList(text: string, max = 200) {
  const users: ImportedUser[] = [];
  const problems: ImportProblem[] = [];
  const seen = new Set<string>();

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    if (!raw.trim()) return;
    const [first = "", second = "", third = ""] = cells(raw);
    const [name, email] = first.includes("@") ? [second, first] : [first, second];

    if (index === 0 && !email.includes("@") && /nom|name|email|mail/i.test(raw)) return;
    if (!EMAIL.test(email)) {
      problems.push({ line, text: raw.trim(), reason: "Adresse email invalide" });
      return;
    }
    const role = third ? ROLES[plain(third)] : "student";
    if (!role) {
      problems.push({ line, text: raw.trim(), reason: `Rôle inconnu : ${third}` });
      return;
    }
    const key = email.toLowerCase();
    if (seen.has(key)) {
      problems.push({ line, text: raw.trim(), reason: "Adresse en double dans la liste" });
      return;
    }
    if (users.length >= max) {
      problems.push({ line, text: raw.trim(), reason: `Limite de ${max} comptes par import atteinte` });
      return;
    }
    seen.add(key);
    users.push({ line, name: name || email.split("@")[0], email: key, role });
  });

  return { users, problems };
}

export type ImportedQuestion = {
  line: number;
  prompt: string;
  type: "single" | "multiple" | "true_false";
  explanation: string | null;
  options: { label: string; is_correct: boolean }[];
};

/**
 * Lit des questions : une par ligne, « Énoncé ; *Bonne réponse ; Mauvaise réponse ».
 * L'astérisque marque chaque bonne réponse, et « // » introduit l'explication.
 */
export function parseQuestionList(text: string, max = 100) {
  const questions: ImportedQuestion[] = [];
  const problems: ImportProblem[] = [];

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    if (!raw.trim()) return;
    const [content, ...notes] = raw.split("//");
    const parts = content.split(";").map((part) => part.trim()).filter(Boolean);
    const [prompt, ...answers] = parts;

    if (!prompt || prompt.length < 3) {
      problems.push({ line, text: raw.trim(), reason: "Énoncé manquant" });
      return;
    }
    if (answers.length < 2) {
      problems.push({ line, text: raw.trim(), reason: "Il faut au moins deux propositions" });
      return;
    }
    if (answers.length > 10) {
      problems.push({ line, text: raw.trim(), reason: "Dix propositions au maximum" });
      return;
    }
    const options = answers.map((answer) => ({
      label: answer.replace(/^\*\s*/, ""),
      is_correct: answer.startsWith("*"),
    }));
    const correct = options.filter((o) => o.is_correct).length;
    if (correct === 0) {
      problems.push({ line, text: raw.trim(), reason: "Marquez la bonne réponse avec un astérisque" });
      return;
    }
    if (questions.length >= max) {
      problems.push({ line, text: raw.trim(), reason: `Limite de ${max} questions par import atteinte` });
      return;
    }
    const labels = options.map((o) => plain(o.label)).sort().join();
    questions.push({
      line,
      prompt,
      type: labels === "faux,vrai" ? "true_false" : correct > 1 ? "multiple" : "single",
      explanation: notes.join("//").trim() || null,
      options,
    });
  });

  return { questions, problems };
}
