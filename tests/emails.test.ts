import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer, type AddressInfo } from "node:net";
import { before, describe, it } from "node:test";
import { pickAudience, type Person } from "../lib/email-audience";
import { escapeHtml, personalize, renderEmail } from "../lib/email-layout";
import { SMTP_PROVIDERS } from "../lib/email-providers";
import { createTransport, explainSmtpError, senderOf, type SmtpConfig } from "../lib/mailer";
import { reportEmailHtml, reportRows, type ActivityReport, type ActivityTotals } from "../lib/report";
import { decryptSecret, encryptSecret } from "../lib/secret-box";
import type { StudentRow } from "../lib/types";
import { createDb, type Db } from "./helpers/db";

const KEY = randomBytes(32).toString("base64");

describe("chiffrement du mot de passe SMTP", () => {
  it("retrouve le secret, sans jamais le stocker en clair", () => {
    const stored = encryptSecret("mot-de-passe-très-secret", KEY);
    assert.ok(!stored.includes("secret"));
    assert.equal(decryptSecret(stored, KEY), "mot-de-passe-très-secret");
  });

  it("deux chiffrements du même secret diffèrent", () => {
    assert.notEqual(encryptSecret("abc", KEY), encryptSecret("abc", KEY));
  });

  it("une autre clé ou une valeur altérée ne donne rien", () => {
    const stored = encryptSecret("abc", KEY);
    assert.equal(decryptSecret(stored, randomBytes(32).toString("base64")), null);
    assert.equal(decryptSecret(`${stored.slice(0, -3)}AAA`, KEY), null);
    assert.equal(decryptSecret("n'importe quoi", KEY), null);
    assert.equal(decryptSecret(null, KEY), null);
  });

  it("refuse de chiffrer sans clé valable", () => {
    assert.throws(() => encryptSecret("abc", "trop-courte"), /EMAIL_ENCRYPTION_KEY/);
    assert.throws(() => encryptSecret("abc", ""), /EMAIL_ENCRYPTION_KEY/);
  });
});

describe("mise en forme des emails", () => {
  it("personnalise le prénom et le nom", () => {
    assert.equal(personalize("Bonjour {{prenom}} !", { name: "Marie Dupont", email: "" }), "Bonjour Marie !");
    assert.equal(personalize("Bonjour {{ nom }},", { name: "Marie Dupont", email: "" }), "Bonjour Marie Dupont,");
  });

  it("reste naturel sans nom connu", () => {
    assert.equal(personalize("Bonjour {{prenom}},", { name: "", email: "" }), "Bonjour,");
  });

  it("neutralise le HTML saisi dans un message", () => {
    assert.equal(escapeHtml(`<b>"x"</b>`), "&lt;b&gt;&quot;x&quot;&lt;/b&gt;");
    const html = renderEmail({ subject: "<img src=x>", body: "<script>alert(1)</script>" });
    assert.ok(!html.includes("<script>alert"));
    assert.ok(!html.includes("<img src=x>"));
  });

  it("garde les paragraphes et signe au nom de l'Institut", () => {
    const html = renderEmail({ subject: "Objet", body: "Un\n\nDeux" });
    assert.equal(html.match(/<p style/g)?.length, 2);
    assert.ok(html.includes("Institut Polytechnique Jameson"));
  });
});

describe("destinataires", () => {
  const NOW = new Date("2026-11-05T12:00:00Z").getTime();
  const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();
  const person = (id: string, patch: Partial<Person> = {}): Person => ({ id, email: `${id}@test.fr`, full_name: id, role: "student", is_active: true, email_optout: false, ...patch });
  const student = (id: string, patch: Partial<StudentRow> = {}): StudentRow => ({
    id, full_name: id, email: `${id}@test.fr`, is_active: true, created_at: daysAgo(40), completed_lessons: 5, progress: 30, last_activity: daysAgo(1),
    attempts: 0, passed_attempts: 0, failed_attempts: 0, average_score: null, certificate_code: null, ...patch,
  });
  const ids = (list: Person[]) => list.map((p) => p.id).sort();

  it("n'écrit jamais à un compte désactivé ou désabonné", () => {
    const people = [person("a"), person("b", { is_active: false }), person("c", { email_optout: true })];
    assert.deepEqual(ids(pickAudience("students", people, [], NOW)), ["a"]);
    assert.deepEqual(ids(pickAudience("everyone", people, [], NOW)), ["a"]);
  });

  it("sépare les rôles", () => {
    const people = [person("a"), person("p", { role: "teacher" }), person("d", { role: "admin" })];
    assert.deepEqual(ids(pickAudience("teachers", people, [], NOW)), ["p"]);
    assert.deepEqual(ids(pickAudience("everyone", people, [], NOW)), ["a", "d", "p"]);
  });

  it("repère les étudiants inactifs, sauf ceux qui ont fini", () => {
    const people = [person("a"), person("b"), person("c")];
    const list = [student("a", { last_activity: daysAgo(20) }), student("b"), student("c", { last_activity: daysAgo(20), progress: 100 })];
    assert.deepEqual(ids(pickAudience("inactive", people, list, NOW)), ["a"]);
  });

  it("repère ceux qui n'ont pas commencé et les diplômés", () => {
    const people = [person("a"), person("b")];
    const list = [student("a", { last_activity: null }), student("b", { certificate_code: "II-2026-AAAA" })];
    assert.deepEqual(ids(pickAudience("not_started", people, list, NOW)), ["a"]);
    assert.deepEqual(ids(pickAudience("certified", people, list, NOW)), ["b"]);
  });

  it("une relance respecte aussi le désabonnement", () => {
    const people = [person("a", { email_optout: true })];
    assert.deepEqual(pickAudience("not_started", people, [student("a", { last_activity: null })], NOW), []);
  });
});

describe("rapport d'activité", () => {
  const totals = (patch: Partial<ActivityTotals> = {}): ActivityTotals => ({
    signups: 0, learners: 0, lessons: 0, exercises: 0, attempts: 0, pass_rate: null, average_score: null, certificates: 0, contact_messages: 0, direct_messages: 0, ...patch,
  });
  const report = (current: Partial<ActivityTotals>, previous: Partial<ActivityTotals>): ActivityReport => ({
    days: 30, from: "2026-10-07", to: "2026-11-05", current: totals(current), previous: totals(previous), by_day: [], modules: [{ title: "<Module>", lessons: 3 }], top_students: [],
  });

  it("calcule l'évolution de chaque indicateur", () => {
    const rows = reportRows(report({ lessons: 12, signups: 2, learners: 5 }, { lessons: 4, signups: 5, learners: 5 }));
    const row = (key: string) => rows.find((r) => r.key === key);
    assert.equal(row("lessons")?.delta, "+8");
    assert.equal(row("lessons")?.trend, "up");
    assert.equal(row("signups")?.delta, "−3");
    assert.equal(row("signups")?.trend, "down");
    assert.equal(row("learners")?.delta, "Stable");
  });

  it("n'invente pas de pourcentage sans évaluation", () => {
    const row = reportRows(report({}, {})).find((r) => r.key === "pass_rate");
    assert.equal(row?.value, "—");
    assert.equal(row?.delta, null);
  });

  it("compare les taux en points", () => {
    const row = reportRows(report({ pass_rate: 80 }, { pass_rate: 72.5 })).find((r) => r.key === "pass_rate");
    assert.equal(row?.value, "80 %");
    assert.equal(row?.delta, "+7,5 pts");
  });

  it("le rapport par email échappe les titres", () => {
    assert.ok(reportEmailHtml(report({}, {})).includes("&lt;Module&gt;"));
  });
});

describe("services d'envoi", () => {
  it("chaque service proposé a des réglages cohérents", () => {
    for (const provider of SMTP_PROVIDERS.filter((p) => p.id !== "other")) {
      assert.match(provider.host, /^[a-z0-9.-]+\.[a-z]+$/, provider.id);
      assert.equal(provider.port === 465, provider.security === "tls", provider.id);
    }
  });

  it("explique les erreurs en clair", () => {
    assert.match(explainSmtpError({ code: "EAUTH" }), /Identifiant ou mot de passe/);
    assert.match(explainSmtpError({ message: "getaddrinfo ENOTFOUND smtp.x" }), /introuvable/);
    assert.match(explainSmtpError({ code: "ETIMEDOUT" }), /ne répond pas/);
    assert.match(explainSmtpError({ responseCode: 550 }), /Adresse refusée/);
    assert.match(explainSmtpError(null), /L'envoi a échoué/);
  });
});

describe("envoi réel", () => {
  const base: Omit<SmtpConfig, "port"> = {
    host: "127.0.0.1", security: "none", username: "", password: null, senderName: "IPJ", senderEmail: "no-reply@test.fr", replyTo: "",
  };

  /** Un petit serveur SMTP qui garde ce qu'il reçoit. */
  function sink() {
    const received: string[] = [];
    const server = createServer((socket) => {
      let inData = false;
      let buffer = "";
      socket.write("220 test\r\n");
      socket.on("data", (chunk) => {
        buffer += chunk.toString();
        if (inData) {
          if (buffer.endsWith("\r\n.\r\n")) {
            received.push(buffer);
            buffer = "";
            inData = false;
            socket.write("250 ok\r\n");
          }
          return;
        }
        const lines = buffer.split("\r\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (/^(EHLO|HELO)/i.test(line)) socket.write("250 test\r\n");
          else if (/^DATA/i.test(line)) {
            inData = true;
            socket.write("354 go\r\n");
          } else if (/^QUIT/i.test(line)) socket.end("221 bye\r\n");
          else socket.write("250 ok\r\n");
        }
      });
    });
    return new Promise<{ port: number; received: string[]; close: () => void }>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve({ port: (server.address() as AddressInfo).port, received, close: () => server.close() }));
    });
  }

  it("envoie un email avec l'expéditeur choisi", async () => {
    const smtp = await sink();
    const config = { ...base, port: smtp.port };
    await createTransport(config).sendMail({ from: senderOf(config), to: "marie@test.fr", subject: "Bonjour", text: "Message de test" });
    smtp.close();
    assert.equal(smtp.received.length, 1);
    assert.match(smtp.received[0], /From: IPJ <no-reply@test\.fr>/);
    assert.match(smtp.received[0], /To: marie@test\.fr/);
    assert.match(smtp.received[0], /Message de test/);
  });

  it("donne un conseil si le serveur est injoignable", async () => {
    const closed = await sink();
    closed.close();
    await assert.rejects(
      () => createTransport({ ...base, port: closed.port }).verify(),
      (error) => /Connexion impossible/.test(explainSmtpError(error)),
    );
  });
});

describe("droits", () => {
  let db: Db;
  let admin: string;
  let teacher: string;
  let student: string;

  const denied = async (run: () => Promise<unknown>) => {
    await assert.rejects(run, (error: Error) => /réservé|violates row-level|permission denied/i.test(error.message));
  };

  before(async () => {
    db = await createDb();
    admin = await db.createUser("chef@test.fr", "admin");
    teacher = await db.createUser("prof@test.fr", "teacher");
    student = await db.createUser("eleve@test.fr");
  });

  it("seul l'administrateur lit et modifie les réglages SMTP", async () => {
    await db.as(admin, `update public.email_settings set host = 'smtp.test.fr', password_encrypted = 'v1.a.b.c'`);
    assert.equal((await db.as(admin, `select host from public.email_settings`)).length, 1);
    for (const uid of [teacher, student]) {
      assert.equal((await db.as(uid, `select host from public.email_settings`)).length, 0);
      await db.as(uid, `update public.email_settings set host = 'pirate.fr'`);
    }
    await denied(() => db.as(null, `select host from public.email_settings`));
    const [row] = await db.root<{ host: string }>(`select host from public.email_settings`);
    assert.equal(row.host, "smtp.test.fr");
  });

  it("le journal note le serveur, jamais le mot de passe", async () => {
    await db.as(admin, `update public.email_settings set password_encrypted = 'v1.secret.secret.secret'`);
    const logs = await db.root<{ details: unknown }>(`select details from public.audit_logs where action = 'email.settings'`);
    assert.ok(logs.length > 0);
    assert.ok(logs.every((l) => !JSON.stringify(l.details).includes("secret")));
  });

  it("l'historique et les campagnes sont réservés à l'administrateur", async () => {
    await db.as(admin, `insert into public.email_logs (kind, recipient, subject, status) values ('test', 'a@test.fr', 'Objet', 'sent')`);
    assert.equal((await db.as(student, `select 1 from public.email_logs`)).length, 0);
    assert.equal((await db.as(teacher, `select 1 from public.email_logs`)).length, 0);
    await denied(() => db.as(student, `insert into public.email_logs (kind, recipient, subject) values ('test', 'a@test.fr', 'Objet')`));
    await denied(() => db.as(teacher, `insert into public.email_campaigns (subject, body, audience) values ('Objet', 'Texte', 'students')`));
  });

  it("les rapports sont réservés", async () => {
    await denied(() => db.as(student, `select public.admin_activity_report(30)`));
    await denied(() => db.as(teacher, `select public.admin_activity_report(30)`));
    await denied(() => db.as(student, `select public.admin_email_report(30)`));
    await denied(() => db.as(student, `select public.activity_totals(now(), now())`));
  });

  it("le rapport compte la période et la période précédente", async () => {
    const [lesson] = await db.root<{ id: string }>(`select id from public.lessons limit 1`);
    await db.root(`insert into public.lesson_progress (user_id, lesson_id, status, completed_at) values ($1, $2, 'completed', now())`, [student, lesson.id]);
    const [{ r }] = await db.as<{ r: { days: number; current: ActivityTotals; previous: ActivityTotals; by_day: unknown[]; modules: unknown[]; top_students: unknown[] } }>(admin, `select public.admin_activity_report(30) as r`);
    assert.equal(r.days, 30);
    assert.ok(r.by_day.length >= 30);
    assert.equal(r.current.lessons, 1);
    assert.equal(r.previous.lessons, 0);
    assert.equal(r.modules.length, 1);
    assert.equal(r.top_students.length, 1);
  });

  it("le rapport des emails compte les envois", async () => {
    const [{ r }] = await db.as<{ r: { sent: number; by_day: unknown[] } }>(admin, `select public.admin_email_report(30) as r`);
    assert.equal(r.sent, 1);
    assert.ok(r.by_day.length >= 30);
  });

  it("chacun gère son désabonnement, pas celui des autres", async () => {
    await db.as(student, `update public.profiles set email_optout = true where id = $1`, [student]);
    await db.as(student, `update public.profiles set email_optout = true where id = $1`, [teacher]);
    const rows = await db.root<{ id: string; email_optout: boolean }>(`select id, email_optout from public.profiles where id = any($1)`, [[student, teacher]]);
    assert.equal(rows.find((r) => r.id === student)?.email_optout, true);
    assert.equal(rows.find((r) => r.id === teacher)?.email_optout, false);
  });
});
