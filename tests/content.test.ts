import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import initSqlJs from "sql.js";
import { formation } from "../lib/content";
import { SAMPLE_DATABASES } from "../lib/content/databases";
import { FIGURES, FIGURE_KEYS } from "../lib/content/figures";
import { ILLUSTRATION_KEYS } from "../lib/content/illustration-keys";
import { PHOTOS, PHOTO_KEYS } from "../lib/content/photos";
import { buildSeedSql, lit, validateFormation } from "../lib/content/seed-sql";
import { TRACES } from "../lib/content/traces";

const lessons = formation.modules.flatMap((m) => m.chapters.flatMap((c) => c.lessons));
const evaluated = formation.modules.filter((m) => m.exam);

/** Tous les textes Markdown du cours : leçons, exemples, erreurs, exercices et corrections. */
const markdown = lessons.flatMap((l) => [l.body, l.examples ?? "", l.pitfalls ?? "", ...l.exercises.flatMap((e) => [e.instructions, e.correction])]);

describe("contenu pédagogique", () => {
  it("respecte toutes les règles d'intégrité", () => {
    assert.deepEqual(validateFormation(formation), []);
  });

  it("propose 16 modules et 64 leçons", () => {
    assert.equal(formation.modules.length, 16);
    assert.equal(lessons.length, 64);
  });

  it("chaque module évalué propose un QCM et une évaluation", () => {
    assert.equal(evaluated.length, 15);
    for (const m of evaluated) {
      assert.ok(m.quiz && m.quiz.questions.length >= 6, m.slug);
      assert.ok(m.exam && m.exam.questions.length >= 10, m.slug);
      assert.equal(m.exam.kind, "module_exam");
    }
  });

  it("le module de révision ne propose que des exercices", () => {
    const revision = formation.modules.at(-1);
    assert.equal(revision?.slug, "exercices-revision");
    assert.equal(revision?.quiz, undefined);
    assert.equal(revision?.exam, undefined);
    assert.ok((revision?.chapters.flatMap((c) => c.lessons).flatMap((l) => l.exercises).length ?? 0) >= 15);
  });

  it("chaque leçon porte ses définitions, ses exemples et ses questions", () => {
    for (const l of lessons) {
      assert.match(l.sourcePages, /^(ASD1|SQL) \d/, l.slug);
      assert.ok(l.definitions && l.definitions.length > 0, `${l.slug} : définitions`);
      assert.ok(l.examples?.trim(), `${l.slug} : exemple`);
      assert.ok(l.pitfalls?.trim(), `${l.slug} : erreurs courantes`);
      assert.ok(l.check && l.check.length >= 2, `${l.slug} : compréhension`);
    }
  });

  it("chaque exercice a un objectif et un niveau", () => {
    for (const e of lessons.flatMap((l) => l.exercises)) {
      assert.ok(e.objective?.trim(), e.ref);
      assert.ok(e.difficulty, e.ref);
    }
  });

  it("chaque question d'évaluation renvoie à une leçon à revoir", () => {
    const slugs = new Set(lessons.map((l) => l.slug));
    for (const m of evaluated) {
      for (const q of [...(m.quiz?.questions ?? []), ...(m.exam?.questions ?? [])]) {
        assert.ok(q.lessonSlug && slugs.has(q.lessonSlug), q.ref);
        assert.ok(q.difficulty, q.ref);
      }
    }
  });

  it("le programme couvre toutes les pages de cours des deux supports", () => {
    const pages: Record<string, Set<number>> = { ASD1: new Set(), SQL: new Set() };
    for (const l of lessons) {
      const [, support, ranges] = l.sourcePages.match(/^(ASD1|SQL) (.+)$/)!;
      for (const part of ranges.split(",")) {
        const [a, b] = part.trim().split("-").map(Number);
        for (let p = a; p <= (b ?? a); p++) pages[support].add(p);
      }
    }
    const missing = (support: string, from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((p) => !pages[support].has(p));
    // Pages 23 et 24 du polycopié : la page de titre et la liste des tableaux du chapitre 3.
    assert.deepEqual(missing("ASD1", 5, 125).filter((p) => p !== 23 && p !== 24), []);
    assert.deepEqual(missing("SQL", 4, 63), []);
  });

  it("les examens transversaux portent sur les bons modules", () => {
    assert.equal(formation.finalExam.modules.length, 15);
    assert.equal(formation.finalExam.grantsCertificate, true);
    assert.equal(formation.intermediateExam.modules.length, 9);
    assert.ok(!formation.intermediateExam.grantsCertificate);
    assert.ok(!formation.finalExam.modules.includes("exercices-revision"));
  });
});

describe("requêtes SQL du cours", () => {
  it("chaque requête s'exécute sur la base d'exemple, et seules les démonstrations d'erreur échouent", async () => {
    const SQL = await initSqlJs();
    let count = 0;
    for (const text of markdown) {
      for (const [, lang, query] of text.matchAll(/```(sql[\w-]*)\n([\s\S]*?)```/g)) {
        const flags = lang.split("-").slice(1);
        if (flags.includes("syntaxe")) continue;
        const db = new SQL.Database();
        db.run(SAMPLE_DATABASES[flags.includes("playlists") ? "playlists" : "festival"].sql);
        let error: unknown = null;
        try {
          db.exec(query);
        } catch (e) {
          error = e;
        }
        db.close();
        assert.equal(error !== null, flags.includes("erreur"), `${lang} : ${query.slice(0, 120)} ${error ?? ""}`);
        count++;
      }
    }
    assert.ok(count > 100, `${count} requêtes`);
  });

  it("reproduit les résultats du support sur la base festival", async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    db.run(SAMPLE_DATABASES.festival.sql);
    const value = (q: string) => db.exec(q)[0].values;
    assert.deepEqual(value("SELECT COUNT(*), SUM(cachet), MIN(cachet), MAX(cachet) FROM Participation"), [[22, 1304000, 25000, 120000]]);
    assert.deepEqual(
      value(
        "SELECT c.ville, SUM(p.cachet) AS t FROM Participation p JOIN Concert c ON p.id_concert = c.id_concert WHERE c.date >= '2025-07-20' GROUP BY c.ville HAVING SUM(p.cachet) > 80000 ORDER BY t DESC",
      ),
      [["Lyon", 180000], ["Lille", 166000], ["Marseille", 97000]],
    );
    assert.deepEqual(
      value("SELECT s.nom FROM Spectateur s WHERE NOT EXISTS (SELECT 1 FROM Spectateur p WHERE p.id_parrain = s.id_spectateur)").flat(),
      ["Alice", "Chloé", "Gaëlle", "Hugo", "Inès", "Zoé", "Karim"],
    );
    assert.equal(db.exec("SELECT nom FROM Spectateur WHERE id_spectateur NOT IN (SELECT id_parrain FROM Spectateur)").length, 0);
    db.close();
  });
});

describe("entraînements et illustrations", () => {
  it("chaque trace s'exécute avec ses valeurs par défaut", () => {
    for (const [key, program] of Object.entries(TRACES)) {
      const inputs = Object.fromEntries((program.inputs ?? []).map((i) => [i.name, i.value]));
      const steps = program.run(inputs);
      assert.ok(steps.length > 2, key);
      for (const step of steps) assert.ok(step.line >= 0 && step.line < program.lines.length, `${key} : ligne ${step.line}`);
    }
  });

  it("la trace de la permutation échange bien les valeurs", () => {
    const last = TRACES["trace-permutation"].run({}).at(-1)!;
    assert.deepEqual(last.vars, { x: 32, y: 12 });
  });

  it("chaque schéma déclaré est dessiné", () => {
    const source = ["algo", "bd", "machine"]
      .map((f) => readFileSync(join(process.cwd(), "components", "course", "illus", `${f}.tsx`), "utf8"))
      .join("\n");
    for (const key of ILLUSTRATION_KEYS) {
      const pattern = new RegExp(`(^|\\s)(${key}|"${key}"):\\s*\\(\\)\\s*=>`, "m");
      assert.match(source, pattern, key);
    }
  });

  it("les figures reprises des supports existent", () => {
    for (const key of FIGURE_KEYS) assert.ok(existsSync(join(process.cwd(), "public", FIGURES[key].file)), key);
  });
});

describe("photos", () => {
  it("toutes les images existent et sont créditées", () => {
    for (const key of PHOTO_KEYS) {
      const photo = PHOTOS[key];
      assert.ok(existsSync(join(process.cwd(), "public", photo.file)), photo.file);
      assert.ok(photo.alt.trim().length > 10, key);
      assert.ok(photo.author.trim(), key);
    }
  });

  it("chaque module a sa photo de couverture", () => {
    for (const m of formation.modules) assert.ok(m.coverImage, m.slug);
    assert.ok(formation.coverImage);
  });
});

describe("génération du SQL", () => {
  it("échappe les apostrophes", () => {
    assert.equal(lit("l'algorithme"), "'l''algorithme'");
    assert.equal(lit(null), "null");
    assert.equal(lit(12), "12");
    assert.equal(lit(true), "true");
  });

  it("conserve les références de l'examen final", () => {
    assert.match(buildSeedSql(formation), /'final-m1-e1'/);
    assert.doesNotMatch(buildSeedSql(formation), /'examen-final-m1-e1'/);
  });

  it("refuse un contenu invalide", () => {
    const broken = structuredClone(formation);
    const quiz = broken.modules[0].quiz;
    assert.ok(quiz);
    quiz.questions[0] = {
      ref: "casse",
      type: "single",
      prompt: "Question cassée ?",
      explanation: "Aucune bonne réponse.",
      options: [{ label: "A" }, { label: "B" }],
    };
    assert.throws(() => buildSeedSql(broken), /choix unique avec 0/);
  });

  it("refuse une leçon sans questions de compréhension", () => {
    const broken = structuredClone(formation);
    broken.modules[0].chapters[0].lessons[0].check = [];
    assert.throws(() => buildSeedSql(broken), /questions de compréhension manquantes/);
  });

  it("refuse une photo, une figure ou un entraînement inconnus", () => {
    for (const media of ["photo:inexistante", "figure:inexistante", "widget:inexistant"]) {
      const broken = structuredClone(formation);
      broken.modules[0].chapters[0].lessons[0].body += `\n\n![Test](${media})`;
      assert.throws(() => buildSeedSql(broken), /inconnue|inconnu/);
    }
  });
});
