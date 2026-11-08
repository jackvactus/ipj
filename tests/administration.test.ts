import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { createDb, type Db } from "./helpers/db";

let db: Db;
let admin: string;
let teacher: string;
let otherTeacher: string;
let student: string;
let otherStudent: string;

const denied = async (run: () => Promise<unknown>) => {
  await assert.rejects(run, (error: Error) => /réservé|violates row-level|permission denied|Modification non autorisée/i.test(error.message));
};

const grant = (user: string, code: string) =>
  db.root(`insert into public.user_permissions (user_id, permission_code) values ($1, $2)`, [user, code]);

before(async () => {
  db = await createDb();
  admin = await db.createUser("chef@test.fr", "admin");
  teacher = await db.createUser("prof@test.fr", "teacher");
  otherTeacher = await db.createUser("autreprof@test.fr", "teacher");
  student = await db.createUser("eleve@test.fr");
  otherStudent = await db.createUser("autre@test.fr");
  await db.root(`insert into public.teacher_students (teacher_id, student_id) values ($1, $2)`, [teacher, student]);
});

describe("comptes", () => {
  const create = (uid: string | null, email: string, role = "teacher") =>
    db.as<{ id: string }>(uid, `select public.admin_create_user($1, 'Nouveau', $2, 'Provisoire-2026') as id`, [email, role]);

  it("l'administrateur crée un compte confirmé, avec son rôle", async () => {
    const [{ id }] = await create(admin, "Nouveau.Prof@Test.fr");
    const [profile] = await db.root<{ email: string; role: string }>(`select email, role from public.profiles where id = $1`, [id]);
    assert.deepEqual(profile, { email: "nouveau.prof@test.fr", role: "teacher" });
    const [user] = await db.root<{ confirmed: boolean }>(`select email_confirmed_at is not null as confirmed from auth.users where id = $1`, [id]);
    assert.equal(user.confirmed, true);
    const identities = await db.root(`select 1 from auth.identities where user_id = $1`, [id]);
    assert.equal(identities.length, 1);
  });

  it("la création est journalisée", async () => {
    const logs = await db.root(`select 1 from public.audit_logs where action = 'user.create' and details ->> 'email' = 'nouveau.prof@test.fr'`);
    assert.equal(logs.length, 1);
  });

  it("refuse une adresse déjà utilisée ou invalide", async () => {
    await assert.rejects(() => create(admin, "nouveau.prof@test.fr"), /existe déjà/);
    await assert.rejects(() => create(admin, "pas-une-adresse"), /email invalide/);
  });

  it("refuse la création à tout autre rôle", async () => {
    await denied(() => create(student, "pirate@test.fr", "admin"));
    await denied(() => create(teacher, "pirate2@test.fr", "admin"));
    await denied(() => create(null, "pirate3@test.fr", "admin"));
  });

  it("seul l'administrateur change un mot de passe", async () => {
    await db.as(admin, `select public.admin_set_password($1, 'Nouveau-2026')`, [student]);
    const [row] = await db.root<{ encrypted_password: string }>(`select encrypted_password from auth.users where id = $1`, [student]);
    assert.equal(row.encrypted_password, "Nouveau-2026");
    await denied(() => db.as(teacher, `select public.admin_set_password($1, 'Pirate-2026')`, [student]));
    await denied(() => db.as(student, `select public.admin_set_password($1, 'Pirate-2026')`, [otherStudent]));
    await assert.rejects(() => db.as(admin, `select public.admin_set_password($1, 'court')`, [student]), /Mot de passe invalide/);
  });

  it("supprime un compte et ses données, mais jamais le sien", async () => {
    const [{ id }] = await create(admin, "a-supprimer@test.fr", "student");
    await db.as(admin, `select public.admin_delete_user($1)`, [id]);
    assert.equal((await db.root(`select 1 from public.profiles where id = $1`, [id])).length, 0);
    assert.equal((await db.root(`select 1 from auth.users where id = $1`, [id])).length, 0);

    await assert.rejects(() => db.as(admin, `select public.admin_delete_user($1)`, [admin]), /propre compte/);
    await denied(() => db.as(teacher, `select public.admin_delete_user($1)`, [otherStudent]));
  });

  it("un administrateur désactivé perd tous ces droits", async () => {
    const [{ id: second }] = await create(admin, "second@test.fr", "admin");
    await db.root(`update public.profiles set is_active = false where id = $1`, [second]);
    await denied(() => db.as(second, `select public.admin_delete_user($1)`, [otherStudent]));
  });
});

describe("réglages du site", () => {
  it("sont lisibles par tous, modifiables par l'administrateur seul", async () => {
    const [row] = await db.as<{ organization: string }>(null, `select organization from public.site_settings`);
    assert.equal(row.organization, "Institut Polytechnique Jameson");
    await db.as(admin, `update public.site_settings set address = '1 rue de la Forge'`);
    await db.as(student, `update public.site_settings set address = 'Piraté'`);
    await db.as(null, `update public.site_settings set address = 'Piraté'`).catch(() => undefined);
    const [after] = await db.root<{ address: string }>(`select address from public.site_settings`);
    assert.equal(after.address, "1 rue de la Forge");
  });

  it("ferme réellement les inscriptions, sauf pour l'administrateur", async () => {
    await db.as(admin, `update public.site_settings set registrations_open = false`);
    await assert.rejects(() => db.root(`insert into auth.users (email) values ('libre@test.fr')`), /inscriptions sont fermées/);
    const [{ id }] = await db.as<{ id: string }>(admin, `select public.admin_create_user('invite@test.fr', 'Invité', 'student', 'Provisoire-2026') as id`);
    assert.ok(id);
    await db.as(admin, `update public.site_settings set registrations_open = true`);
    await db.root(`insert into auth.users (email) values ('libre@test.fr')`);
  });
});

describe("annonces", () => {
  const add = (values: string) =>
    db.as(admin, `insert into public.announcements (title, body, audience, is_published, starts_at, ends_at) values ${values}`);
  const titles = async (uid: string) =>
    (await db.as<{ title: string }>(uid, `select title from public.announcements order by title`)).map((a) => a.title);

  before(async () => {
    await add(`('Pour tous', 'Texte', 'all', true, null, null),
               ('Pour les étudiants', 'Texte', 'students', true, null, null),
               ('Pour l''équipe', 'Texte', 'staff', true, null, null),
               ('Brouillon', 'Texte', 'all', false, null, null),
               ('À venir', 'Texte', 'all', true, now() + interval '1 day', null),
               ('Passée', 'Texte', 'all', true, now() - interval '2 days', now() - interval '1 day')`);
  });

  it("n'affiche que ce qui concerne chacun, et seulement pendant sa période", async () => {
    assert.deepEqual(await titles(student), ["Pour les étudiants", "Pour tous"]);
    assert.deepEqual(await titles(teacher), ["Pour l'équipe", "Pour tous"]);
  });

  it("l'administrateur voit aussi les brouillons", async () => {
    assert.equal((await titles(admin)).length, 6);
  });

  it("publier une annonce exige la permission", async () => {
    await denied(() => db.as(student, `insert into public.announcements (title, body) values ('Pirate', 'Texte')`));
    await denied(() => db.as(teacher, `insert into public.announcements (title, body) values ('Sans droit', 'Texte')`));
    await grant(teacher, "announcements.manage");
    await db.as(teacher, `insert into public.announcements (title, body) values ('Avec droit', 'Texte')`);
    await db.root(`delete from public.user_permissions where user_id = $1`, [teacher]);
  });
});

describe("messagerie interne", () => {
  const send = (from: string, to: string, body = "Bonjour") =>
    db.as(from, `insert into public.direct_messages (sender_id, recipient_id, body) values ($1, $2, $3)`, [from, to, body]);

  it("un étudiant écrit à l'administration et à son enseignant", async () => {
    await send(student, admin);
    await send(student, teacher);
  });

  it("un étudiant n'écrit ni à un autre étudiant, ni à un enseignant qui n'est pas le sien", async () => {
    await denied(() => send(student, otherStudent));
    await denied(() => send(student, otherTeacher));
  });

  it("personne n'écrit au nom d'un autre", async () => {
    await denied(() => db.as(student, `insert into public.direct_messages (sender_id, recipient_id, body) values ($1, $2, 'Faux')`, [otherStudent, admin]));
  });

  it("un enseignant écrit à ses étudiants, pas aux autres", async () => {
    await send(teacher, student);
    await denied(() => send(teacher, otherStudent));
  });

  it("un étudiant peut répondre à qui lui a écrit", async () => {
    await send(admin, otherStudent, "Votre dossier");
    await send(otherStudent, admin, "Merci");
  });

  it("une conversation reste privée", async () => {
    const seen = await db.as(otherStudent, `select 1 from public.direct_messages where sender_id = $1 or recipient_id = $1`, [student]);
    assert.equal(seen.length, 0);
    await assert.rejects(() => db.as(otherStudent, `select public.message_thread($1)`, [student]), /introuvable/);
  });

  it("ouvrir une conversation marque les messages comme lus", async () => {
    const before = await db.as<{ t: { unread: number }[] }>(student, `select public.message_threads() as t`);
    assert.equal(before[0].t.find((x) => x.unread > 0)?.unread, 1);
    await db.as(student, `select public.message_thread($1)`, [teacher]);
    const after = await db.as<{ t: { unread: number }[] }>(student, `select public.message_threads() as t`);
    assert.ok(after[0].t.every((x) => x.unread === 0));
  });

  it("un message ne se modifie ni ne s'efface", async () => {
    await db.as(student, `update public.direct_messages set body = 'Falsifié'`);
    await db.as(student, `delete from public.direct_messages`);
    const rows = await db.root(`select 1 from public.direct_messages where body = 'Falsifié'`);
    assert.equal(rows.length, 0);
    assert.ok((await db.root(`select 1 from public.direct_messages`)).length > 0);
  });

  it("les contacts d'un étudiant ne révèlent aucun autre étudiant", async () => {
    const [{ c }] = await db.as<{ c: { id: string }[] }>(student, `select public.message_contacts() as c`);
    const ids = c.map((x) => x.id);
    assert.ok(ids.includes(teacher));
    assert.ok(!ids.includes(otherStudent));
    assert.ok(!ids.includes(otherTeacher));
  });
});

describe("notes internes", () => {
  it("restent invisibles pour l'étudiant concerné", async () => {
    await db.as(admin, `insert into public.user_notes (user_id, author_id, body) values ($1, $2, 'A besoin d''aide')`, [student, admin]);
    assert.equal((await db.as(student, `select 1 from public.user_notes`)).length, 0);
    assert.equal((await db.as(teacher, `select 1 from public.user_notes`)).length, 1);
    assert.equal((await db.as(otherTeacher, `select 1 from public.user_notes`)).length, 0);
  });

  it("un étudiant ne peut pas en écrire, ni un enseignant sur un étudiant qui n'est pas le sien", async () => {
    await denied(() => db.as(student, `insert into public.user_notes (user_id, author_id, body) values ($1, $1, 'Moi')`, [student]));
    await denied(() => db.as(otherTeacher, `insert into public.user_notes (user_id, author_id, body) values ($1, $2, 'Note')`, [student, otherTeacher]));
  });
});

describe("historique des leçons", () => {
  it("garde la version précédente, pour les seuls gestionnaires", async () => {
    const [lesson] = await db.root<{ id: string; body: string }>(`select id, body from public.lessons limit 1`);
    await db.as(admin, `update public.lessons set body = 'Nouveau texte' where id = $1`, [lesson.id]);
    const [version] = await db.as<{ body: string }>(admin, `select body from public.lesson_versions where lesson_id = $1`, [lesson.id]);
    assert.equal(version.body, lesson.body);
    assert.equal((await db.as(student, `select 1 from public.lesson_versions`)).length, 0);
  });

  it("n'enregistre rien si le texte n'a pas changé, et s'arrête à 20 versions", async () => {
    const [lesson] = await db.root<{ id: string }>(`select id from public.lessons offset 1 limit 1`);
    await db.as(admin, `update public.lessons set duration_minutes = duration_minutes + 1 where id = $1`, [lesson.id]);
    assert.equal((await db.root(`select 1 from public.lesson_versions where lesson_id = $1`, [lesson.id])).length, 0);
    for (let i = 0; i < 23; i++) await db.as(admin, `update public.lessons set body = $2 where id = $1`, [lesson.id, `Version ${i}`]);
    assert.equal((await db.root(`select 1 from public.lesson_versions where lesson_id = $1`, [lesson.id])).length, 20);
  });
});

describe("attestations", () => {
  let certificate: string;

  before(async () => {
    const [formation] = await db.root<{ id: string }>(`select id from public.formations limit 1`);
    const [row] = await db.root<{ id: string }>(
      `insert into public.certificates (user_id, formation_id, code, score) values ($1, $2, 'II-2026-TESTTEST', 90) returning id`,
      [student, formation.id],
    );
    certificate = row.id;
  });

  it("une attestation révoquée n'est plus valide à la vérification", async () => {
    await db.as(admin, `select public.set_certificate_revoked($1, true, 'Erreur de saisie')`, [certificate]);
    const [{ v }] = await db.as<{ v: { revoked: boolean } }>(null, `select public.verify_certificate('II-2026-TESTTEST') as v`);
    assert.equal(v.revoked, true);
    await db.as(admin, `select public.set_certificate_revoked($1, false)`, [certificate]);
    const [{ v: restored }] = await db.as<{ v: { revoked: boolean } }>(null, `select public.verify_certificate('II-2026-TESTTEST') as v`);
    assert.equal(restored.revoked, false);
  });

  it("seul un détenteur de la permission liste ou révoque", async () => {
    await denied(() => db.as(student, `select public.set_certificate_revoked($1, true, 'Pirate')`, [certificate]));
    await denied(() => db.as(teacher, `select public.list_certificates()`));
    await grant(teacher, "certificates.manage");
    const [{ c }] = await db.as<{ c: unknown[] }>(teacher, `select public.list_certificates() as c`);
    assert.equal(c.length, 1);
    await db.root(`delete from public.user_permissions where user_id = $1`, [teacher]);
  });
});

describe("tentatives supplémentaires", () => {
  let exam: string;

  const start = (uid: string) => db.as<{ id: string }>(uid, `select public.start_attempt($1) as id`, [exam]);
  const submit = async (uid: string) => {
    const [{ id }] = await start(uid);
    await db.as(uid, `select public.submit_attempt($1)`, [id]);
  };

  before(async () => {
    const [row] = await db.root<{ id: string }>(`select id from public.assessments where kind = 'module_exam' limit 1`);
    exam = row.id;
    await db.root(`update public.assessments set max_attempts = 1 where id = $1`, [exam]);
  });

  it("une tentative accordée dépasse la limite, pour cet étudiant uniquement", async () => {
    await submit(otherStudent);
    await assert.rejects(() => start(otherStudent), /maximal/);
    await db.as(admin, `select public.grant_extra_attempts($1, $2, 1)`, [otherStudent, exam]);
    await submit(otherStudent);
    await assert.rejects(() => start(otherStudent), /maximal/);
  });

  it("un étudiant ne s'en accorde pas lui-même", async () => {
    await denied(() => db.as(student, `select public.grant_extra_attempts($1, $2, 5)`, [student, exam]));
    await denied(() => db.as(student, `insert into public.attempt_grants (user_id, assessment_id, extra) values ($1, $2, 5)`, [student, exam]));
  });
});

describe("messages de contact", () => {
  it("un visiteur ne peut pas écrire de note interne", async () => {
    await denied(() => db.as(null, `insert into public.contact_messages (name, email, subject, message, note) values ('Aa', 'a@b.fr', 'Sujet', 'Un message assez long', 'Note')`));
  });

  it("un enseignant les traite seulement avec la permission", async () => {
    await db.root(`insert into public.contact_messages (name, email, subject, message) values ('Aa', 'a@b.fr', 'Sujet', 'Un message assez long')`);
    assert.equal((await db.as(teacher, `select 1 from public.contact_messages`)).length, 0);
    await grant(teacher, "messages.manage");
    assert.equal((await db.as(teacher, `select 1 from public.contact_messages`)).length, 1);
    await db.root(`delete from public.user_permissions where user_id = $1`, [teacher]);
  });
});

describe("statistiques détaillées", () => {
  it("sont réservées", async () => {
    await denied(() => db.as(student, `select public.admin_module_stats()`));
    await denied(() => db.as(teacher, `select public.admin_module_stats()`));
    await denied(() => db.as(student, `select public.question_stats()`));
  });

  it("couvrent tous les modules", async () => {
    const [{ s }] = await db.as<{ s: { lessons: number }[] }>(admin, `select public.admin_module_stats() as s`);
    assert.equal(s.length, 16);
    assert.ok(s.every((m) => m.lessons > 0));
  });
});
