import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filiereSchema } from "../lib/filiere";
import { FILIERE_GROUPS, FILIERE_OPTIONS, FORMATIONS, filiereForSlug, isIpjFiliere } from "../lib/ipj";

describe("Filières de l'inscription IPJ", () => {
  it("couvrent chaque formation du site, une seule fois", () => {
    assert.equal(FILIERE_OPTIONS.length, FORMATIONS.length);
    assert.equal(new Set(FILIERE_OPTIONS.map((o) => o.value)).size, FILIERE_OPTIONS.length);
    assert.ok(FILIERE_GROUPS.every((g) => g.options.length > 0));
  });

  it("passent la validation du compte sans être modifiées", () => {
    for (const { value } of FILIERE_OPTIONS) {
      const parsed = filiereSchema.safeParse(value);
      assert.ok(parsed.success, value);
      assert.equal(parsed.data, value);
      assert.ok(isIpjFiliere(parsed.data));
    }
  });

  it("refusent une filière hors liste", () => {
    assert.equal(isIpjFiliere("Comptabilité"), false);
    assert.equal(isIpjFiliere(""), false);
  });

  it("se présélectionnent depuis la page d'une formation", () => {
    assert.equal(filiereForSlug("licence-genie-mecanique"), "Licence Génie mécanique");
    assert.equal(filiereForSlug("bts-electrotechnique"), "BTS Électrotechnique");
    assert.equal(filiereForSlug("inconnue"), "");
    assert.equal(filiereForSlug(undefined), "");
  });
});
