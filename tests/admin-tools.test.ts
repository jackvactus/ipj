import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ADMIN_FEATURE_COUNT, ADMIN_FEATURES } from "../lib/admin-features";
import { auditContent, type QualityLesson } from "../lib/content-quality";
import { parseQuestionList, parseUserList } from "../lib/csv-import";
import { resolvePhotoKey } from "../lib/content/photos";

describe("catalogue des fonctions d'administration", () => {
  it("propose plus de 30 fonctions", () => {
    assert.ok(ADMIN_FEATURE_COUNT > 30, String(ADMIN_FEATURE_COUNT));
  });

  it("chaque fonction mène à une page qui existe", () => {
    for (const feature of ADMIN_FEATURES.flatMap((g) => g.features)) {
      assert.ok(existsSync(join(process.cwd(), "app", "(app)", feature.href, "page.tsx")), feature.href);
    }
  });

  it("aucune fonction n'est listée deux fois", () => {
    const labels = ADMIN_FEATURES.flatMap((g) => g.features.map((f) => f.label));
    assert.equal(new Set(labels).size, labels.length);
  });
});

describe("import de comptes", () => {
  it("lit les séparateurs d'un tableur français ou anglais", () => {
    const { users, problems } = parseUserList("Marie Dupont;marie@exemple.fr;étudiant\nPaul Martin,paul@exemple.fr,professeur\nAna Lima\tana@exemple.fr\tAdmin");
    assert.deepEqual(problems, []);
    assert.deepEqual(users.map((u) => u.role), ["student", "teacher", "admin"]);
  });

  it("accepte l'adresse en premier, et le rôle absent", () => {
    const { users } = parseUserList("marie@exemple.fr ; Marie Dupont");
    assert.deepEqual(users[0], { line: 1, name: "Marie Dupont", email: "marie@exemple.fr", role: "student" });
  });

  it("ignore une ligne de titres et les lignes vides", () => {
    const { users, problems } = parseUserList("Nom;Email;Rôle\n\nMarie;marie@exemple.fr;etudiant\n");
    assert.equal(users.length, 1);
    assert.deepEqual(problems, []);
  });

  it("signale les lignes invalides sans bloquer les autres", () => {
    const { users, problems } = parseUserList("Marie;pas-une-adresse\nPaul;paul@exemple.fr;pirate\nAna;ana@exemple.fr\nAna bis;ANA@exemple.fr");
    assert.equal(users.length, 1);
    assert.deepEqual(problems.map((p) => p.reason.split(" :")[0]), ["Adresse email invalide", "Rôle inconnu", "Adresse en double dans la liste"]);
  });

  it("refuse de dépasser la limite", () => {
    const list = Array.from({ length: 5 }, (_, i) => `Personne;p${i}@exemple.fr`).join("\n");
    const { users, problems } = parseUserList(list, 3);
    assert.equal(users.length, 3);
    assert.equal(problems.length, 2);
  });
});

describe("import de questions", () => {
  it("reconnaît le choix unique, le choix multiple et le vrai ou faux", () => {
    const { questions, problems } = parseQuestionList(
      "Une touche ? ; *Entrée ; Banane // Elle valide.\nDes périphériques ? ; *Souris ; *Clavier ; Table\nUn octet vaut 8 bits. ; *Vrai ; Faux",
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(questions.map((q) => q.type), ["single", "multiple", "true_false"]);
    assert.equal(questions[0].explanation, "Elle valide.");
    assert.deepEqual(questions[0].options, [{ label: "Entrée", is_correct: true }, { label: "Banane", is_correct: false }]);
  });

  it("refuse une question sans bonne réponse ou sans proposition", () => {
    const { questions, problems } = parseQuestionList("Une question ? ; Oui ; Non\nSeule ? ; *Oui\n;*Oui;Non");
    assert.equal(questions.length, 0);
    assert.deepEqual(problems.map((p) => p.reason), ["Marquez la bonne réponse avec un astérisque", "Il faut au moins deux propositions", "Il faut au moins deux propositions"]);
  });
});

describe("contrôle qualité", () => {
  const lesson = (patch: Partial<QualityLesson> = {}): QualityLesson => ({
    id: "l", title: "Leçon", body: "x".repeat(300), summary: "Résumé", objectives: ["Objectif"], recap: "À retenir",
    definitions: [{}], duration_minutes: 10, is_published: true, exercises: 1, ...patch,
  });

  it("ne signale rien pour une leçon complète", () => {
    assert.deepEqual(auditContent([lesson()], [], []), []);
  });

  it("signale d'abord ce qui bloque", () => {
    const issues = auditContent([lesson({ body: "court", objectives: [] })], [{ id: "a", title: "QCM", question_count: 10, is_published: true, questions: 4 }], []);
    assert.equal(issues[0].level, "bloquant");
    assert.ok(issues.some((i) => i.problem === "4 questions pour 10 demandées"));
    assert.equal(issues.at(-1)?.level, "a_ameliorer");
  });

  it("un texte court dans un brouillon n'est pas urgent", () => {
    const [issue] = auditContent([lesson({ body: "", is_published: false })], [], []);
    assert.equal(issue.level, "a_ameliorer");
  });

  it("signale les questions sans explication ni leçon liée", () => {
    const issues = auditContent([], [], [{ id: "q", prompt: "Question", assessment_id: "a", explanation: null, lesson_id: null }]);
    assert.equal(issues.length, 2);
  });
});

describe("photos retirées", () => {
  it("les anciennes clés restent lisibles, sans personne à l'image", () => {
    assert.equal(resolvePhotoKey("couple-ordinateur"), "portable-fenetre");
    assert.equal(resolvePhotoKey("mains-clavier"), "clavier-lumineux");
    assert.equal(resolvePhotoKey("aide-ordinateur"), "bureau-notes");
    assert.equal(resolvePhotoKey("inconnue"), null);
    assert.equal(resolvePhotoKey(null), null);
  });
});
