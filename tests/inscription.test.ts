import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PHOTOS } from "../lib/content/photos";
import { academicYear, cleanName, emailProblem, nameProblem, passwordChecks, passwordProblem, strengthOf } from "../lib/inscription";
import { FILIERE_GROUPS } from "../lib/ipj";

describe("Saisie de l'inscription en ligne", () => {
  it("accepte les noms usuels, accents, tirets et apostrophes compris", () => {
    for (const name of ["Amegah", "Kossi Jean", "Adjo-Mawuena", "N’Guessan", "O'Neil", "Éyram", "  Ama   Délali  "]) {
      assert.equal(nameProblem(name, "prénom"), null, name);
    }
    assert.equal(cleanName("  Ama   Délali  "), "Ama Délali");
  });

  it("refuse les noms vides, trop longs ou avec des chiffres", () => {
    assert.equal(nameProblem(" ", "nom"), "Indiquez votre nom.");
    assert.equal(nameProblem("A", "nom"), "Indiquez votre nom.");
    assert.equal(nameProblem("x".repeat(61), "nom"), "Votre nom est trop long.");
    assert.equal(nameProblem("Test123", "nom"), "Votre nom ne doit contenir que des lettres.");
    assert.equal(nameProblem("-Kossi", "prénom"), "Votre prénom ne doit contenir que des lettres.");
  });

  it("contrôle l'adresse email et le mot de passe comme le serveur", () => {
    assert.equal(emailProblem(""), "Indiquez votre adresse email.");
    assert.equal(emailProblem("kossi@"), "Adresse email invalide.");
    assert.equal(emailProblem("kossi@exemple"), "Adresse email invalide.");
    assert.equal(emailProblem(" kossi.amegah@exemple.tg "), null);
    assert.ok(passwordProblem("court"));
    assert.ok(passwordProblem("x".repeat(73)));
    assert.equal(passwordProblem("assez-long"), null);
  });

  it("note la solidité du mot de passe de 0 à 4", () => {
    assert.equal(strengthOf("Ab1!"), 0);
    assert.equal(strengthOf("abcdefgh"), 1);
    assert.equal(strengthOf("Abcdefgh"), 2);
    assert.equal(strengthOf("Abcdefg1"), 3);
    assert.equal(strengthOf("Abcdefgh1234"), 4);
    assert.deepEqual(passwordChecks("Écolé2026").map((c) => c.ok), [true, true, true]);
  });

  it("donne l'année universitaire, qui commence en septembre", () => {
    assert.equal(academicYear(new Date(2026, 11, 23)), "2026-2027");
    assert.equal(academicYear(new Date(2027, 7, 31)), "2026-2027");
    assert.equal(academicYear(new Date(2027, 8, 1)), "2027-2028");
  });

  it("présente chaque filière avec une photo et un onglet", () => {
    assert.equal(new Set(FILIERE_GROUPS.map((g) => g.id)).size, FILIERE_GROUPS.length);
    for (const group of FILIERE_GROUPS) {
      assert.ok(group.tab && group.tabShort && group.hint, group.id);
      for (const option of group.options) assert.ok(PHOTOS[option.photo], option.value);
    }
  });
});
