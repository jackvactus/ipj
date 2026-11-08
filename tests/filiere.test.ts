import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FILIERE_MAX, filiereOf, filiereSchema, normalizeFiliere } from "../lib/filiere";

describe("filière", () => {
  it("nettoie les espaces et met une majuscule", () => {
    assert.equal(normalizeFiliere("  comptabilité   et  gestion "), "Comptabilité et gestion");
  });

  it("refuse les valeurs vides ou d'un autre type", () => {
    assert.equal(normalizeFiliere("   "), null);
    assert.equal(normalizeFiliere(42), null);
    assert.equal(normalizeFiliere(undefined), null);
  });

  it("coupe les valeurs trop longues", () => {
    assert.equal(normalizeFiliere("a".repeat(200))?.length, FILIERE_MAX);
  });

  it("lit la filière dans les métadonnées du compte", () => {
    assert.equal(filiereOf({ full_name: "Awa", filiere: "informatique" }), "Informatique");
    assert.equal(filiereOf({ full_name: "Awa" }), null);
    assert.equal(filiereOf(null), null);
  });

  it("exige au moins deux caractères à l'inscription", () => {
    assert.equal(filiereSchema.safeParse(" a ").success, false);
    assert.equal(filiereSchema.safeParse(null).success, false);
    assert.deepEqual(filiereSchema.safeParse(" réseaux ").data, "Réseaux");
  });
});
