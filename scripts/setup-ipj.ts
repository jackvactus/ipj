import { connect } from "./lib/db";
import { BELL_SCHEDULE, FORMATIONS, TRONC_COMMUN } from "../lib/ipj";
import { SCHOOL, schoolAddress } from "../lib/school";

/**
 * Crée la fiche de l'Institut Polytechnique Jameson dans l'ERP, au nom d'un administrateur existant
 * (créé avec npm run db:create-admin) :
 * - établissement d'enseignement supérieur, sans période d'essai ;
 * - une filière par licence (L1 à L3) et par BTS (BTS1 et BTS2), une classe par niveau ;
 * - deux semestres, les horaires de l'IPJ et les matières connues du premier semestre.
 * Aucun tarif n'est saisi : les échéanciers se créent ensuite dans Finances.
 * Ne fait rien si cet administrateur possède déjà un établissement.
 *
 *   npm run db:setup-ipj -- admin@exemple.tg
 */

const SMALL_WORDS = new Set(["a", "au", "aux", "d", "de", "des", "du", "en", "et", "l", "la", "le", "les", "base"]);
const COLORS = ["indigo", "safran", "vert", "garance"] as const;

/** Sigle d'une matière : initiales des mots utiles, par exemple « Algèbre linéaire de base » → ALIN. */
function subjectCode(name: string, used: Set<string>) {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter((w) => w && !SMALL_WORDS.has(w.toLowerCase()));
  let base = words.length > 1 ? words.map((w, i) => (i === 0 ? w.slice(0, 3) : w[0])).join("") : (words[0] ?? "MAT").slice(0, 5);
  base = base.slice(0, 6);
  let code = base;
  for (let n = 2; used.has(code); n++) code = `${base.slice(0, 5)}${n}`;
  used.add(code);
  return code;
}

async function main() {
  const email = process.argv.slice(2).find((a) => !a.startsWith("--"))?.trim().toLowerCase();
  if (!email || !email.includes("@")) throw new Error("Usage : npm run db:setup-ipj -- admin@exemple.tg");

  const programs = FORMATIONS.filter((f) => f.family === "licence" || f.family === "bts").map((f) => {
    const years = f.family === "licence" ? 3 : 2;
    const prefix = f.family === "licence" ? "L" : "BTS";
    return { formation: f, levels: Array.from({ length: years }, (_, i) => `${prefix}${i + 1} ${f.short}`) };
  });

  const client = await connect();
  try {
    await client.query("begin");
    const { rows: users } = await client.query<{ id: string }>(
      `select u.id from auth.users u join public.profiles p on p.id = u.id where lower(u.email) = $1 and p.role = 'admin'`,
      [email],
    );
    if (!users.length) throw new Error(`${email} n'est pas un administrateur. Lancez d'abord npm run db:create-admin.`);
    const userId = users[0].id;

    const { rows: owned } = await client.query(`select 1 from public.tenants where owner_id = $1`, [userId]);
    if (owned.length) {
      await client.query("rollback");
      console.log(`${email} possède déjà un établissement : rien à faire.`);
      return;
    }

    // create_school s'appuie sur auth.uid() : on agit au nom de l'administrateur.
    await client.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: userId, role: "authenticated" })]);
    const payload = {
      name: SCHOOL.name,
      code: SCHOOL.shortName,
      kind: "superieur",
      city: "Lomé",
      phone: SCHOOL.phones[0],
      motto: SCHOOL.motto,
      currency: "XOF",
      structure: programs.map(({ formation, levels }) => ({
        name: formation.title.slice(0, 80),
        kind: "higher",
        registration: 0,
        tuition: 0,
        levels: levels.map((name) => ({ name, classes: 1 })),
      })),
    };
    const { rows: created } = await client.query<{ id: string }>(`select public.create_school($1::jsonb) as id`, [JSON.stringify(payload)]);
    const est = created[0].id;

    await client.query(
      `update public.tenants set plan = 'groupe', subscription_ends_on = null, contact_email = $2, contact_phone = $3
       where id = (select tenant_id from public.establishments where id = $1)`,
      [est, SCHOOL.email, SCHOOL.phones.join(" · ")],
    );
    await client.query(
      `update public.establishments set address = $2, email = $3, phone = $4, brand_color = '#085E90', head_title = 'La Direction'
       where id = $1`,
      [est, schoolAddress(), SCHOOL.email, SCHOOL.phones.join(" · ")],
    );
    await client.query(
      `update public.staff_records set job_title = 'Administrateur de la plateforme' where establishment_id = $1 and staff_number = 'P-0001'`,
      [est],
    );

    // Deux semestres au lieu de trois trimestres.
    const { rows: years } = await client.query<{ id: string; y: number }>(
      `select id, extract(year from starts_on)::int as y from public.academic_years where establishment_id = $1 and status = 'current'`,
      [est],
    );
    const { id: yearId, y } = years[0];
    await client.query(`delete from public.terms where establishment_id = $1`, [est]);
    await client.query(
      `insert into public.terms (establishment_id, academic_year_id, name, kind, position, starts_on, ends_on) values
         ($1, $2, 'Semestre 1', 'semester', 1, make_date($3, 9, 1), make_date($3 + 1, 1, 31)),
         ($1, $2, 'Semestre 2', 'semester', 2, make_date($3 + 1, 2, 1), make_date($3 + 1, 7, 31))`,
      [est, yearId, y],
    );

    // Horaires de l'IPJ.
    await client.query(`delete from public.bell_slots where establishment_id = $1`, [est]);
    let hour = 0;
    for (const [i, slot] of BELL_SCHEDULE.entries()) {
      const isBreak = "pause" in slot;
      const label = isBreak ? slot.pause : `H${++hour}`;
      await client.query(
        `insert into public.bell_slots (establishment_id, label, starts_at, ends_at, position, is_break) values ($1, $2, $3, $4, $5, $6)`,
        [est, label, slot.start, slot.end, i + 1, isBreak],
      );
    }

    // Matières de l'IPJ à la place des matières de collège et lycée.
    await client.query(`delete from public.program_subjects where establishment_id = $1`, [est]);
    await client.query(`delete from public.subjects where establishment_id = $1`, [est]);
    const names = [...new Set(programs.flatMap(({ formation }) => formation.subjects ?? []))];
    const used = new Set<string>();
    const subjectIds = new Map<string, string>();
    for (const [i, name] of names.entries()) {
      const { rows } = await client.query<{ id: string }>(
        `insert into public.subjects (establishment_id, code, name, color) values ($1, $2, $3, $4) returning id`,
        [est, subjectCode(name, used), name, COLORS[i % COLORS.length]],
      );
      subjectIds.set(name, rows[0].id);
    }
    const tronc = new Set<string>(TRONC_COMMUN);
    for (const { formation } of programs) {
      if (!formation.subjects?.length) continue;
      const { rows } = await client.query<{ program_id: string; level_id: string }>(
        `select p.id as program_id, l.id as level_id from public.programs p
           join public.cycles c on c.id = p.cycle_id
           join public.levels l on l.cycle_id = c.id and l.position = 1
         where p.establishment_id = $1 and c.name = $2`,
        [est, formation.title.slice(0, 80)],
      );
      if (!rows.length) continue;
      for (const name of formation.subjects) {
        await client.query(
          `insert into public.program_subjects (establishment_id, program_id, level_id, subject_id, coefficient, weekly_hours, teaching_unit)
           values ($1, $2, $3, $4, 1, 2, $5)`,
          [est, rows[0].program_id, rows[0].level_id, subjectIds.get(name), tronc.has(name) ? "Tronc commun" : "Spécialité"],
        );
      }
    }

    await client.query("commit");
    const { rows: summary } = await client.query(
      `select (select count(*) from public.cycles where establishment_id = $1)::int as filieres,
              (select count(*) from public.classes where establishment_id = $1)::int as classes,
              (select count(*) from public.subjects where establishment_id = $1)::int as matieres,
              (select count(*) from public.terms where establishment_id = $1)::int as semestres`,
      [est],
    );
    console.log(`\n${SCHOOL.name} créé dans l'ERP pour ${email}.`, summary[0], "\n");
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
