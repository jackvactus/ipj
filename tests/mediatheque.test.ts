import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { seedDemo } from "../lib/demo/seed";
import { createDb, type Db } from "./helpers/db";

describe("GNOSIS : médiathèque", () => {
  let db: Db;
  let est: string;
  let other: string;
  let uid: Record<string, string>;

  before(async () => {
    db = await createDb();
    await db.root("begin");
    const r = await seedDemo((sql, params) => db.root(sql, params), { password: "motdepasse-demo", small: true });
    await db.root("commit");
    est = r.establishmentId;
    uid = r.uid;
    const [o] = await db.root<{ id: string }>(`select id from public.establishments where id <> $1 limit 1`, [est]);
    other = o.id;
  });

  const add = (who: string, establishment: string, name: string) =>
    db.as(who, `insert into public.media_assets (establishment_id, folder, name, path, mime, size) values ($1::uuid, 'Photos', $2, $1::text || '/' || $2, 'image/png', 1200) returning id`, [establishment, name]);

  it("le module est activé et le secrétariat reçoit le droit", async () => {
    const [m] = await db.root<{ n: string }>(`select count(*) n from public.establishment_modules where establishment_id = $1 and module = 'mediatheque' and enabled`, [est]);
    assert.equal(Number(m.n), 1);
    const [c] = await db.as<{ c: { establishments: { id: string; caps: string[] }[] } }>(uid.secretary, `select public.erp_context() as c`);
    assert.ok(c.c.establishments.find((e) => e.id === est)?.caps.includes("media.manage"));
  });

  it("le secrétariat dépose et range, l'enseignant consulte sans modifier", async () => {
    const [row] = await add(uid.secretary, est, "rentree.png");
    assert.ok(row);
    await db.as(uid.secretary, `insert into storage.objects (bucket_id, name) values ('mediatheque', $1)`, [`${est}/rentree.png`]);
    await assert.rejects(add(uid.teacher, est, "prof.png"), /row-level security|policy/i);
    await assert.rejects(db.as(uid.teacher, `insert into storage.objects (bucket_id, name) values ('mediatheque', $1)`, [`${est}/prof.png`]), /row-level security|policy/i);
    assert.equal((await db.as(uid.teacher, `select 1 from public.media_assets where name = 'rentree.png'`)).length, 1);
    assert.equal((await db.as(uid.teacher, `select 1 from storage.objects where name = $1`, [`${est}/rentree.png`])).length, 1);
    const changed = await db.as(uid.teacher, `update public.media_assets set folder = 'Autre' where name = 'rentree.png' returning id`);
    assert.equal(changed.length, 0);
  });

  it("les familles et les élèves ne voient pas la médiathèque", async () => {
    for (const who of [uid.parent, uid.student]) {
      assert.equal((await db.as(who, `select 1 from public.media_assets`)).length, 0);
      assert.equal((await db.as(who, `select 1 from storage.objects where bucket_id = 'mediatheque'`)).length, 0);
    }
  });

  it("un fichier reste dans le dossier de son établissement", async () => {
    await assert.rejects(
      db.as(uid.secretary, `insert into public.media_assets (establishment_id, name, path, mime, size) values ($1, 'x.png', $2, 'image/png', 1)`, [est, `${other}/x.png`]),
      /check|violates/i,
    );
    await assert.rejects(add(uid.secretary, other, "ailleurs.png"), /row-level security|policy/i);
    await assert.rejects(db.as(uid.secretary, `insert into storage.objects (bucket_id, name) values ('mediatheque', $1)`, [`${other}/ailleurs.png`]), /row-level security|policy/i);
  });

  it("le secrétariat supprime ; le type de fichier est déduit", async () => {
    const [r] = await db.root<{ kind: string }>(`select kind from public.media_assets where name = 'rentree.png'`);
    assert.equal(r.kind, "image");
    const gone = await db.as(uid.secretary, `delete from public.media_assets where name = 'rentree.png' returning id`);
    assert.equal(gone.length, 1);
  });
});
