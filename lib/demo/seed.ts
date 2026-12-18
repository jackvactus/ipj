import { solveTimetable } from "../erp/timetable";
import { SCHOOL } from "../school";

/**
 * Jeu de démonstration. Toutes les personnes et le complexe scolaire sont
 * fictifs (adresses en « .example », domaine réservé). Les opérations passent
 * par les fonctions métier, sous l'identité d'un compte qui a le droit de les
 * faire : si ce jeu se charge, les parcours fonctionnent.
 */
export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;
export type DemoAccount = { role: string; label: string; email: string };

const FAMILY = ["ADJOVI", "AGBEKO", "KOFFI", "AMEGAN", "TCHALLA", "BAWA", "AKAKPO", "DOSSOU", "MENSAH", "AYITE", "KPODO", "SAMA", "TCHAKONDO", "ALASSANI", "OURO", "KOMBATE", "LARE", "DOUTI", "NABINE", "YAOVI", "EKUE", "AFANOU", "GBEDEMA", "KOUDJO", "ATTIOGBE", "SEDDOH", "AMOUZOU", "HOUNKPE", "TOSSOU", "AZIABLE", "DOGBE", "NOUWOSSAN"];
const GIRLS = ["Afi", "Akouvi", "Yawa", "Abla", "Essi", "Dzifa", "Akpene", "Adjoa", "Ama", "Enyonam", "Farida", "Aminata", "Mariam", "Samira", "Grâce", "Divine", "Esther", "Ruth", "Sena", "Mawuena", "Kafui", "Rita", "Nadège", "Irène"];
const BOYS = ["Kossi", "Komlan", "Kodjo", "Edem", "Selom", "Mawuli", "Elom", "Yao", "Kwami", "Rachid", "Ibrahim", "Issa", "Emmanuel", "Espoir", "Prosper", "Samuel", "Kokou", "Folly", "Anani", "Dodji", "Séna", "Gérard", "Moussa", "Firmin"];
const JOBS = ["Commerçante", "Enseignant", "Infirmière", "Chauffeur", "Comptable", "Couturière", "Agriculteur", "Ingénieur", "Mécanicien", "Restauratrice"];
const CITIES = ["Agoè", "Adidogomé", "Bè", "Tokoin", "Hédzranawoé", "Baguida", "Kégué", "Nyékonakpoè"];

function prng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

export async function seedDemo(q: Query, options: { password: string; small?: boolean; log?: (text: string) => void }) {
  const log = options.log ?? (() => {});
  const rand = prng(20261216);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const one = async <T = { id: string }>(sql: string, params: unknown[] = []) => (await q<T>(sql, params))[0];
  const actAs = (uid: string) => q(`select set_config('request.jwt.claim.sub', $1, true)`, [uid]);

  /** Insertion groupée : un seul aller-retour par table. */
  async function ins<T = { id: string }>(table: string, rows: Record<string, unknown>[], returning = "id"): Promise<T[]> {
    if (!rows.length) return [];
    const cols = Object.keys(rows[0]);
    const out: T[] = [];
    const chunk = Math.max(1, Math.floor(20000 / cols.length));
    for (let i = 0; i < rows.length; i += chunk) {
      const part = rows.slice(i, i + chunk);
      const params = part.flatMap((r) => cols.map((c) => { const v = r[c]; return v !== null && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(v) : v ?? null; }));
      const values = part.map((_, r) => `(${cols.map((__, c) => `$${r * cols.length + c + 1}`).join(",")})`).join(",");
      out.push(...(await q<T>(`insert into public.${table} (${cols.join(",")}) values ${values} returning ${returning}`, params)));
    }
    return out;
  }

  await q(`select set_config('app.skip_audit', 'on', true)`);
  const today = iso(new Date());
  const now = new Date();
  const y = now.getUTCMonth() >= 7 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;

  // ─── Client et établissements ───────────────────────────────────────────
  const tenant = await one(`insert into public.tenants (name, slug, plan, subscription_ends_on, student_limit, contact_email) values ('INOV AFRIK — démonstration', 'inov-afrik-demo', 'groupe', $1, 2000, 'contact@palmiers.example') returning id`, [`${y + 2}-07-31`]);
  const est = (await one(`insert into public.establishments (tenant_id, name, code, kind, motto, address, city, phone, email, head_name, head_title, is_demo, library_penalty_per_day)
    values ($1, 'Complexe scolaire Les Palmiers', 'PALM', 'secondaire', 'Apprendre, comprendre, servir', 'Boulevard du 30 Août', 'Lomé', '+228 00 00 00 00', 'contact@palmiers.example', 'Mme Akossiwa HOUNKPE', 'La Directrice', true, 50) returning id`, [tenant.id])).id;
  const ipj = (await one(`insert into public.establishments (tenant_id, name, code, kind, motto, address, city, is_demo) values ($1, $2, 'IPJ', 'professionnel', $3, $4, 'Lomé', true) returning id`,
    [tenant.id, SCHOOL.name, SCHOOL.motto, `${SCHOOL.address.street}, ${SCHOOL.address.district}`])).id;
  await q(`insert into public.establishment_modules (establishment_id, module) select e, m.code from unnest($1::uuid[]) e cross join public.erp_modules m`, [[est, ipj]]);
  const e = { establishment_id: est };

  // ─── Structure ──────────────────────────────────────────────────────────
  const [scheme] = await ins("grading_schemes", [{ ...e, code: "tg-secondaire-20", name: "Secondaire sur 20" }]);
  const [campus] = await ins("campuses", [{ ...e, name: "Campus principal", address: "Boulevard du 30 Août, Lomé", is_main: true }]);
  const [college, lycee] = await ins("cycles", [{ ...e, name: "Collège", kind: "lower_secondary", position: 1 }, { ...e, name: "Lycée", kind: "upper_secondary", position: 2 }]);
  const levelRows = await ins<{ id: string; name: string }>("levels", ["6e", "5e", "4e", "3e", "2nde", "1ère", "Tle"].map((name, i) => ({ ...e, cycle_id: i < 4 ? college.id : lycee.id, name, position: i + 1 })), "id, name");
  const level = Object.fromEntries(levelRows.map((l) => [l.name, l.id]));
  const [general, scientifique] = await ins("departments", [{ ...e, name: "Enseignement général", code: "EG" }, { ...e, name: "Sciences", code: "SC" }]);
  const [prColl, prLyc] = await ins("programs", [
    { ...e, department_id: general.id, cycle_id: college.id, grading_scheme_id: scheme.id, code: "COLLEGE", name: "Collège général", credential: "BEPC" },
    { ...e, department_id: scientifique.id, cycle_id: lycee.id, grading_scheme_id: scheme.id, code: "SERIE-D", name: "Lycée série D", credential: "Baccalauréat D" }]);
  const [year] = await ins("academic_years", [{ ...e, label: `${y}-${y + 1}`, starts_on: `${y}-09-14`, ends_on: `${y + 1}-07-16`, status: "current" }]);
  await ins("academic_years", [{ ...e, label: `${y + 1}-${y + 2}`, starts_on: `${y + 1}-09-13`, ends_on: `${y + 2}-07-15`, status: "planned" }]);
  const terms = await ins("terms", [
    { ...e, academic_year_id: year.id, name: "1er trimestre", position: 1, starts_on: `${y}-09-14`, ends_on: `${y}-12-19` },
    { ...e, academic_year_id: year.id, name: "2e trimestre", position: 2, starts_on: `${y + 1}-01-04`, ends_on: `${y + 1}-03-27` },
    { ...e, academic_year_id: year.id, name: "3e trimestre", position: 3, starts_on: `${y + 1}-04-12`, ends_on: `${y + 1}-07-10` }]);
  await ins("calendar_days", [
    { ...e, title: "Congés de fin d'année", kind: "vacation", starts_on: `${y}-12-20`, ends_on: `${y + 1}-01-03` },
    { ...e, title: "Fête de l'Indépendance", kind: "holiday", starts_on: `${y + 1}-04-27`, ends_on: `${y + 1}-04-27` },
    { ...e, title: "Fête du Travail", kind: "holiday", starts_on: `${y + 1}-05-01`, ends_on: `${y + 1}-05-01` },
    { ...e, title: "Compositions du 2e trimestre", kind: "exam", starts_on: `${y + 1}-03-15`, ends_on: `${y + 1}-03-20` }]);
  const slots = await ins<{ id: string; position: number; is_break: boolean }>("bell_slots", ([["H1", "07:00", "07:55"], ["H2", "07:55", "08:50"], ["H3", "08:50", "09:45"], ["Récréation", "09:45", "10:10"], ["H4", "10:10", "11:05"], ["H5", "11:05", "12:00"], ["H6", "15:00", "15:55"], ["H7", "15:55", "16:50"]] as const)
    .map(([label, starts_at, ends_at], i) => ({ ...e, label, starts_at, ends_at, position: i + 1, is_break: label === "Récréation" })), "id, position, is_break");

  const SUBJECTS = [
    ["MATH", "Mathématiques", "indigo", 5, 4], ["FR", "Français", "garance", 5, 4], ["ANG", "Anglais", "safran", 3, 2], ["PC", "Physique-Chimie", "vert", 3, 3],
    ["SVT", "Sciences de la vie et de la Terre", "vert", 3, 3], ["HG", "Histoire-Géographie", "safran", 3, 2], ["EPS", "Éducation physique", "garance", 2, 1], ["ECM", "Éducation civique et morale", "indigo", 1, 1], ["INFO", "Informatique", "indigo", 1, 1],
  ] as const;
  const subjectRows = await ins<{ id: string; code: string }>("subjects", SUBJECTS.map(([code, name, color]) => ({ ...e, code, name, color })), "id, code");
  const subject = Object.fromEntries(subjectRows.map((s) => [s.code, s.id]));
  await ins("program_subjects", [prColl, prLyc].flatMap((p) => SUBJECTS.map(([code, , , hours, coef]) => ({ ...e, program_id: p.id, level_id: null, subject_id: subject[code], weekly_hours: hours, coefficient: p === prLyc && ["PC", "SVT"].includes(code) ? coef + 1 : coef, eliminatory_below: ["MATH", "FR"].includes(code) ? 5 : null }))));

  // ─── Personnel ──────────────────────────────────────────────────────────
  const STAFF: [string, string, string, string, string | null, string | null, number][] = [
    ["HOUNKPE", "Akossiwa", "F", "Directrice", "director", "direction", 420000], ["AMOUZOU", "Komi Gérard", "M", "Directeur des études", "director_of_studies", "etudes", 340000],
    ["SEDDOH", "Afi Rita", "F", "Secrétaire de scolarité", "secretary", "secretariat", 160000], ["TOSSOU", "Yao Firmin", "M", "Comptable", "accountant", "comptabilite", 230000],
    ["AZIABLE", "Ama Nadège", "F", "Responsable RH et paie", "hr", "rh", 240000], ["DOGBE", "Essi", "F", "Bibliothécaire", "librarian", "bibliotheque", 140000],
    ["LARE", "Mariam", "F", "Infirmière", "nurse", "infirmerie", 170000], ["DOUTI", "Issa", "M", "Agent de sécurité", "security_officer", "securite", 95000], ["KPODO", "Anani", "M", "Intendant", "service_staff", "intendance", 150000],
    ["AGBEKO", "Selom", "M", "Professeur de mathématiques", "teacher", "enseignant", 210000], ["MENSAH", "Dzifa", "F", "Professeure de mathématiques", null, null, 200000],
    ["EKUE", "Irène", "F", "Professeure de français", null, null, 205000], ["AFANOU", "Kossi", "M", "Professeur de français", null, null, 195000], ["BAWA", "Rachid", "M", "Professeur d'anglais", null, null, 190000], ["AYITE", "Grâce", "F", "Professeure d'anglais", null, null, 185000],
    ["KOMBATE", "Moussa", "M", "Professeur de physique-chimie", null, null, 205000], ["GBEDEMA", "Enyonam", "F", "Professeure de physique-chimie", null, null, 198000], ["TCHALLA", "Ibrahim", "M", "Professeur de SVT", null, null, 196000], ["YAOVI", "Akpene", "F", "Professeure de SVT", null, null, 188000],
    ["ALASSANI", "Farida", "F", "Professeure d'histoire-géographie", null, null, 192000], ["KOUDJO", "Edem", "M", "Professeur d'histoire-géographie", null, null, 186000], ["OURO", "Samuel", "M", "Professeur d'EPS", null, null, 175000], ["NABINE", "Prosper", "M", "Professeur d'ECM", null, null, 150000], ["SAMA", "Elom", "M", "Professeur d'informatique", null, null, 180000],
  ];
  const staffPersons = await ins("persons", STAFF.map(([family_name, given_names, sex, , , login], i) => ({ ...e, family_name, given_names, sex, birth_date: `${1968 + (i * 7) % 28}-0${1 + (i % 9)}-1${i % 9}`, phone: `+228 90 10 ${String(10 + i)} 00`, email: login ? `${login}@palmiers.example` : null, city: pick(CITIES) })));
  const staff = await ins("staff_records", STAFF.map(([, , , job_title], i) => ({ ...e, person_id: staffPersons[i].id, staff_number: `P-${String(i + 1).padStart(4, "0")}`, job_title, is_teacher: i >= 9, department_id: i >= 15 && i <= 18 ? scientifique.id : general.id, hired_on: `${2012 + (i % 12)}-09-01`, weekly_hours_due: i >= 9 ? 18 : 40 })));
  await ins("contracts", staff.map((s, i) => ({ ...e, staff_id: s.id, kind: i % 6 === 5 ? "cdd" : "cdi", category: i < 9 ? "Administration" : "Enseignement", grade: i % 3 === 0 ? "A2" : "B1", echelon: String(1 + (i % 5)), starts_on: `${2012 + (i % 12)}-09-01`, base_salary: STAFF[i][6], hourly_rate: i >= 9 ? 2500 : null })));

  const accounts: DemoAccount[] = [];
  const login = async (personId: string, email: string, name: string) => {
    const r = await one<{ id: string }>(`select app_private.create_login($1, $2, $3) as id`, [email, name, options.password]);
    await q(`update public.persons set profile_id = $1 where id = $2`, [r.id, personId]);
    return r.id;
  };
  const uid: Record<string, string> = {};
  for (const [i, [family, given, , job, role, key]] of STAFF.entries()) {
    if (!role || !key) continue;
    const email = `${key}@palmiers.example`;
    uid[role] = await login(staffPersons[i].id, email, `${given} ${family}`);
    const roles = role === "hr" ? ["hr", "payroll"] : role === "director" ? ["director", "admin"] : [role];
    for (const r of roles) await q(`insert into public.memberships (profile_id, establishment_id, role) values ($1, $2, $3)`, [uid[role], est, r]);
    if (["teacher", "director_of_studies"].includes(role)) await q(`update public.profiles set role = 'teacher' where id = $1`, [uid[role]]);
    accounts.push({ role, label: job, email });
  }
  await q(`insert into public.memberships (profile_id, establishment_id, role) values ($1, $2, 'admin')`, [uid.director, ipj]);

  // ─── Classes et affectations ────────────────────────────────────────────
  const CLASSES = (options.small ? [["6e A", "6e"], ["Tle D", "Tle"]] : [["6e A", "6e"], ["6e B", "6e"], ["5e A", "5e"], ["4e A", "4e"], ["3e A", "3e"], ["2nde S", "2nde"], ["1ère D", "1ère"], ["Tle D", "Tle"]]) as [string, string][];
  const rooms = await ins("rooms", [...CLASSES.map(([name], i) => ({ ...e, campus_id: campus.id, building: i < 4 ? "Bâtiment A" : "Bâtiment B", name: `Salle ${101 + i}`, kind: "classroom", capacity: 45, _: name })).map(({ _, ...r }) => r),
    { ...e, campus_id: campus.id, building: "Bâtiment C", name: "Laboratoire de sciences", kind: "lab", capacity: 30 }, { ...e, campus_id: campus.id, building: "Bâtiment C", name: "Salle informatique", kind: "computer", capacity: 28 }, { ...e, campus_id: campus.id, building: "Extérieur", name: "Terrain de sport", kind: "gym", capacity: 80 }]);
  const classes = await ins("classes", CLASSES.map(([name, lv], i) => ({ ...e, academic_year_id: year.id, program_id: ["2nde", "1ère", "Tle"].includes(lv) ? prLyc.id : prColl.id, level_id: level[lv], campus_id: campus.id, room_id: rooms[i].id, homeroom_teacher_id: staff[i === 0 ? 9 : 11 + i].id, name, capacity: 40 })));
  const half = Math.ceil(classes.length / 2);
  const teacherOf = (code: string, c: number) => {
    const second = c >= half ? 1 : 0;
    const base: Record<string, number> = { MATH: 9, FR: 11, ANG: 13, PC: 15, SVT: 17, HG: 19 };
    return staff[code in base ? base[code] + second : code === "EPS" ? 21 : code === "ECM" ? 22 : 23].id;
  };
  const assignments = classes.flatMap((c, i) => SUBJECTS.map(([code, , , hours]) => ({ ...e, class_id: c.id, subject_id: subject[code], teacher_id: teacherOf(code, i), weekly_hours: hours })));
  await ins("teaching_assignments", assignments);
  log("Structure, personnel et comptes créés");

  // ─── Emploi du temps, par le générateur ─────────────────────────────────
  const courseSlots = slots.filter((s) => !s.is_break);
  const timetable = solveTimetable({
    needs: assignments.map((a) => ({ classId: a.class_id, subjectId: a.subject_id, teacherId: a.teacher_id, hours: a.weekly_hours, roomId: a.subject_id === subject.EPS ? rooms[rooms.length - 1].id : rooms[classes.findIndex((c) => c.id === a.class_id)].id })),
    slots: courseSlots.map((s) => ({ id: s.id, morning: s.position <= 6 })), days: [1, 2, 3, 4, 5], unavailable: [],
  });
  await actAs(uid.director_of_studies);
  await q(`select public.save_timetable($1, $2, $3)`, [year.id, classes.map((c) => c.id), JSON.stringify(timetable.placements)]);
  log(`Emploi du temps : ${timetable.placements.length} heures placées, ${timetable.unplaced.length} en attente`);

  // ─── Élèves et familles ─────────────────────────────────────────────────
  const perClass = options.small ? 8 : 26;
  const students: { id: string; classIndex: number; talent: number; family: string; person: string }[] = [];
  const pupils = classes.flatMap((_, ci) => Array.from({ length: perClass - (ci % 3) }, () => ({ ci, girl: rand() < 0.49 })));
  const pupilRows = pupils.map(({ ci, girl }) => ({ ...e, family_name: pick(FAMILY), given_names: `${pick(girl ? GIRLS : BOYS)}${rand() < 0.4 ? ` ${pick(girl ? GIRLS : BOYS)}` : ""}`, sex: girl ? "F" : "M", birth_date: `${y - 12 - Math.min(ci, 7) + (rand() < 0.2 ? -1 : 0)}-${String(1 + Math.floor(rand() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rand() * 28)).padStart(2, "0")}`, birth_place: pick(["Lomé", "Kpalimé", "Atakpamé", "Sokodé", "Tsévié", "Aného"]), city: pick(CITIES) }));
  const pupilPersons = await ins("persons", pupilRows);
  const enrolled = await q<{ person: string; id: string }>(`select x.p as person, app_private.enroll(x.p, x.c) as id from unnest($1::uuid[], $2::uuid[]) as x (p, c)`, [pupilPersons.map((p) => p.id), pupils.map((p) => classes[p.ci].id)]);
  const recordOf = new Map(enrolled.map((r) => [r.person, r.id]));
  // Les élèves sont arrivés à la rentrée, pas le jour du chargement.
  await q(`update public.enrollments set enrolled_on = $2 where establishment_id = $1`, [est, `${y}-09-14`]);
  await q(`update public.student_records set admitted_on = $2 where establishment_id = $1 and admitted_on > $2`, [est, `${y}-09-14`]);
  pupils.forEach((p, i) => students.push({ id: recordOf.get(pupilPersons[i].id)!, classIndex: p.ci, talent: 7 + rand() * 9.5, family: pupilRows[i].family_name, person: pupilPersons[i].id }));
  const guardians = await ins("persons", students.map((s, i) => ({ ...e, family_name: s.family, given_names: pick(i % 2 ? GIRLS : BOYS), sex: i % 2 ? "F" : "M", phone: `+228 9${i % 10} ${String(20 + (i % 70))} ${String(10 + (i % 89))} ${String(10 + ((i * 7) % 89))}`, email: i % 3 === 0 ? `famille${i + 1}@palmiers.example` : null, profession: pick(JOBS), city: pick(CITIES) })));
  await ins("guardian_links", students.map((s, i) => ({ ...e, guardian_person_id: guardians[i].id, student_record_id: s.id, relationship: i % 2 ? "mother" : "father", is_primary: true })));
  // Le parent de démonstration a deux enfants, dans deux classes.
  const child1 = students.find((s) => s.classIndex === 0)!;
  const child2 = students.find((s) => s.classIndex === classes.length - 1)!;
  const parentIndex = students.indexOf(child1);
  await ins("guardian_links", [{ ...e, guardian_person_id: guardians[parentIndex].id, student_record_id: child2.id, relationship: "guardian", is_primary: false }]);
  uid.parent = await login(guardians[parentIndex].id, "parent@palmiers.example", `Parent ${child1.family}`);
  uid.student = await login(child2.person, "eleve@palmiers.example", `Élève ${child2.family}`);
  accounts.push({ role: "parent", label: "Parent (deux enfants)", email: "parent@palmiers.example" }, { role: "student", label: "Élève de terminale", email: "eleve@palmiers.example" });
  log(`${students.length} élèves inscrits avec leur famille`);

  // ─── Appels ─────────────────────────────────────────────────────────────
  const lastTermDay = `${y}-12-18` < today ? `${y}-12-18` : addDays(today, -1);
  const weekdays: string[] = [];
  for (let d = addDays(lastTermDay, options.small ? -4 : -36); d <= lastTermDay; d = addDays(d, 1)) if (![0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay()) && d >= `${y}-09-14`) weekdays.push(d);
  const fragile = new Set(students.filter(() => rand() < 0.06).map((s) => s.id));
  for (const day of weekdays) {
    for (const [ci, c] of classes.entries()) {
      const marks = students.filter((s) => s.classIndex === ci).map((s) => { const r = rand(); const p = fragile.has(s.id) ? 0.22 : 0.035; return { student: s.id, mark: r < p ? "absent" : r < p + 0.035 ? "late" : "present", late: 5 + Math.floor(rand() * 25) }; });
      await q(`with s as (select public.open_attendance($1, $2, 'Matin') as id) select public.save_attendance(s.id, $3::jsonb, true) from s`, [c.id, day, JSON.stringify(marks)]);
    }
  }
  log(`${weekdays.length * classes.length} appels clôturés`);

  // ─── Notes, conseils, bulletins ─────────────────────────────────────────
  const REMARKS = [[16, "Excellent travail, continuez ainsi."], [14, "Très bon trimestre, élève sérieux et régulier."], [12, "Bon ensemble. Participez davantage à l'oral."], [10, "Résultats corrects mais irréguliers. Des efforts sont attendus."], [8, "Trimestre fragile : il faut reprendre les bases et revoir les leçons chaque soir."], [0, "Résultats insuffisants. Un accompagnement est nécessaire."]] as const;
  for (const [ci, c] of classes.entries()) {
    const group = students.filter((s) => s.classIndex === ci);
    for (const [si, [code, name]] of SUBJECTS.entries()) {
      const plan = code === "ECM" || code === "INFO" ? [["Devoir surveillé", "homework", 1, `${y}-11-10`], ["Composition", "exam", 2, `${y}-12-07`]] : [["Interrogation n°1", "quiz", 1, `${y}-10-06`], ["Devoir surveillé n°1", "homework", 1, `${y}-11-03`], ["Composition", "exam", 2, `${y}-12-07`]];
      const statements: unknown[][] = plan.map(([title, kind, weight, held]) => [c.id, subject[code], terms[0].id, `${title}`, kind, weight, held,
        JSON.stringify(group.map((s) => {
          if (rand() < 0.012) return { student: s.id, value: null, code: kind === "exam" ? "EJ" : "ABS" };
          const v = Math.max(1, Math.min(19.5, s.talent + (rand() - 0.5) * 6 + (si % 3) - 1));
          return { student: s.id, value: Math.round(v * 4) / 4, code: null };
        }))]);
      for (const p of statements) {
        await q(`with i as (select public.save_grade_item(null, $1, $2, $3, $4, $5, $6, $7) as id), g as (select i.id, public.save_grades(i.id, $8::jsonb) from i),
          k as (select g.id, public.set_grade_item_status(g.id, 'closed') from g) select public.set_grade_item_status(k.id, 'validated') from k`, p);
      }
      void name;
    }
  }
  const averages = await q<{ class_id: string; student: string; subject: string; avg: string }>(`select c.id as class_id, a.student_record_id as student, a.subject_id as subject, a.average::text as avg from unnest($1::uuid[]) as c (id) cross join lateral app_private.subject_averages(c.id, $2) a where a.average is not null`, [classes.map((c) => c.id), terms[0].id]);
  const remarkFor = (v: number) => REMARKS.find(([min]) => v >= min)![1];
  await ins("subject_remarks", averages.map((a) => ({ ...e, class_id: a.class_id, term_id: terms[0].id, subject_id: a.subject, student_record_id: a.student, remark: remarkFor(Number(a.avg)) })));
  const councils = await ins("class_councils", classes.map((c) => ({ ...e, class_id: c.id, term_id: terms[0].id, held_on: `${y}-12-12`, chair: "Komi Gérard AMOUZOU", minutes: "Ensemble sérieux. Les élèves en difficulté sont convoqués avec leurs parents à la rentrée de janvier." })));
  const publishable = options.small ? classes : classes.slice(0, -1);
  for (const [ci, c] of classes.entries()) {
    const results = await q<{ student_record_id: string; general: string | null }>(`select student_record_id, general::text from app_private.class_results($1, $2)`, [c.id, terms[0].id]);
    await ins("subject_remarks", results.filter((r) => r.general).map((r) => ({ ...e, class_id: c.id, term_id: terms[0].id, subject_id: null, student_record_id: r.student_record_id, remark: remarkFor(Number(r.general)) })));
    await ins("council_decisions", results.filter((r) => r.general).map((r) => { const g = Number(r.general); return { ...e, council_id: councils[ci].id, student_record_id: r.student_record_id, decision: "pending", distinction: g >= 15 ? "felicitations" : g >= 13 ? "tableau_honneur" : g >= 12 ? "encouragements" : g < 8 ? "avertissement" : null }; }));
  }
  let cards = 0;
  for (const c of publishable) cards += Number((await one<{ n: number }>(`select public.publish_report_cards($1, $2) as n`, [c.id, terms[0].id])).n);
  log(`${cards} bulletins publiés`);

  // ─── Finances ───────────────────────────────────────────────────────────
  await ins("cost_centers", [{ ...e, code: "ADM", name: "Administration" }, { ...e, code: "PED", name: "Pédagogie" }, { ...e, code: "SRV", name: "Services" }]);
  const fees = await ins("fee_types", [{ ...e, code: "INS", name: "Frais d'inscription", category: "registration", revenue_account: "7061" }, { ...e, code: "SCO", name: "Frais de scolarité", category: "tuition", revenue_account: "7062" }, { ...e, code: "TRA", name: "Transport scolaire", category: "transport", revenue_account: "7063" }, { ...e, code: "CAN", name: "Cantine", category: "canteen", revenue_account: "7064" }, { ...e, code: "EXA", name: "Frais d'examen", category: "exam", revenue_account: "7065" }]);
  const plans = await ins("fee_plans", [{ ...e, academic_year_id: year.id, program_id: prColl.id, level_id: null, name: "Collège — échéancier annuel" }, { ...e, academic_year_id: year.id, program_id: prLyc.id, level_id: null, name: "Lycée — échéancier annuel" }]);
  await ins("fee_plan_lines", plans.flatMap((p, i) => [
    { ...e, fee_plan_id: p.id, fee_type_id: fees[0].id, label: "Inscription", amount: i ? 30000 : 25000, due_on: `${y}-09-15` },
    { ...e, fee_plan_id: p.id, fee_type_id: fees[1].id, label: "Scolarité, 1re tranche", amount: i ? 110000 : 85000, due_on: `${y}-10-15` },
    { ...e, fee_plan_id: p.id, fee_type_id: fees[1].id, label: "Scolarité, 2e tranche", amount: i ? 80000 : 60000, due_on: `${y + 1}-01-15` },
    { ...e, fee_plan_id: p.id, fee_type_id: fees[1].id, label: "Scolarité, 3e tranche", amount: i ? 60000 : 45000, due_on: `${y + 1}-04-15` }]));
  await ins("scholarships", students.filter((_, i) => i % 23 === 4).map((s) => ({ ...e, student_record_id: s.id, kind: "scholarship", sponsor_name: "Fondation Avenir (fictive)", fee_type_id: fees[1].id, rate: 50, starts_on: `${y}-09-01`, motive: "Excellence scolaire" })));
  await actAs(uid.accountant);
  for (const p of plans) await q(`select public.generate_invoices($1, $2)`, [p.id, classes.map((c) => c.id)]);
  const [session] = await q<{ id: string }>(`select public.open_cash_session($1, 50000) as id`, [est]);
  const open = await q<{ student: string; id: string; balance: string; due: string }>(`select student_record_id as student, id, balance::text, due_on::text as due from public.invoices where establishment_id = $1 and balance > 0 order by due_on, number`, [est]);
  const payRows: { s: string; a: number; m: string; k: string; p: string | null; r: string | null; i: string; d: string }[] = [];
  for (const [i, inv] of open.entries()) {
    const past = inv.due <= today;
    const chance = past ? 0.86 : 0.14;
    if (rand() > chance) continue;
    const method = rand() < 0.42 ? "mobile_money" : rand() < 0.7 ? "cash" : "bank";
    const amount = rand() < 0.12 && past ? Math.round(Number(inv.balance) / 2 / 5000) * 5000 || Number(inv.balance) : Number(inv.balance);
    const day = addDays(past ? inv.due : `${y}-11-20`, Math.floor(rand() * 34) - 8);
    payRows.push({ s: inv.student, a: amount, m: method, k: `demo-paiement-${i}`, p: method === "mobile_money" ? pick(["yas", "moov"]) : null, r: method === "cash" ? null : `${method === "bank" ? "VIR" : "MM"}${100000 + i}`, i: inv.id, d: day > today ? today : day });
  }
  await q(`select public.record_payment(x.s, x.a, x.m, x.k, x.p, x.r, null, x.i) from jsonb_to_recordset($1::jsonb) as x (s uuid, a bigint, m text, k text, p text, r text, i uuid)`, [JSON.stringify(payRows)]);
  await q(`update public.payments p set confirmed_at = (x.d || ' 10:30+00')::timestamptz, created_at = (x.d || ' 10:29+00')::timestamptz from jsonb_to_recordset($1::jsonb) as x (k text, d text) where p.idempotency_key = x.k`, [JSON.stringify(payRows)]);
  await q(`update public.journal_entries j set entry_date = p.confirmed_at::date from public.payments p where j.source_type = 'payment' and j.source_id = p.id and p.establishment_id = $1`, [est]);
  const [{ expected }] = await q<{ expected: string }>(`select (50000 + coalesce(sum(amount), 0))::text as expected from public.cash_movements where session_id = $1`, [session.id]);
  await q(`select public.close_cash_session($1, $2)`, [session.id, Number(expected)]);
  // Deux paiements Mobile Money demandés par la famille, en attente de l'opérateur.
  await actAs(uid.parent);
  await q(`select public.request_payment($1, 20000, 'yas', '+228 90 00 00 00', 'demo-attente-1', null)`, [child2.id]);
  await actAs(uid.accountant);
  const suppliers = await ins("suppliers", [{ ...e, name: "Papeterie du Golfe (fictive)", category: "Fournitures", city: undefined, phone: "+228 22 00 00 01" }, { ...e, name: "Énergie Services (fictif)", category: "Énergie", city: undefined, phone: "+228 22 00 00 02" }, { ...e, name: "Maraîchers de Tsévié (fictifs)", category: "Alimentation", city: undefined, phone: "+228 22 00 00 03" }].map(({ city: _c, ...r }) => r));
  const spent = await ins("expenses", [["Électricité, octobre", 1, "605", 185000, `${y}-10-28`], ["Craies, marqueurs et cahiers d'appel", 0, "604", 96000, `${y}-10-09`], ["Denrées de cantine, novembre", 2, "601", 342000, `${y}-11-12`], ["Électricité, novembre", 1, "605", 198000, `${y}-11-27`], ["Réparation de la pompe à eau", 1, "624", 75000, `${y}-11-19`]].map(([label, sup, account_code, amount, spent_on]) => ({ ...e, label, supplier_id: suppliers[sup as number].id, account_code, amount, spent_on, method: "bank" })));
  await q(`update public.expenses set status = 'approved' where id = any ($1)`, [spent.map((s) => s.id)]);
  await q(`update public.expenses set status = 'paid' where id = any ($1)`, [spent.map((s) => s.id)]);
  await q(`update public.journal_entries j set entry_date = x.spent_on from public.expenses x where j.source_type = 'expense' and j.source_id = x.id and x.establishment_id = $1`, [est]);
  await ins("expenses", [{ ...e, label: "Ordinateur portable pour la bibliothèque", supplier_id: suppliers[0].id, account_code: "244", amount: 285000, spent_on: today, method: "bank" }]);
  await ins("budgets", [{ ...e, academic_year_id: year.id, label: "Scolarité attendue", kind: "income", account_code: "706", planned: options.small ? 4000000 : 42000000 }, { ...e, academic_year_id: year.id, label: "Énergie et fluides", kind: "expense", account_code: "605", planned: 2200000 }, { ...e, academic_year_id: year.id, label: "Fournitures", kind: "expense", account_code: "604", planned: 900000 }, { ...e, academic_year_id: year.id, label: "Cantine", kind: "expense", account_code: "601", planned: 3200000 }]);
  log(`${payRows.length} paiements encaissés et écritures passées`);

  // ─── Paie : taux d'exemple, à faire valider par un comptable ────────────
  await actAs(uid.hr);
  await ins("payroll_components", [{ ...e, code: "CNSS-S", name: "Cotisation retraite (part salariale)", kind: "deduction", rate: 4, amount: null, position: 1 }, { ...e, code: "AMU-S", name: "Assurance maladie (part salariale)", kind: "deduction", rate: 5, amount: null, position: 2 }, { ...e, code: "CNSS-P", name: "Cotisations sociales (part patronale)", kind: "employer", rate: 17.5, amount: null, position: 3 }]);
  await ins("staff_pay_items", staff.slice(9, 13).map((s) => ({ ...e, staff_id: s.id, label: "Prime de professeur principal", kind: "earning", amount: 15000, starts_on: `${y}-09-01` })));
  await ins("staff_attendance", staff.slice(9, 15).map((s, i) => ({ ...e, staff_id: s.id, on_date: `${y}-11-${String(4 + i).padStart(2, "0")}`, arrived_at: "06:50", left_at: "17:10", mark: i === 3 ? "late" : "present", extra_hours: 2 })));
  const [run] = await q<{ id: string }>(`select public.prepare_payroll($1, $2) as id`, [est, `${y}-11-01`]);
  await q(`select public.advance_payroll($1)`, [run.id]);
  await q(`select public.advance_payroll($1)`, [run.id]);
  await ins("leave_requests", [{ ...e, staff_id: staff[13].id, kind: "permission", starts_on: addDays(today, 3), ends_on: addDays(today, 4), reason: "Cérémonie familiale" }, { ...e, staff_id: staff[18].id, kind: "training", starts_on: addDays(today, 25), ends_on: addDays(today, 27), reason: "Formation aux outils numériques" }]);

  // ─── Admissions ─────────────────────────────────────────────────────────
  const campaigns = await ins("admission_campaigns", [{ ...e, academic_year_id: year.id, program_id: prColl.id, level_id: level["6e"], name: "Entrée en 6e — transferts en cours d'année", opens_on: `${y}-09-01`, closes_on: `${y + 1}-06-30`, seats: 12, application_fee: 5000, instructions: "Réponse sous cinq jours ouvrés après réception du dossier complet." }, { ...e, academic_year_id: year.id, program_id: prLyc.id, level_id: level.Tle, name: "Terminale D — places disponibles", opens_on: `${y}-09-01`, closes_on: `${y + 1}-03-31`, seats: 6, application_fee: 0, instructions: null }]);
  await actAs(uid.secretary);
  const states = ["submitted", "submitted", "in_review", "in_review", "incomplete", "accepted", "waitlisted", "rejected"];
  for (const [i, state] of states.entries()) {
    const girl = i % 2 === 0;
    const { r } = await one<{ r: { number: string } }>(`select public.submit_application($1, $2::jsonb) as r`, [campaigns[i % 3 === 2 ? 1 : 0].id, JSON.stringify({ family_name: pick(FAMILY), given_names: pick(girl ? GIRLS : BOYS), sex: girl ? "F" : "M", birth_date: `${y - (i % 3 === 2 ? 18 : 11)}-04-1${i}`, birth_place: "Lomé", previous_school: "EPP Tokoin (fictive)", guardian_name: `${pick(FAMILY)} ${pick(GIRLS)}`, guardian_relationship: "mother", guardian_phone: `+228 92 33 44 ${10 + i}`, guardian_email: `candidat${i + 1}@palmiers.example` })]);
    const { id } = await one(`select id from public.applications where number = $1 and establishment_id = $2`, [r.number, est]);
    if (state === "submitted") continue;
    if (state === "incomplete") { await q(`select public.set_application_status($1, 'incomplete', 'Le dernier bulletin est illisible')`, [id]); continue; }
    await q(`update public.application_documents set status = 'accepted' where application_id = $1`, [id]);
    await q(`update public.applications set fee_paid = true, entrance_score = $2 where id = $1`, [id, 9 + i]);
    await q(`select public.set_application_status($1, 'in_review')`, [id]);
    if (state !== "in_review") await q(`select public.set_application_status($1, $2, $3)`, [id, state, state === "rejected" ? "Effectif complet et dossier hors délai" : null]);
  }

  // ─── Vie de l'établissement ─────────────────────────────────────────────
  const some = (n: number, offset = 0) => students.filter((_, i) => (i + offset) % Math.max(1, Math.floor(students.length / n)) === 0).slice(0, n);
  await actAs(uid.director_of_studies);
  await ins("behavior_events", [
    ...some(4, 3).map((s, i) => ({ ...e, student_record_id: s.id, kind: "observation", title: ["Bavardages répétés", "Travail non rendu", "Oubli de matériel", "Retards fréquents"][i % 4], happened_on: addDays(today, -4 - i * 3), points: -1, visible_to_family: true, status: "closed" })),
    ...some(2, 7).map((s) => ({ ...e, student_record_id: s.id, kind: "avertissement", title: "Absence non autorisée", happened_on: addDays(today, -9), points: -4, visible_to_family: true, status: "in_progress" })),
    ...some(3, 5).map((s) => ({ ...e, student_record_id: s.id, kind: "recompense", title: "Tutorat auprès des élèves de 6e", happened_on: addDays(today, -6), points: 5, visible_to_family: true, status: "closed" }))]);
  await ins("summons", some(2, 7).map((s) => ({ ...e, student_record_id: s.id, title: "Entretien avec la famille", reason: "Absences répétées", meets_at: `${addDays(today, 5)}T15:00:00Z`, place: "Bureau du directeur des études" })));
  const SYLLABUS = [["Nombres relatifs", 8], ["Fractions et proportionnalité", 10], ["Triangles et angles", 8], ["Équations du premier degré", 10], ["Statistiques", 6], ["Solides et volumes", 8]] as const;
  const units = await ins("syllabus_units", SYLLABUS.map(([title, planned_hours], i) => ({ ...e, program_id: prColl.id, level_id: level["6e"], subject_id: subject.MATH, position: i + 1, title, planned_hours, objectives: `Maîtriser : ${title.toLowerCase()}.` })));
  await ins("lesson_logs", units.slice(0, 3).flatMap((u, i) => [0, 1].map((k) => ({ ...e, class_id: classes[0].id, subject_id: subject.MATH, syllabus_unit_id: u.id, on_date: addDays(today, -30 + i * 9 + k * 3), title: `${SYLLABUS[i][0]} : ${k ? "exercices" : "cours"}`, content: "Leçon et activités au tableau.", hours: 2, homework: k ? `Exercices ${4 + i} à ${7 + i}, page ${30 + i * 8}` : null, homework_due_on: k ? addDays(today, i * 2 + 1) : null }))));
  await actAs(uid.nurse);
  const medical = some(6, 2);
  await ins("medical_records", medical.map((s, i) => ({ ...e, student_record_id: s.id, blood_group: pick(["O+", "A+", "B+", "AB+"]), allergies: i % 2 ? "Arachide" : null, history: i % 3 ? null : "Asthme léger", emergency_consent: true, staff_alert: i < 3 })));
  await ins("infirmary_visits", medical.slice(0, 4).map((s, i) => ({ ...e, student_record_id: s.id, visited_at: `${addDays(today, -i - 1)}T09:${10 + i}:00Z`, complaint: ["Maux de tête", "Chute dans la cour", "Fièvre", "Douleur abdominale"][i], care: "Repos et surveillance", is_accident: i === 1, outcome: i === 2 ? "famille" : "retour_classe" })));
  await actAs(uid.librarian);
  const BOOKS = [["L'Enfant noir", "Camara Laye", "Roman"], ["Une si longue lettre", "Mariama Bâ", "Roman"], ["Les Bouts de bois de Dieu", "Ousmane Sembène", "Roman"], ["Le monde s'effondre", "Chinua Achebe", "Roman"], ["Sous l'orage", "Seydou Badian", "Roman"], ["Les Soleils des indépendances", "Ahmadou Kourouma", "Roman"], ["Cahier d'un retour au pays natal", "Aimé Césaire", "Poésie"], ["Le Petit Prince", "Antoine de Saint-Exupéry", "Conte"], ["L'Aventure ambiguë", "Cheikh Hamidou Kane", "Roman"], ["Les Misérables", "Victor Hugo", "Roman"]];
  const works = await ins("works", BOOKS.map(([title, authors, category], i) => ({ ...e, title, authors, category, shelf: `R${1 + (i % 4)}` })));
  const copies = await ins("copies", works.flatMap((w, i) => [1, 2, 3].map((n) => ({ ...e, work_id: w.id, barcode: `PALM-${String(i * 3 + n).padStart(4, "0")}` }))));
  for (const [i, s] of some(8, 1).entries()) await q(`select public.lend_copy($1, $2, null, $3)`, [copies[i * 3].id, s.id, addDays(today, 10)]);
  await q(`update public.loans set loaned_on = loaned_on - 24, due_on = due_on - 16 where establishment_id = $1 and id in (select id from public.loans where establishment_id = $1 order by created_at, id limit 2)`, [est]);
  await actAs(uid.service_staff);
  const vehicles = await ins("vehicles", [{ ...e, plate: "TG-1001-DEMO", model: "Minibus 30 places", seats: 30, driver_name: "Kokou DEMO", driver_phone: "+228 90 00 11 22", insurance_until: addDays(today, 40), inspection_until: addDays(today, 120) }, { ...e, plate: "TG-1002-DEMO", model: "Minibus 22 places", seats: 22, driver_name: "Folly DEMO", driver_phone: "+228 90 00 11 33", insurance_until: addDays(today, 12), inspection_until: addDays(today, 200) }]);
  const routes = await ins("transport_routes", [{ ...e, vehicle_id: vehicles[0].id, name: "Agoè — Tokoin — École", departure: "06:05", return_at: "17:05", monthly_fee: 12000 }, { ...e, vehicle_id: vehicles[1].id, name: "Baguida — Bè — École", departure: "05:55", return_at: "17:05", monthly_fee: 14000 }]);
  const stops = await ins("route_stops", routes.flatMap((r, i) => (i ? ["Baguida marché", "Kagomé", "Bè château"] : ["Agoè zongo", "Assiyéyé", "Tokoin hôpital"]).map((name, n) => ({ ...e, route_id: r.id, name, position: n + 1, pickup_at: `06:${String(5 + n * 12).padStart(2, "0")}` }))));
  const riders = students.filter((_, i) => i % 6 === 0).slice(0, 30);
  await ins("route_students", riders.map((s, i) => ({ ...e, route_id: routes[i % 2].id, stop_id: stops[(i % 2) * 3 + (i % 3)].id, student_record_id: s.id })));
  await ins("vehicle_logs", [{ ...e, vehicle_id: vehicles[0].id, kind: "carburant", on_date: addDays(today, -3), quantity: 45, amount: 31500, odometer: 84210, notes: null }, { ...e, vehicle_id: vehicles[1].id, kind: "entretien", on_date: addDays(today, -12), quantity: null, amount: 48000, odometer: 61030, notes: "Vidange et plaquettes" }]);
  const dorms = await ins("dorm_rooms", [["Internat filles", "F1", "F"], ["Internat filles", "F2", "F"], ["Internat garçons", "G1", "M"], ["Internat garçons", "G2", "M"]].map(([building, name, gender]) => ({ ...e, building, name, gender, beds: 8, floor: 1 })));
  const girlsIds = students.filter((_, i) => pupils[i].girl).slice(4, 14); const boysIds = students.filter((_, i) => !pupils[i].girl).slice(4, 15);
  await ins("bed_assignments", [...girlsIds.map((s, i) => ({ ...e, dorm_room_id: dorms[Math.floor(i / 8)].id, bed_number: (i % 8) + 1, student_record_id: s.id })), ...boysIds.map((s, i) => ({ ...e, dorm_room_id: dorms[2 + Math.floor(i / 8)].id, bed_number: (i % 8) + 1, student_record_id: s.id }))]);
  await ins("outing_requests", [{ ...e, student_record_id: child2.id, reason: "Week-end en famille", leaves_at: `${addDays(today, 3)}T16:00:00Z`, returns_at: `${addDays(today, 5)}T18:00:00Z`, escort_name: "Oncle" }]);
  const MENUS = [["Salade de tomates", "Riz sauce arachide, poulet", "Banane", "Arachide"], ["Crudités", "Pâte, sauce gombo et poisson", "Orange", "Poisson"], [null, "Haricots et gari, œuf", "Papaye", "Œuf"], ["Salade verte", "Spaghetti à la viande", "Yaourt", "Gluten, lait"], [null, "Ablo et poisson braisé", "Ananas", "Poisson"]];
  let menuDay = today;
  const menuRows = MENUS.map(([starter, main, dessert, allergens]) => { while ([0, 6].includes(new Date(`${menuDay}T12:00:00Z`).getUTCDay())) menuDay = addDays(menuDay, 1); const row = { ...e, on_date: menuDay, starter, main, dessert, allergens, cost_per_meal: 600 }; menuDay = addDays(menuDay, 1); return row; });
  await ins("menus", menuRows);
  await ins("meal_subscriptions", students.filter((_, i) => i % 4 === 1).map((s, i) => ({ ...e, student_record_id: s.id, formula: "mensuel", diet: i % 9 === 0 ? "sans_arachide" : "standard" })));
  const items = await ins("stock_items", [["CRA", "Craies blanches (boîte)", "fournitures", "boîte", 10, 1200], ["CAH", "Cahiers d'appel", "fournitures", "unité", 5, 900], ["RAM", "Papier A4 (rame)", "bureau", "rame", 20, 3500], ["RIZ", "Riz (sac 50 kg)", "alimentaire", "sac", 4, 24000], ["EPR", "Éprouvettes 20 ml", "laboratoire", "unité", 15, 450], ["BAL", "Ballons de football", "sport", "unité", 3, 8500]].map(([code, name, category, unit, alert_below, unit_cost]) => ({ ...e, code, name, category, unit, alert_below, unit_cost, storage: "Magasin central" })));
  await ins("stock_moves", items.map((it, i) => ({ ...e, stock_item_id: it.id, direction: "entree", quantity: [40, 12, 60, 9, 48, 6][i], on_date: addDays(today, -40), recipient: null, reference: "Livraison de rentrée" })));
  await ins("stock_moves", items.map((it, i) => ({ ...e, stock_item_id: it.id, direction: "sortie", quantity: [18, 9, 33, 6, 10, 2][i], on_date: addDays(today, -8), recipient: "Salles de classe", reference: null })));
  await ins("assets", [["INF-001", "Vidéoprojecteur", "informatique", 320000, 5], ["INF-002", "Ordinateur de bureau", "informatique", 280000, 4], ["MOB-001", "Tables-bancs (lot de 40)", "mobilier", 1400000, 10], ["LAB-001", "Microscope optique", "laboratoire", 210000, 8]].map(([tag, name, category, cost, lifetime_years]) => ({ ...e, tag, name, category, cost, lifetime_years, acquired_on: `${y - 1}-10-01` })));
  await actAs(uid.director);
  await ins("circulars", [{ ...e, number: "001", title: "Remise des bulletins du 1er trimestre", body: "Les bulletins sont disponibles dans votre espace. La réunion parents-professeurs aura lieu le samedi à 9 h dans la cour principale.", kind: "circulaire", audience: "familles", published_at: new Date().toISOString(), status: "published" }, { ...e, number: "002", title: "Conseils de classe : calendrier", body: "Les conseils de classe se tiennent du 10 au 12 décembre. Les notes doivent être closes la veille.", kind: "note_service", audience: "personnel", published_at: new Date().toISOString(), status: "published" }]);
  const events = await ins("events", [{ ...e, title: "Visite du port autonome de Lomé", kind: "sortie", description: "Découverte des métiers de la logistique pour les classes de lycée.", place: "Port de Lomé", starts_at: `${addDays(today, 34)}T08:00:00Z`, seats: 45, fee: 2500, needs_consent: true }, { ...e, title: "Journée culturelle", kind: "culturel", description: "Théâtre, danse et cuisine : chaque classe présente un stand.", place: "Cour principale", starts_at: `${addDays(today, 58)}T08:00:00Z`, seats: null, fee: 0, needs_consent: false }]);
  await ins("event_registrations", some(5, 9).filter((s) => s.id !== child1.id && s.id !== child2.id).map((s) => ({ ...e, event_id: events[1].id, student_record_id: s.id })));
  const clubs = await ins("clubs", [{ ...e, name: "Club de robotique", schedule: "Mercredi, 15 h", seats: 20, supervisor_id: staff[23].id }, { ...e, name: "Club de théâtre", schedule: "Vendredi, 16 h", seats: 25, supervisor_id: staff[11].id }]);
  await ins("club_members", some(8, 4).map((s, i) => ({ ...e, club_id: clubs[i % 2].id, student_record_id: s.id })));
  await ins("polls", [{ ...e, question: "Quel horaire préférez-vous pour les réunions de parents ?", options: ["Samedi matin", "Samedi après-midi", "Soir en semaine"], audience: "familles", closes_on: addDays(today, 30) }]);
  await ins("message_templates", [["absence", "Absence d'un élève", "Absence de {eleve}", "{eleve} était absent le {date}."], ["relance", "Relance de paiement", "Échéance dépassée", "Il reste {solde} F à régler pour {eleve}."], ["bulletin", "Bulletin publié", "Bulletin disponible", "Le bulletin de {eleve} est publié."]].map(([code, name, subject, body]) => ({ ...e, code, name, channel: "email", subject, body })));
  const companies = await ins("companies", [{ ...e, name: "Ateliers du Littoral (fictif)", sector: "Maintenance", city: "Lomé", partnership: "partenaire" }, { ...e, name: "Clinique Espérance (fictive)", sector: "Santé", city: "Lomé", partnership: "partenaire" }]);
  await ins("internships", [{ ...e, student_record_id: child2.id, company_id: companies[1].id, title: "Stage d'observation au laboratoire", starts_on: `${y + 1}-02-08`, ends_on: `${y + 1}-02-19`, agreement_signed: true }]);
  await ins("alumni_profiles", [["ADJOVI Mawuena", 2023, "etudes", "Faculté des sciences"], ["BAWA Issa", 2022, "emploi", "Technicien de laboratoire"], ["EKUE Divine", 2021, "entrepreneur", "Gérante d'atelier"]].map(([name, graduation_year, situation, position]) => ({ ...e, name, graduation_year, situation, position, program: "Lycée série D", city: "Lomé" })));
  await actAs(uid.security_officer);
  await ins("badges", students.slice(0, 12).map((s, i) => ({ ...e, person_id: s.person, code: `PALM-E-${String(i + 1).padStart(4, "0")}`, kind: "qr", expires_on: `${y + 1}-07-31` })));
  await q(`select public.scan_badge($1, 'PALM-E-0001', 'in', 'Entrée principale'), public.scan_badge($1, 'PALM-E-0002', 'in', 'Entrée principale'), public.scan_badge($1, 'INCONNU', 'in', 'Entrée principale')`, [est]);
  await ins("visitors", [{ ...e, name: "Livreur de manuels", kind: "livraison", purpose: "Dépôt de livres", visiting: "Bibliothèque", status: "left", arrived_at: `${today}T08:10:00Z`, left_at: `${today}T08:35:00Z` }, { ...e, name: "Parent d'élève", kind: "parent", purpose: "Rendez-vous avec la direction", visiting: "Direction", status: "inside", arrived_at: `${today}T09:05:00Z`, left_at: null }]);

  // ─── Justificatifs, documents, demandes ─────────────────────────────────
  const absences = await q<{ id: string; reason: string }>(`select a.id, 'Consultation médicale' as reason from public.attendance_entries a where a.establishment_id = $1 and a.mark = 'absent' order by a.created_at desc, a.id limit 5`, [est]);
  await actAs(uid.secretary);
  for (const a of absences) await q(`select public.submit_justification($1, $2)`, [a.id, a.reason]);
  for (const kind of ["certificat_scolarite", "carte_scolaire"]) await q(`select public.issue_document($1, $2)`, [kind, child1.id]);
  await actAs(uid.parent);
  await q(`select public.request_document($1, 'certificat_scolarite', 'Dossier de bourse')`, [child2.id]);
  await q(`select public.request_appointment($1, 'Orientation après le baccalauréat', $2, null)`, [child2.id, addDays(today, 8)]);

  // ─── Institut Polytechnique Jameson : structure seulement ───────────────
  const j = { establishment_id: ipj };
  await q(`select set_config('request.jwt.claim.sub', '', true)`);
  const [lmd] = await ins("grading_schemes", [{ ...j, code: "lmd", name: "Supérieur (LMD)", retake_policy: "best" }]);
  const [pro] = await ins("cycles", [{ ...j, name: "Formation professionnelle", kind: "vocational", position: 1 }]);
  await ins("levels", [{ ...j, cycle_id: pro.id, name: "Année 1", position: 1 }, { ...j, cycle_id: pro.id, name: "Année 2", position: 2 }]);
  await ins("programs", SCHOOL.programmes.filter((p) => ["MEI", "MELEC", "CPI", "Passerelle"].includes(p.code)).map((p) => ({ ...j, cycle_id: pro.id, grading_scheme_id: lmd.id, code: p.code.toUpperCase(), name: p.title })));
  const [jy] = await ins("academic_years", [{ ...j, label: `${y}-${y + 1}`, starts_on: `${y}-10-01`, ends_on: `${y + 1}-07-31`, status: "current" }]);
  await ins("terms", [{ ...j, academic_year_id: jy.id, name: "Semestre 1", kind: "semester", position: 1, starts_on: `${y}-10-01`, ends_on: `${y + 1}-02-15` }, { ...j, academic_year_id: jy.id, name: "Semestre 2", kind: "semester", position: 2, starts_on: `${y + 1}-02-16`, ends_on: `${y + 1}-07-31` }]);

  // Les messages de la démonstration ne doivent jamais partir vers l'extérieur.
  await q(`update public.notification_jobs set status = 'cancelled' where status = 'queued' and establishment_id = any ($1)`, [[est, ipj]]);
  await q(`select set_config('app.skip_audit', 'off', true)`);
  log("Démonstration prête");
  return { accounts, establishmentId: est, uid, children: [child1.id, child2.id], classes: classes.map((c) => c.id), terms: terms.map((t) => t.id), unplaced: timetable.unplaced.length };
}
