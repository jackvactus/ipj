import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { seedDemo } from "../lib/demo/seed";
import { createDb, type Db } from "./helpers/db";

describe("GNOSIS : création de comptes, sauvegardes et contenu du site", () => {
  let db: Db;
  let est: string;
  let director: string;
  let teacher: string;

  before(async () => {
    db = await createDb();
    await db.root("begin");
    const r = await seedDemo((sql, params) => db.root(sql, params), { password: "motdepasse-demo", small: true });
    await db.root("commit");
    est = r.establishmentId;
    director = r.uid.director;
    teacher = r.uid.teacher;
  });

  const newStaff = async (family: string) => {
    const [p] = await db.root<{ id: string }>(`insert into public.persons (establishment_id, family_name, given_names) values ($1, $2, 'Ama') returning id`, [est, family]);
    await db.root(`insert into public.staff_records (establishment_id, person_id, staff_number, job_title) values ($1, $2, $3, 'Secrétaire')`, [est, p.id, `T-${family}`]);
    return p.id;
  };

  it("l'administrateur crée directement le compte d'un membre du personnel, avec son rôle", async () => {
    const person = await newStaff("KOFFI");
    const [res] = await db.as<{ r: { profile_id: string; existing: boolean } }>(director, `select public.create_person_account($1, 'ama.koffi@exemple.tg', 'MotDePasse-2026', 'secretary') as r`, [person]);
    assert.equal(res.r.existing, false);
    const [p] = await db.root<{ profile_id: string; email: string }>(`select profile_id, email from public.persons where id = $1`, [person]);
    assert.equal(p.profile_id, res.r.profile_id);
    assert.equal(p.email, "ama.koffi@exemple.tg");
    const [m] = await db.root<{ role: string; status: string }>(`select role, status from public.memberships where profile_id = $1 and establishment_id = $2`, [res.r.profile_id, est]);
    assert.deepEqual(m, { role: "secretary", status: "active" });
    const [u] = await db.root<{ ok: boolean }>(`select encrypted_password = extensions.crypt('MotDePasse-2026', encrypted_password) as ok from auth.users where id = $1`, [res.r.profile_id]);
    assert.ok(u.ok, "le mot de passe provisoire permet la connexion");
    await assert.rejects(db.as(director, `select public.create_person_account($1, 'autre@exemple.tg', 'MotDePasse-2026', 'secretary')`, [person]), /déjà un compte/);
  });

  it("refuse la création à qui n'administre pas, et un mot de passe trop court", async () => {
    const person = await newStaff("MENSAH");
    await assert.rejects(db.as(teacher, `select public.create_person_account($1, 'k.mensah@exemple.tg', 'MotDePasse-2026', 'teacher')`, [person]));
    await assert.rejects(db.as(director, `select public.create_person_account($1, 'k.mensah@exemple.tg', 'court', 'teacher')`, [person]), /10 caractères/);
  });

  it("journalise une sauvegarde d'établissement et réserve la base complète à la plateforme", async () => {
    await db.as(director, `select public.log_backup($1, 'etablissement', 'sql', 42)`, [est]);
    const [log] = await db.root<{ n: string }>(`select count(*) n from public.audit_logs where action = 'sauvegarde' and establishment_id = $1 and actor_id = $2`, [est, director]);
    assert.equal(Number(log.n), 1);
    await assert.rejects(db.as(teacher, `select public.log_backup($1, 'etablissement', 'sql')`, [est]), /Droit insuffisant/);
    await assert.rejects(db.as(director, `select public.log_backup(null, 'complete', 'dump')`), /Droit insuffisant/);
    await assert.rejects(db.as(director, `select public.log_backup($1, 'inconnue', 'zip')`, [est]), /inconnue/);
  });

  it("valide le contenu du site public au niveau de la base", async () => {
    await db.root(`update public.site_settings set hero_title = 'Une école sereine', banner_active = true, banner_text = 'Inscriptions ouvertes', banner_link = '/contact'`);
    await assert.rejects(db.root(`update public.site_settings set banner_link = 'javascript:alert(1)'`));
    await assert.rejects(db.root(`update public.site_settings set banner_tone = 'rouge'`));
    await assert.rejects(db.root(`update public.site_settings set social_facebook = 'http://facebook.com/x'`));
    await assert.rejects(db.as(teacher, `update public.site_settings set hero_title = 'piraté' where id`).then(async () => {
      const [s] = await db.root<{ hero_title: string }>(`select hero_title from public.site_settings`);
      if (s.hero_title === "piraté") throw new Error("modifié");
      throw new Error("refus silencieux (RLS)");
    }));
  });
});
