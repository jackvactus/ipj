import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { createDb, type Db } from "./helpers/db";

type Question = {
  id: string;
  type: string;
  options: { id: string; label: string; is_correct?: boolean }[];
};
type AttemptPayload = { status: string; questions: Question[] };

let db: Db;
let admin: string;
let teacher: string;
let student: string;
let other: string;
let examId: string;
let finalId: string;
let quizId: string;

async function assessmentId(ref: string) {
  const [row] = await db.root<{ id: string }>(`select id from public.assessments where ref = $1`, [ref]);
  return row.id;
}

async function start(uid: string, assessment: string) {
  const [row] = await db.as<{ id: string }>(uid, `select public.start_attempt($1) as id`, [assessment]);
  return row.id;
}

async function getAttempt(uid: string, attempt: string) {
  const [row] = await db.as<{ a: AttemptPayload }>(uid, `select public.get_attempt($1) as a`, [attempt]);
  return row.a;
}

/** Répond à toutes les questions, correctement ou non. */
async function answerAll(uid: string, attempt: string, correctly: boolean) {
  const payload = await getAttempt(uid, attempt);
  for (const q of payload.questions) {
    const opts = await db.root<{ id: string; is_correct: boolean }>(
      `select id, is_correct from public.question_options where question_id = $1`,
      [q.id],
    );
    const pick = correctly
      ? opts.filter((o) => o.is_correct).map((o) => o.id)
      : [opts.find((o) => !o.is_correct)!.id];
    await db.as(uid, `select public.save_answer($1, $2, $3::uuid[])`, [attempt, q.id, pick]);
  }
}

/** Accorde une permission, comme le ferait l'administrateur. */
async function grant(uid: string, code: string) {
  await db.root(`insert into public.user_permissions (user_id, permission_code) values ($1, $2)`, [uid, code]);
}

async function revoke(uid: string, code: string) {
  await db.root(`delete from public.user_permissions where user_id = $1 and permission_code = $2`, [uid, code]);
}

async function submit(uid: string, attempt: string) {
  const [row] = await db.as<{ r: { score: string | number; passed: boolean } }>(
    uid,
    `select public.submit_attempt($1) as r`,
    [attempt],
  );
  return row.r;
}

before(async () => {
  db = await createDb();
  admin = await db.createUser("admin@test.fr", "admin");
  teacher = await db.createUser("prof@test.fr", "teacher");
  student = await db.createUser("etudiant@test.fr");
  other = await db.createUser("autre@test.fr");
  await db.root(`insert into public.teacher_students (teacher_id, student_id) values ($1, $2)`, [teacher, student]);
  examId = await assessmentId("exam-histoire-informatique-algorithmique");
  quizId = await assessmentId("quiz-histoire-informatique-algorithmique");
  finalId = await assessmentId("examen-final");
});

describe("contenu injecté", () => {
  it("contient toute la formation", async () => {
    const [c] = await db.root<{ m: number; l: number; a: number; q: number }>(`
      select (select count(*)::int from public.modules) m,
             (select count(*)::int from public.lessons) l,
             (select count(*)::int from public.assessments) a,
             (select count(*)::int from public.questions) q`);
    assert.equal(c.m, 16);
    assert.equal(c.l, 64);
    // 15 QCM, 15 évaluations de module, 64 séries de compréhension, l'évaluation intermédiaire et l'examen final.
    assert.equal(c.a, 96);
    assert.ok(c.q > 400);
  });

  it("le seed est idempotent", async () => {
    const { buildSeedSql } = await import("../lib/content/seed-sql");
    const { formation } = await import("../lib/content");
    await db.pg.exec(`begin;\n${buildSeedSql(formation)}\ncommit;`);
    const [c] = await db.root<{ l: number; o: number }>(
      `select (select count(*)::int from public.lessons) l, (select count(*)::int from public.question_options where ref is null) o`,
    );
    assert.equal(c.l, 64);
    assert.equal(c.o, 0);
  });
});

describe("visiteur anonyme", () => {
  it("ne lit aucune table de contenu", async () => {
    await assert.rejects(db.as(null, `select * from public.lessons`));
    await assert.rejects(db.as(null, `select * from public.profiles`));
    await assert.rejects(db.as(null, `select * from public.questions`));
  });

  it("voit le programme public, sans le contenu des leçons", async () => {
    const [row] = await db.as<{ p: { modules: unknown[] } }>(
      null,
      `select public.get_public_program('algorithmique-bases-de-donnees') as p`,
    );
    assert.equal(row.p.modules.length, 16);
    assert.ok(!JSON.stringify(row.p).includes('"body"'));
  });

  it("peut envoyer un message de contact, mais pas le relire", async () => {
    await db.as(null, `insert into public.contact_messages (name, email, subject, message) values ('Jo', 'jo@test.fr', 'Salut', 'Un message assez long')`);
    await assert.rejects(db.as(null, `select * from public.contact_messages`));
  });

  it("ne peut pas démarrer une évaluation", async () => {
    await assert.rejects(db.as(null, `select public.start_attempt($1)`, [examId]));
  });
});

describe("étudiant", () => {
  it("lit les leçons publiées", async () => {
    const rows = await db.as(student, `select id from public.lessons`);
    assert.equal(rows.length, 64);
  });

  it("ne lit ni les questions ni les bonnes réponses", async () => {
    assert.equal((await db.as(student, `select id from public.questions`)).length, 0);
    assert.equal((await db.as(student, `select id from public.question_options`)).length, 0);
  });

  it("ne reçoit jamais is_correct ni l'explication pendant une tentative", async () => {
    const attempt = await start(student, quizId);
    const payload = await getAttempt(student, attempt);
    assert.ok(payload.questions.length > 0);
    const text = JSON.stringify(payload);
    assert.ok(!text.includes("is_correct"));
    assert.ok(!text.includes("explanation"));
    await assert.rejects(db.as(student, `select public.get_attempt_review($1)`, [attempt]));
    await submit(student, attempt);
  });

  it("ne peut pas écrire directement ses notes", async () => {
    await assert.rejects(db.as(student, `insert into public.attempts (user_id, assessment_id, status, score, passed) values ($1, $2, 'submitted', 100, true)`, [student, examId]));
    const attempt = await start(student, quizId);
    await db.as(student, `update public.attempts set score = 100, passed = true where id = $1`, [attempt]);
    const [row] = await db.root<{ score: string | null }>(`select score from public.attempts where id = $1`, [attempt]);
    assert.equal(row.score, null);
    await submit(student, attempt);
  });

  it("ne peut pas appeler la notation interne", async () => {
    const attempt = await start(student, quizId);
    await assert.rejects(db.as(student, `select public.finalize_attempt($1)`, [attempt]));
    await submit(student, attempt);
  });

  it("ne peut pas changer son rôle", async () => {
    await assert.rejects(db.as(student, `update public.profiles set role = 'admin' where id = $1`, [student]));
    await assert.rejects(db.as(student, `update public.profiles set is_active = false where id = $1`, [student]));
    await assert.rejects(db.as(student, `update public.profiles set can_manage_content = true where id = $1`, [student]));
    await db.as(student, `update public.profiles set full_name = 'Nouveau Nom' where id = $1`, [student]);
    const [p] = await db.root<{ role: string; full_name: string }>(`select role, full_name from public.profiles where id = $1`, [student]);
    assert.equal(p.role, "student");
    assert.equal(p.full_name, "Nouveau Nom");
  });

  it("n'accède pas aux données d'un autre étudiant", async () => {
    const [lesson] = await db.root<{ id: string }>(`select id from public.lessons limit 1`);
    await db.as(other, `insert into public.lesson_progress (user_id, lesson_id) values ($1, $2)`, [other, lesson.id]);
    const attempt = await start(other, quizId);

    assert.equal((await db.as(student, `select * from public.profiles where id = $1`, [other])).length, 0);
    assert.equal((await db.as(student, `select * from public.lesson_progress where user_id = $1`, [other])).length, 0);
    assert.equal((await db.as(student, `select * from public.attempts where user_id = $1`, [other])).length, 0);
    await assert.rejects(db.as(student, `select public.get_attempt($1)`, [attempt]));
    await assert.rejects(db.as(student, `select public.save_answer($1, $2, '{}'::uuid[])`, [attempt, lesson.id]));
    await assert.rejects(db.as(student, `select public.submit_attempt($1)`, [attempt]));
    await assert.rejects(db.as(student, `insert into public.lesson_progress (user_id, lesson_id) values ($1, $2)`, [other, lesson.id]));
    await submit(other, attempt);
  });

  it("n'accède ni au journal, ni aux statistiques, ni à l'édition", async () => {
    assert.equal((await db.as(student, `select * from public.audit_logs`)).length, 0);
    await assert.rejects(db.as(student, `select public.admin_stats()`));
    await assert.rejects(db.as(student, `select public.student_overview()`));
    await assert.rejects(db.as(student, `insert into public.formations (slug, title) values ('pirate', 'Pirate')`));
    await db.as(student, `update public.lessons set title = 'Piraté'`);
    assert.equal((await db.root(`select 1 from public.lessons where title = 'Piraté'`)).length, 0);
  });

  it("ne voit la correction d'un exercice qu'après l'avoir réalisé", async () => {
    const [ex] = await db.root<{ id: string }>(`select id from public.exercises where ref = 'ex-generations-1'`);
    assert.equal((await db.as(student, `select * from public.exercise_solutions where exercise_id = $1`, [ex.id])).length, 0);
    await db.as(student, `insert into public.exercise_completions (user_id, exercise_id) values ($1, $2)`, [student, ex.id]);
    assert.equal((await db.as(student, `select * from public.exercise_solutions where exercise_id = $1`, [ex.id])).length, 1);
  });
});

describe("évaluations", () => {
  it("calcule 100 % quand tout est juste, et corrige après soumission", async () => {
    const attempt = await start(student, examId);
    await answerAll(student, attempt, true);
    const r = await submit(student, attempt);
    assert.equal(Number(r.score), 100);
    assert.equal(r.passed, true);

    const [row] = await db.as<{ r: { questions: Question[] } }>(student, `select public.get_attempt_review($1) as r`, [attempt]);
    assert.ok(row.r.questions.every((q) => q.options.some((o) => o.is_correct === true)));
  });

  it("calcule 0 % quand tout est faux", async () => {
    const attempt = await start(student, examId);
    await answerAll(student, attempt, false);
    const r = await submit(student, attempt);
    assert.equal(Number(r.score), 0);
    assert.equal(r.passed, false);
  });

  it("compte une question à choix multiple incomplète comme fausse", async () => {
    const attempt = await start(other, quizId);
    const payload = await getAttempt(other, attempt);
    const multi = payload.questions.find((q) => q.type === "multiple")!;
    const [one] = await db.root<{ id: string }>(`select id from public.question_options where question_id = $1 and is_correct limit 1`, [multi.id]);
    await db.as(other, `select public.save_answer($1, $2, $3::uuid[])`, [attempt, multi.id, [one.id]]);
    await submit(other, attempt);
    const [a] = await db.root<{ is_correct: boolean }>(`select is_correct from public.attempt_answers where attempt_id = $1 and question_id = $2`, [attempt, multi.id]);
    assert.equal(a.is_correct, false);
  });

  it("reprend la tentative en cours au lieu d'en créer une autre", async () => {
    const a = await start(other, quizId);
    const b = await start(other, quizId);
    assert.equal(a, b);
    await submit(other, a);
  });

  it("refuse une réponse étrangère à la question", async () => {
    const attempt = await start(other, quizId);
    const payload = await getAttempt(other, attempt);
    const [q1, q2] = payload.questions;
    await assert.rejects(db.as(other, `select public.save_answer($1, $2, $3::uuid[])`, [attempt, q1.id, [q2.options[0].id]]));
    await submit(other, attempt);
  });

  it("refuse deux réponses à une question à choix unique", async () => {
    const attempt = await start(other, quizId);
    const payload = await getAttempt(other, attempt);
    const single = payload.questions.find((q) => q.type === "single")!;
    await assert.rejects(db.as(other, `select public.save_answer($1, $2, $3::uuid[])`, [attempt, single.id, single.options.slice(0, 2).map((o) => o.id)]));
    await submit(other, attempt);
  });

  it("refuse toute réponse après la soumission", async () => {
    const attempt = await start(other, quizId);
    const payload = await getAttempt(other, attempt);
    await submit(other, attempt);
    await assert.rejects(db.as(other, `select public.save_answer($1, $2, '{}'::uuid[])`, [attempt, payload.questions[0].id]));
  });

  it("refuse une réponse après la fin du chronomètre", async () => {
    const attempt = await start(other, examId);
    const payload = await getAttempt(other, attempt);
    await db.root(`update public.attempts set expires_at = now() - interval '1 minute' where id = $1`, [attempt]);
    await assert.rejects(db.as(other, `select public.save_answer($1, $2, '{}'::uuid[])`, [attempt, payload.questions[0].id]));
    await submit(other, attempt);
  });

  it("applique le nombre maximal de tentatives", async () => {
    const user = await db.createUser("limite@test.fr");
    for (let i = 0; i < 3; i++) await submit(user, await start(user, examId));
    await assert.rejects(db.as(user, `select public.start_attempt($1)`, [examId]));
  });

  it("tire 40 questions pour l'examen final et délivre l'attestation", async () => {
    const user = await db.createUser("laureat@test.fr");
    const attempt = await start(user, finalId);
    const payload = await getAttempt(user, attempt);
    assert.equal(payload.questions.length, 40);
    await answerAll(user, attempt, true);
    assert.equal((await submit(user, attempt)).passed, true);

    const [cert] = await db.as<{ code: string }>(user, `select code from public.certificates where user_id = $1`, [user]);
    assert.match(cert.code, /^II-\d{4}-[0-9A-F]{8}$/);
    const [v] = await db.as<{ v: { full_name: string } }>(null, `select public.verify_certificate($1) as v`, [cert.code]);
    assert.equal(v.v.full_name, "laureat");
  });

  it("ne délivre pas d'attestation en cas d'échec", async () => {
    const user = await db.createUser("echec@test.fr");
    const attempt = await start(user, finalId);
    await answerAll(user, attempt, false);
    await submit(user, attempt);
    assert.equal((await db.root(`select 1 from public.certificates where user_id = $1`, [user])).length, 0);
  });
});

describe("disponibilité et tirage", () => {
  it("refuse une évaluation pas encore ouverte, sauf au gestionnaire", async () => {
    const user = await db.createUser("tot@test.fr");
    await db.root(`update public.assessments set opens_at = now() + interval '1 day' where id = $1`, [quizId]);
    await assert.rejects(db.as(user, `select public.start_attempt($1)`, [quizId]), /pas encore ouverte/);
    const id = await start(admin, quizId);
    assert.ok(id);
    await db.root(`update public.assessments set opens_at = null where id = $1`, [quizId]);
  });

  it("refuse une évaluation fermée", async () => {
    const user = await db.createUser("tard@test.fr");
    await db.root(`update public.assessments set closes_at = now() - interval '1 day' where id = $1`, [quizId]);
    await assert.rejects(db.as(user, `select public.start_attempt($1)`, [quizId]), /fermée/);
    await db.root(`update public.assessments set closes_at = null where id = $1`, [quizId]);
  });

  it("arrête le chronomètre à la fermeture de l'évaluation", async () => {
    const user = await db.createUser("ferme@test.fr");
    await db.root(`update public.assessments set closes_at = now() + interval '5 minutes' where id = $1`, [examId]);
    const attempt = await start(user, examId);
    const [a] = await db.root<{ fin: boolean }>(
      `select expires_at <= now() + interval '5 minutes' as fin from public.attempts where id = $1`,
      [attempt],
    );
    assert.equal(a.fin, true);
    await db.root(`update public.assessments set closes_at = null where id = $1`, [examId]);
  });

  it("répartit l'examen final entre tous les modules", async () => {
    const user = await db.createUser("equilibre@test.fr");
    const attempt = await start(user, finalId);
    const rows = await db.root<{ n: number }>(
      `select count(*)::int as n from public.attempt_questions aq
       join public.questions q on q.id = aq.question_id
       where aq.attempt_id = $1 group by q.module_id`,
      [attempt],
    );
    // 40 questions sur 15 modules : 2 ou 3 par module.
    assert.equal(rows.length, 15);
    assert.ok(rows.every((r) => r.n === 2 || r.n === 3));
    assert.equal(rows.reduce((sum, r) => sum + r.n, 0), 40);
  });

  it("limite l'évaluation intermédiaire aux neuf modules d'algorithmique", async () => {
    const user = await db.createUser("inter@test.fr");
    const attempt = await start(user, await assessmentId("evaluation-intermediaire"));
    const rows = await db.root<{ position: number }>(
      `select distinct m.position from public.attempt_questions aq
       join public.questions q on q.id = aq.question_id
       join public.modules m on m.id = q.module_id
       where aq.attempt_id = $1`,
      [attempt],
    );
    assert.equal(rows.length, 9);
    assert.ok(rows.every((r) => r.position < 9));
  });

  it("mélange les propositions sans révéler les bonnes réponses", async () => {
    const user = await db.createUser("melange@test.fr");
    const attempt = await start(user, examId);
    const [row] = await db.root<{ n: number }>(
      `select count(*)::int as n from public.attempt_questions where attempt_id = $1 and option_order is not null`,
      [attempt],
    );
    assert.ok(row.n > 0);
    const payload = await getAttempt(user, attempt);
    assert.ok(!JSON.stringify(payload).includes("is_correct"));
  });
});

describe("questions de compréhension", () => {
  it("ne comptent ni dans les résultats ni dans l'activité", async () => {
    const user = await db.createUser("comprehension@test.fr");
    await db.root(`insert into public.teacher_students (teacher_id, student_id) values ($1, $2)`, [teacher, user]);
    const check = await assessmentId("check-qu-est-ce-que-l-informatique");
    const attempt = await start(user, check);
    await answerAll(user, attempt, true);
    await submit(user, attempt);

    const [row] = await db.as<{ o: { students: { id: string; attempts: number; average_score: number | null }[] } }>(
      teacher,
      `select public.student_overview() as o`,
    );
    const seen = row.o.students.find((s) => s.id === user);
    assert.equal(seen?.attempts, 0);
    assert.equal(seen?.average_score, null);
    assert.equal((await db.root(`select 1 from public.activities where user_id = $1`, [user])).length, 0);
    assert.equal((await db.root(`select 1 from public.audit_logs where entity_id = $1`, [attempt])).length, 0);
  });

  it("restent corrigées après validation", async () => {
    const user = await db.createUser("corrige@test.fr");
    const attempt = await start(user, await assessmentId("check-qu-est-ce-que-l-informatique"));
    await answerAll(user, attempt, false);
    await submit(user, attempt);
    const [row] = await db.as<{ r: { questions: { explanation: string; lesson: { slug: string } }[] } }>(
      user,
      `select public.get_attempt_review($1) as r`,
      [attempt],
    );
    assert.ok(row.r.questions[0].explanation);
    assert.equal(row.r.questions[0].lesson.slug, "qu-est-ce-que-l-informatique");
  });
});

describe("attestation configurable", () => {
  it("peut exiger la réussite de toutes les évaluations de module", async () => {
    await db.root(`update public.assessments set requires_module_exams = true where id = $1`, [finalId]);
    const user = await db.createUser("exigeant@test.fr");
    const attempt = await start(user, finalId);
    await answerAll(user, attempt, true);
    assert.equal((await submit(user, attempt)).passed, true);
    assert.equal((await db.root(`select 1 from public.certificates where user_id = $1`, [user])).length, 0);

    const exams = await db.root<{ id: string }>(`select id from public.assessments where kind = 'module_exam'`);
    for (const exam of exams) {
      const a = await start(user, exam.id);
      await answerAll(user, a, true);
      await submit(user, a);
    }
    assert.equal((await db.root(`select 1 from public.certificates where user_id = $1`, [user])).length, 1);
    await db.root(`update public.assessments set requires_module_exams = false where id = $1`, [finalId]);
  });

  it("n'est délivrée que par une évaluation qui le prévoit", async () => {
    const user = await db.createUser("sans-attestation@test.fr");
    const attempt = await start(user, await assessmentId("evaluation-intermediaire"));
    await answerAll(user, attempt, true);
    await submit(user, attempt);
    assert.equal((await db.root(`select 1 from public.certificates where user_id = $1`, [user])).length, 0);
  });
});

describe("permissions", () => {
  it("un étudiant ou un enseignant ne s'attribue aucune permission", async () => {
    await assert.rejects(
      db.as(student, `insert into public.user_permissions (user_id, permission_code) values ($1, 'content.manage')`, [student]),
    );
    await assert.rejects(
      db.as(teacher, `insert into public.user_permissions (user_id, permission_code) values ($1, 'content.manage')`, [teacher]),
    );
  });

  it("une permission accordée à un étudiant reste sans effet", async () => {
    const user = await db.createUser("astuce@test.fr");
    await grant(user, "content.manage");
    await grant(user, "assessments.manage");
    await db.as(user, `update public.lessons set title = 'Piraté'`);
    assert.equal((await db.root(`select 1 from public.lessons where title = 'Piraté'`)).length, 0);
    assert.equal((await db.as(user, `select id from public.questions`)).length, 0);
  });

  it("assessments.manage ouvre les questions, sans modifier les cours", async () => {
    await grant(teacher, "assessments.manage");
    assert.ok((await db.as(teacher, `select id from public.questions`)).length > 0);
    await db.as(teacher, `update public.lessons set title = 'Interdit'`);
    assert.equal((await db.root(`select 1 from public.lessons where title = 'Interdit'`)).length, 0);
    await revoke(teacher, "assessments.manage");
    assert.equal((await db.as(teacher, `select id from public.questions`)).length, 0);
  });

  it("students.view_all ouvre le suivi de tous les étudiants", async () => {
    assert.equal((await db.as(teacher, `select id from public.profiles where id = $1`, [other])).length, 0);
    await grant(teacher, "students.view_all");
    assert.equal((await db.as(teacher, `select id from public.profiles where id = $1`, [other])).length, 1);
    await revoke(teacher, "students.view_all");
  });

  it("une attribution de permission est journalisée", async () => {
    const user = await db.createUser("journal@test.fr", "teacher");
    await db.as(admin, `insert into public.user_permissions (user_id, permission_code) values ($1, 'resources.manage')`, [user]);
    const logs = await db.as<{ action: string }>(admin, `select action from public.audit_logs where entity_id = $1`, [user]);
    assert.ok(logs.some((l) => l.action === "permission.create"));
  });

  it("le compte désactivé perd ses permissions", async () => {
    const user = await db.createUser("ancien@test.fr", "teacher");
    await grant(user, "content.manage");
    await db.root(`update public.profiles set is_active = false where id = $1`, [user]);
    await db.as(user, `update public.lessons set title = 'Ancien'`);
    assert.equal((await db.root(`select 1 from public.lessons where title = 'Ancien'`)).length, 0);
  });
});

describe("activités et suivi", () => {
  it("enregistre le début et la fin d'une leçon, et les réserve à l'étudiant et à son enseignant", async () => {
    const user = await db.createUser("activite@test.fr");
    await db.root(`insert into public.teacher_students (teacher_id, student_id) values ($1, $2)`, [teacher, user]);
    const [lesson] = await db.root<{ id: string }>(`select id from public.lessons where slug = 'qu-est-ce-que-l-informatique'`);
    await db.as(user, `insert into public.lesson_progress (user_id, lesson_id) values ($1, $2)`, [user, lesson.id]);
    await db.as(user, `update public.lesson_progress set status = 'completed', completed_at = now() where user_id = $1 and lesson_id = $2`, [user, lesson.id]);

    const mine = await db.as<{ type: string }>(user, `select type from public.activities where user_id = $1 order by id`, [user]);
    assert.deepEqual(mine.map((a) => a.type), ["lesson.started", "lesson.completed"]);
    assert.equal((await db.as(teacher, `select 1 from public.activities where user_id = $1`, [user])).length, 2);
    assert.equal((await db.as(other, `select 1 from public.activities where user_id = $1`, [user])).length, 0);
  });

  it("l'ouverture d'une leçon ne la marque pas comme terminée", async () => {
    const user = await db.createUser("ouverture@test.fr");
    const [lesson] = await db.root<{ id: string }>(`select id from public.lessons where slug = 'structure-ordinateur'`);
    await db.as(user, `insert into public.lesson_progress (user_id, lesson_id) values ($1, $2)`, [user, lesson.id]);
    const [row] = await db.root<{ status: string }>(`select status from public.lesson_progress where user_id = $1`, [user]);
    assert.equal(row.status, "in_progress");
  });

  it("staff_insights reste dans le périmètre de l'enseignant", async () => {
    const [row] = await db.as<{ i: { attempts: number; recent_activities: { user_id: string }[] } }>(
      teacher,
      `select public.staff_insights() as i`,
    );
    const [all] = await db.as<{ i: { attempts: number } }>(admin, `select public.staff_insights() as i`);
    assert.ok(all.i.attempts > row.i.attempts);
    const mine = await db.root<{ student_id: string }>(`select student_id from public.teacher_students where teacher_id = $1`, [teacher]);
    const allowed = new Set(mine.map((m) => m.student_id));
    assert.ok(row.i.recent_activities.every((a) => allowed.has(a.user_id)));
    await assert.rejects(db.as(student, `select public.staff_insights()`));
  });
});

describe("enseignant", () => {
  it("ne voit que ses étudiants", async () => {
    assert.equal((await db.as(teacher, `select * from public.profiles where id = $1`, [student])).length, 1);
    assert.equal((await db.as(teacher, `select * from public.profiles where id = $1`, [other])).length, 0);
    const [row] = await db.as<{ o: { students: { id: string }[] } }>(teacher, `select public.student_overview() as o`);
    const seen = row.o.students.map((s) => s.id);
    assert.ok(seen.includes(student));
    assert.ok(!seen.includes(other));
  });

  it("consulte les résultats de son étudiant, pas ceux d'un autre", async () => {
    assert.ok((await db.as(teacher, `select * from public.attempts where user_id = $1`, [student])).length > 0);
    assert.equal((await db.as(teacher, `select * from public.attempts where user_id = $1`, [other])).length, 0);
  });

  it("ne modifie les contenus qu'avec la permission", async () => {
    await db.as(teacher, `update public.lessons set title = 'Titre prof'`);
    assert.equal((await db.root(`select 1 from public.lessons where title = 'Titre prof'`)).length, 0);
    assert.equal((await db.as(teacher, `select id from public.questions`)).length, 0);

    await grant(teacher, "content.manage");
    await db.as(teacher, `update public.lessons set summary = 'Résumé prof' where slug = 'qu-est-ce-que-l-informatique'`);
    assert.equal((await db.root(`select 1 from public.lessons where summary = 'Résumé prof'`)).length, 1);
    // Gérer les cours ne donne pas accès aux questions.
    assert.equal((await db.as(teacher, `select id from public.questions`)).length, 0);
    await revoke(teacher, "content.manage");
  });

  it("n'accède pas aux statistiques globales", async () => {
    await assert.rejects(db.as(teacher, `select public.admin_stats()`));
  });
});

describe("administrateur", () => {
  it("consulte des statistiques réelles", async () => {
    const [row] = await db.as<{ s: { users: { admins: number }; total_lessons: number; attempts_submitted: number } }>(admin, `select public.admin_stats() as s`);
    assert.equal(row.s.total_lessons, 64);
    assert.equal(row.s.users.admins, 1);
    assert.ok(row.s.attempts_submitted > 0);
  });

  it("change un rôle, et l'opération est journalisée", async () => {
    const user = await db.createUser("promu@test.fr");
    await db.as(admin, `update public.profiles set role = 'teacher' where id = $1`, [user]);
    const logs = await db.as<{ action: string; actor_id: string }>(admin, `select action, actor_id from public.audit_logs where entity_id = $1`, [user]);
    assert.equal(logs[0].action, "user.update");
    assert.equal(logs[0].actor_id, admin);
  });

  it("journalise les modifications de contenu", async () => {
    await db.as(admin, `update public.lessons set summary = 'Modifié' where slug = 'qu-est-ce-que-l-informatique'`);
    const logs = await db.as(admin, `select 1 from public.audit_logs where action = 'content.update' and entity = 'lessons'`);
    assert.ok(logs.length > 0);
  });

  it("ne peut pas retirer le dernier administrateur", async () => {
    await assert.rejects(db.as(admin, `update public.profiles set role = 'student' where id = $1`, [admin]));
    await assert.rejects(db.as(admin, `update public.profiles set is_active = false where id = $1`, [admin]));
  });

  it("un compte désactivé perd l'accès", async () => {
    const user = await db.createUser("inactif@test.fr");
    await db.as(admin, `update public.profiles set is_active = false where id = $1`, [user]);
    assert.equal((await db.as(user, `select id from public.lessons`)).length, 0);
    await assert.rejects(db.as(user, `select public.start_attempt($1)`, [quizId]));
  });
});

describe("ressources", () => {
  it("masque aux étudiants les ressources réservées à l'équipe", async () => {
    await db.root(`insert into public.resources (title, storage_path, audience) values ('Guide formateur', 'staff.pdf', 'staff')`);
    await db.root(`insert into storage.objects (bucket_id, name) values ('resources', 'staff.pdf')`);
    assert.equal((await db.as(student, `select 1 from public.resources where title = 'Guide formateur'`)).length, 0);
    assert.equal((await db.as(student, `select 1 from storage.objects where name = 'staff.pdf'`)).length, 0);
    assert.equal((await db.as(teacher, `select 1 from public.resources where title = 'Guide formateur'`)).length, 1);
    assert.equal((await db.as(teacher, `select 1 from storage.objects where name = 'staff.pdf'`)).length, 1);
  });

  it("n'expose pas une ressource non publiée", async () => {
    await db.root(`insert into public.resources (title, storage_path, is_published) values ('Brouillon', 'brouillon.pdf', false)`);
    await db.root(`insert into storage.objects (bucket_id, name) values ('resources', 'brouillon.pdf')`);
    assert.equal((await db.as(student, `select 1 from public.resources where title = 'Brouillon'`)).length, 0);
    assert.equal((await db.as(student, `select 1 from storage.objects where name = 'brouillon.pdf'`)).length, 0);
  });

  it("resources.manage permet de déposer un fichier", async () => {
    await assert.rejects(db.as(teacher, `insert into storage.objects (bucket_id, name) values ('resources', 'prof.pdf')`));
    await grant(teacher, "resources.manage");
    await db.as(teacher, `insert into storage.objects (bucket_id, name) values ('resources', 'prof.pdf')`);
    await revoke(teacher, "resources.manage");
  });
});

describe("stockage", () => {
  it("le bucket des ressources est privé", async () => {
    const [b] = await db.root<{ public: boolean }>(`select public from storage.buckets where id = 'resources'`);
    assert.equal(b.public, false);
  });

  it("seul le gestionnaire de contenu dépose un fichier, l'étudiant lit les ressources publiées", async () => {
    await assert.rejects(db.as(student, `insert into storage.objects (bucket_id, name) values ('resources', 'x.pdf')`));
    await db.as(admin, `insert into storage.objects (bucket_id, name) values ('resources', 'x.pdf')`);
    assert.equal((await db.as(student, `select * from storage.objects where name = 'x.pdf'`)).length, 0);
    await db.as(admin, `insert into public.resources (title, storage_path) values ('Support', 'x.pdf')`);
    assert.equal((await db.as(student, `select * from storage.objects where name = 'x.pdf'`)).length, 1);
  });

  it("une photo de profil se dépose uniquement dans son propre dossier", async () => {
    await db.as(student, `insert into storage.objects (bucket_id, name) values ('avatars', $1)`, [`${student}/photo.jpg`]);
    await assert.rejects(
      db.as(student, `insert into storage.objects (bucket_id, name) values ('avatars', $1)`, [`${other}/photo.jpg`]),
    );
    assert.equal((await db.as(other, `select 1 from storage.objects where bucket_id = 'avatars' and name like $1`, [`${student}/%`])).length, 0);
    assert.equal((await db.as(student, `select 1 from storage.objects where bucket_id = 'avatars' and name like $1`, [`${student}/%`])).length, 1);
  });

  it("le bucket des photos de profil est privé, et seuls les gestionnaires déposent les images de leçon", async () => {
    const [b] = await db.root<{ public: boolean }>(`select public from storage.buckets where id = 'avatars'`);
    assert.equal(b.public, false);
    await assert.rejects(db.as(student, `insert into storage.objects (bucket_id, name) values ('lesson-media', 'x.png')`));
    await db.as(admin, `insert into storage.objects (bucket_id, name) values ('lesson-media', 'x.png')`);
  });
});
