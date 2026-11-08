import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  activityCalendar, badgesFor, computeStreak, computeXp, currentWeek, dayKey, levelFor, LEVELS, mondayOf, nextBadge, shiftDay,
  weeklySeries, type LearningSnapshot,
} from "../lib/gamification";

const snapshot = (over: Partial<LearningSnapshot> = {}): LearningSnapshot => ({
  totalLessons: 40,
  completedLessons: 0,
  totalModules: 10,
  completedModules: 0,
  seconds: 0,
  exercises: 0,
  attempts: [],
  hasCertificate: false,
  longestStreak: 0,
  ...over,
});

describe("jours", () => {
  it("découpe les journées dans le fuseau du site", () => {
    assert.equal(dayKey("2026-11-04T23:30:00Z"), "2026-11-05");
    assert.equal(dayKey("2026-11-04T22:30:00Z"), "2026-11-04");
  });

  it("traverse les changements de mois et d'année", () => {
    assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
    assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  });

  it("retrouve le lundi, y compris depuis un dimanche", () => {
    assert.equal(mondayOf("2026-11-08"), "2026-11-02");
    assert.equal(mondayOf("2026-11-02"), "2026-11-02");
  });
});

describe("séries", () => {
  it("compte les jours consécutifs jusqu'à aujourd'hui", () => {
    const streak = computeStreak(["2026-11-02", "2026-11-03", "2026-11-04"], "2026-11-04");
    assert.deepEqual(streak, { current: 3, longest: 3, activeToday: true });
  });

  it("garde la série si l'étudiant n'a pas encore travaillé aujourd'hui", () => {
    const streak = computeStreak(["2026-11-02", "2026-11-03"], "2026-11-04");
    assert.equal(streak.current, 2);
    assert.equal(streak.activeToday, false);
  });

  it("perd la série après un jour manqué, mais garde le record", () => {
    const streak = computeStreak(["2026-10-20", "2026-10-21", "2026-10-22", "2026-11-02"], "2026-11-04");
    assert.equal(streak.current, 0);
    assert.equal(streak.longest, 3);
  });

  it("ne compte rien sans activité", () => {
    assert.deepEqual(computeStreak([], "2026-11-04"), { current: 0, longest: 0, activeToday: false });
  });
});

describe("calendriers", () => {
  it("place la semaine en cours du lundi au dimanche", () => {
    const week = currentWeek(["2026-11-03"], "2026-11-04");
    assert.equal(week.length, 7);
    assert.equal(week[0].key, "2026-11-02");
    assert.equal(week[1].active, true);
    assert.equal(week[2].isToday, true);
    assert.equal(week[3].isFuture, true);
  });

  it("termine le calendrier d'activité sur la semaine en cours", () => {
    const grid = activityCalendar(new Map([["2026-11-04", 12], ["2026-11-03", 1]]), "2026-11-04", 4);
    assert.equal(grid.length, 4);
    assert.equal(grid[3][2].key, "2026-11-04");
    assert.equal(grid[3][2].level, 4);
    assert.equal(grid[3][1].level, 1);
    assert.equal(grid[3][6].isFuture, true);
  });

  it("regroupe les événements par semaine", () => {
    const series = weeklySeries(["2026-11-03", "2026-11-04", "2026-10-27"], "2026-11-04", 2);
    assert.deepEqual(series, [{ label: "26/10", value: 1 }, { label: "02/11", value: 2 }]);
  });
});

describe("points et niveaux", () => {
  it("additionne l'activité réelle", () => {
    const xp = computeXp(snapshot({
      completedLessons: 3, completedModules: 1, exercises: 2, attempts: [{ score: 80, passed: true }, { score: 20, passed: false }],
    }));
    assert.equal(xp, 60 + 50 + 10 + 20 + 30);
  });

  it("commence au premier niveau", () => {
    assert.deepEqual(levelFor(0), { rank: 1, title: LEVELS[0].title, xp: 0, percent: 0, nextTitle: LEVELS[1].title, toNext: 100 });
  });

  it("passe de niveau exactement au seuil", () => {
    assert.equal(levelFor(99).rank, 1);
    assert.equal(levelFor(100).rank, 2);
  });

  it("plafonne au dernier niveau", () => {
    const level = levelFor(99_999);
    assert.equal(level.rank, LEVELS.length);
    assert.equal(level.percent, 100);
    assert.equal(level.nextTitle, null);
    assert.equal(level.toNext, 0);
  });
});

describe("succès", () => {
  const find = (s: LearningSnapshot, id: string) => badgesFor(s).find((b) => b.id === id)!;

  it("n'accorde rien à un nouvel étudiant", () => {
    assert.equal(badgesFor(snapshot()).filter((b) => b.earned).length, 0);
  });

  it("donne la progression d'un succès en cours", () => {
    const badge = find(snapshot({ completedLessons: 2 }), "bon-rythme");
    assert.equal(badge.earned, false);
    assert.equal(badge.percent, 40);
  });

  it("ne dépasse jamais 100 %", () => {
    const badge = find(snapshot({ completedLessons: 12 }), "bon-rythme");
    assert.equal(badge.earned, true);
    assert.equal(badge.percent, 100);
  });

  it("n'accorde pas « Tout lu » à une formation vide", () => {
    assert.equal(find(snapshot({ totalLessons: 0 }), "tout-lu").earned, false);
  });

  it("récompense la meilleure note, pas la dernière", () => {
    const s = snapshot({ attempts: [{ score: 40, passed: false }, { score: 95, passed: true }] });
    assert.equal(find(s, "excellence").earned, true);
    assert.equal(find(s, "sans-faute").earned, false);
  });

  it("propose le succès le plus proche", () => {
    const next = nextBadge(badgesFor(snapshot({ completedLessons: 4 })));
    assert.equal(next?.id, "bon-rythme");
  });

  it("ne propose plus rien quand tout est obtenu", () => {
    assert.equal(nextBadge(badgesFor(snapshot({
      completedLessons: 40, completedModules: 10, seconds: 20_000, exercises: 12, longestStreak: 8,
      attempts: [{ score: 100, passed: true }], hasCertificate: true,
    }))), null);
  });
});
