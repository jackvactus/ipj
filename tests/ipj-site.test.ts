import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { ONLINE_COURSES } from "../lib/ipj";
import { createDb, type Db } from "./helpers/db";

let db: Db;
let admin: string;
let teacher: string;
let student: string;

const refused = (run: () => Promise<unknown>) =>
  assert.rejects(run, (error: Error) => /violates row-level|permission denied|check constraint/i.test(error.message));

before(async () => {
  db = await createDb();
  admin = await db.createUser("direction@ipj.test", "admin");
  teacher = await db.createUser("formateur@ipj.test", "teacher");
  student = await db.createUser("etudiant@ipj.test");
});

describe("IPJ : cours en ligne", () => {
  it("les deux cours de l'IPJ sont publiés et lisibles par un visiteur", async () => {
    const rows = await db.as<{ slug: string; url: string; lessons: number }>(null, `select slug, url, lessons from public.online_courses order by sort`);
    assert.deepEqual(rows.map((r) => r.url), ["https://algorithme-tau.vercel.app/", "https://ic3-ivory.vercel.app/"]);
    assert.deepEqual(rows.map((r) => r.lessons), [64, 50]);
  });

  it("la liste de secours du code correspond aux cours de la base", async () => {
    const rows = await db.root<{ slug: string; url: string }>(`select slug, url from public.online_courses order by sort`);
    assert.deepEqual(rows, ONLINE_COURSES.map((c) => ({ slug: c.slug, url: c.url })));
  });

  it("seul l'administrateur du site ajoute, modifie ou masque un cours", async () => {
    await refused(() => db.as(null, `insert into public.online_courses (slug, title, url) values ('pirate', 'Piraté', 'https://x.test')`));
    await refused(() => db.as(student, `insert into public.online_courses (slug, title, url) values ('pirate', 'Piraté', 'https://x.test')`));
    await db.as(teacher, `update public.online_courses set title = 'Piraté'`);
    const titles = await db.root<{ title: string }>(`select title from public.online_courses`);
    assert.ok(titles.every((t) => t.title !== "Piraté"), "un enseignant ne modifie pas le catalogue");

    await db.as(admin, `insert into public.online_courses (slug, title, url, published, sort) values ('automatisme', 'Automatisme industriel', 'https://automatisme.example.org/', false, 30)`);
    const visible = await db.as<{ slug: string }>(null, `select slug from public.online_courses`);
    assert.ok(!visible.some((r) => r.slug === "automatisme"), "un cours non publié reste caché");
    const own = await db.as<{ slug: string }>(admin, `select slug from public.online_courses`);
    assert.ok(own.some((r) => r.slug === "automatisme"), "l'administrateur voit ses brouillons");
    const [log] = await db.root<{ n: string }>(`select count(*) n from public.audit_logs where entity = 'online_courses' and actor_id = $1`, [admin]);
    assert.equal(Number(log.n), 1);
  });

  it("n'accepte qu'un lien https", async () => {
    await refused(() => db.as(admin, `insert into public.online_courses (slug, title, url) values ('http', 'Lien non chiffré', 'http://x.test')`));
    await refused(() => db.as(admin, `insert into public.online_courses (slug, title, url) values ('js', 'Lien script', 'javascript:alert(1)')`));
  });
});

describe("IPJ : photos du site", () => {
  it("l'administrateur garnit un emplacement, le visiteur ne voit que les photos actives", async () => {
    await db.as(admin, `insert into public.site_photos (slot, path, alt) values ('accueil', 'site/atelier-1.jpg', 'L''atelier de l''IPJ')`);
    await db.as(admin, `insert into public.site_photos (slot, path, alt, active) values ('galerie', 'site/brouillon.jpg', 'Photo en attente', false)`);
    const seen = await db.as<{ slot: string }>(null, `select slot from public.site_photos`);
    assert.deepEqual(seen.map((r) => r.slot), ["accueil"]);
  });

  it("refuse l'écriture à qui n'administre pas le site", async () => {
    await refused(() => db.as(null, `insert into public.site_photos (slot, path, alt) values ('accueil', 'site/x.jpg', 'Intrus')`));
    await refused(() => db.as(teacher, `insert into public.site_photos (slot, path, alt) values ('accueil', 'site/x.jpg', 'Intrus')`));
    await db.as(student, `delete from public.site_photos`);
    const [n] = await db.root<{ n: string }>(`select count(*) n from public.site_photos`);
    assert.equal(Number(n.n), 2);
  });

  it("vérifie l'emplacement et le chemin du fichier", async () => {
    await refused(() => db.as(admin, `insert into public.site_photos (slot, path, alt) values ('accueil', '../secret.jpg', 'Chemin invalide')`));
    await refused(() => db.as(admin, `insert into public.site_photos (slot, path, alt) values ('Accueil !', 'site/x.jpg', 'Emplacement invalide')`));
  });
});

describe("IPJ : coordonnées par défaut", () => {
  it("le site démarre avec les coordonnées de l'Institut", async () => {
    const [s] = await db.as<{ organization: string; phone: string; contact_email: string }>(null, `select organization, phone, contact_email from public.site_settings`);
    assert.equal(s.organization, "Institut Polytechnique Jameson");
    assert.match(s.phone, /\+228 90 07 01 01/);
    assert.equal(s.contact_email, "ipj.industrie@gmail.com");
  });
});
