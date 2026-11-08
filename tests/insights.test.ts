import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { riskReasons, studentsAtRisk } from "../lib/insights";
import type { StudentRow } from "../lib/types";

const NOW = new Date("2026-11-04T12:00:00Z").getTime();
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

const student = (patch: Partial<StudentRow> = {}): StudentRow => ({
  id: "a",
  full_name: "Marie Dupont",
  email: "marie@exemple.fr",
  is_active: true,
  created_at: daysAgo(30),
  completed_lessons: 10,
  progress: 40,
  last_activity: daysAgo(1),
  attempts: 2,
  passed_attempts: 2,
  failed_attempts: 0,
  average_score: 85,
  certificate_code: null,
  ...patch,
});

describe("étudiants en difficulté", () => {
  it("ne signale pas un étudiant qui avance bien", () => {
    assert.deepEqual(riskReasons(student(), NOW), []);
  });

  it("signale une inactivité prolongée", () => {
    assert.match(riskReasons(student({ last_activity: daysAgo(20) }), NOW)[0], /Inactif depuis 20 jours/);
  });

  it("ne signale pas l'inactivité d'un étudiant qui a tout terminé", () => {
    assert.deepEqual(riskReasons(student({ last_activity: daysAgo(40), progress: 100 }), NOW), []);
  });

  it("signale un étudiant qui n'a jamais commencé", () => {
    const reasons = riskReasons(student({ last_activity: null, created_at: daysAgo(10), attempts: 0, passed_attempts: 0, average_score: null }), NOW);
    assert.match(reasons[0], /N'a pas commencé depuis 10 jours/);
  });

  it("laisse du temps à un nouvel inscrit", () => {
    assert.deepEqual(riskReasons(student({ last_activity: null, created_at: daysAgo(2), average_score: null }), NOW), []);
  });

  it("signale une note moyenne faible", () => {
    assert.match(riskReasons(student({ average_score: 42.5 }), NOW)[0], /42,5 %/);
  });

  it("signale des échecs répétés, mais pas un échec isolé", () => {
    assert.deepEqual(riskReasons(student({ failed_attempts: 1, passed_attempts: 0 }), NOW), []);
    assert.match(riskReasons(student({ failed_attempts: 3, passed_attempts: 1 }), NOW)[0], /3 évaluations non validées/);
  });

  it("écarte les comptes désactivés et les étudiants diplômés", () => {
    const list = [
      student({ id: "b", is_active: false, average_score: 10 }),
      student({ id: "c", certificate_code: "II-2026-AAAAAAAA", average_score: 10 }),
    ];
    assert.deepEqual(studentsAtRisk(list, NOW), []);
  });

  it("place en tête les situations les plus préoccupantes", () => {
    const list = [
      student({ id: "faible", average_score: 40 }),
      student({ id: "critique", average_score: 30, last_activity: daysAgo(30), failed_attempts: 4, passed_attempts: 0 }),
    ];
    assert.equal(studentsAtRisk(list, NOW)[0].student.id, "critique");
  });
});
