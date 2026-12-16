/**
 * Génération d'emplois du temps. Fonction pure : aucune lecture de base.
 *
 * Méthode : on place d'abord les heures les plus contraintes (enseignant
 * chargé, classe pleine), sur le créneau le moins coûteux. Si aucun créneau
 * n'est libre, on déplace un cours gênant (chaîne d'éjection, profondeur 2).
 * Plusieurs essais sont faits, et le meilleur est gardé. Les heures
 * impossibles à placer sont rendues à l'utilisateur, jamais cachées.
 */
export type Need = { classId: string; subjectId: string; teacherId: string; hours: number; roomId: string | null };
export type Placement = { class_id: string; subject_id: string; teacher_id: string; room_id: string | null; weekday: number; slot_id: string };
export type TimetableInput = {
  needs: Need[];
  /** Créneaux de cours, dans l'ordre de la journée (sans les récréations). */
  slots: { id: string; morning: boolean }[];
  days: number[];
  unavailable: { teacherId: string; weekday: number; slotId: string }[];
  /** Cours déjà placés dans d'autres classes : ils occupent enseignants et salles. */
  busy?: { teacherId: string; roomId: string | null; weekday: number; slotId: string }[];
  attempts?: number;
};
export type TimetableResult = { placements: Placement[]; unplaced: { need: Need; hours: number }[] };

type Unit = { need: Need; at: number };

function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function solveTimetable(input: TimetableInput): TimetableResult {
  const { slots, days, needs } = input;
  const width = slots.length;
  const size = days.length * width;
  const slotIndex = new Map(slots.map((s, i) => [s.id, i]));
  const at = (weekday: number, slotId: string) => {
    const d = days.indexOf(weekday);
    const s = slotIndex.get(slotId);
    return d < 0 || s === undefined ? -1 : d * width + s;
  };
  const blocked = new Set<string>();
  for (const u of input.unavailable) blocked.add(`t${u.teacherId}:${at(u.weekday, u.slotId)}`);
  for (const b of input.busy ?? []) {
    const cell = at(b.weekday, b.slotId);
    blocked.add(`t${b.teacherId}:${cell}`);
    if (b.roomId) blocked.add(`r${b.roomId}:${cell}`);
  }
  const teacherLoad = new Map<string, number>();
  for (const n of needs) teacherLoad.set(n.teacherId, (teacherLoad.get(n.teacherId) ?? 0) + n.hours);

  let best: Unit[] | null = null;
  let bestMissing = Infinity;

  for (let attempt = 0; attempt < (input.attempts ?? 24) && bestMissing > 0; attempt++) {
    const rand = random(attempt * 7919 + 17);
    const units: Unit[] = needs.flatMap((need) => Array.from({ length: Math.round(need.hours) }, () => ({ need, at: -1 })));
    const weight = new Map(units.map((u) => [u, (teacherLoad.get(u.need.teacherId) ?? 0) * 2 + u.need.hours * 3 + rand() * (4 + attempt * 2)]));
    units.sort((a, b) => weight.get(b)! - weight.get(a)!);

    const used = new Map<string, Unit>();
    const keys = (need: Need, cell: number) => [`c${need.classId}:${cell}`, `t${need.teacherId}:${cell}`, ...(need.roomId ? [`r${need.roomId}:${cell}`] : [])];
    const sameDay = (need: Need, cell: number) => {
      const day = Math.floor(cell / width);
      let count = 0;
      let touching = false;
      for (let s = 0; s < width; s++) {
        const other = used.get(`c${need.classId}:${day * width + s}`);
        if (other?.need.subjectId === need.subjectId) {
          count++;
          if (Math.abs(day * width + s - cell) === 1) touching = true;
        }
      }
      return { count, touching };
    };
    const cost = (need: Need, cell: number) => {
      const slot = cell % width;
      const { count, touching } = sameDay(need, cell);
      const repeat = count === 0 ? 0 : count === 1 && touching && need.hours >= 4 ? 1 : 12 + count * 30;
      return repeat + slot * 1.2 + (slots[slot].morning ? 0 : 5) + rand() * 1.5;
    };
    const put = (u: Unit, cell: number) => { u.at = cell; for (const k of keys(u.need, cell)) used.set(k, u); };
    const lift = (u: Unit) => { for (const k of keys(u.need, u.at)) used.delete(k); u.at = -1; };
    const conflicts = (need: Need, cell: number): Unit[] | null => {
      const out = new Set<Unit>();
      for (const k of keys(need, cell)) {
        if (blocked.has(k)) return null;
        const other = used.get(k);
        if (other) out.add(other);
      }
      return [...out];
    };
    const free = (need: Need) => {
      let choice = -1;
      let low = Infinity;
      for (let cell = 0; cell < size; cell++) {
        const c = conflicts(need, cell);
        if (!c || c.length) continue;
        const value = cost(need, cell);
        if (value < low) { low = value; choice = cell; }
      }
      return choice;
    };
    const place = (u: Unit, depth: number, frozen: Set<Unit>): boolean => {
      const cell = free(u.need);
      if (cell >= 0) { put(u, cell); return true; }
      if (depth === 0) return false;
      const order = Array.from({ length: size }, (_, i) => i).sort(() => rand() - 0.5);
      for (const target of order) {
        const others = conflicts(u.need, target);
        if (!others || others.length !== 1 || frozen.has(others[0])) continue;
        const other = others[0];
        const previous = other.at;
        lift(other);
        put(u, target);
        if (place(other, depth - 1, new Set([...frozen, u, other]))) return true;
        lift(u);
        put(other, previous);
      }
      return false;
    };
    let missing = 0;
    for (const u of units) if (!place(u, 2, new Set([u]))) missing++;
    if (missing < bestMissing) { bestMissing = missing; best = units; }
  }

  const placements: Placement[] = [];
  const left = new Map<Need, number>();
  for (const u of best ?? []) {
    if (u.at < 0) { left.set(u.need, (left.get(u.need) ?? 0) + 1); continue; }
    placements.push({
      class_id: u.need.classId, subject_id: u.need.subjectId, teacher_id: u.need.teacherId, room_id: u.need.roomId,
      weekday: days[Math.floor(u.at / width)], slot_id: slots[u.at % width].id,
    });
  }
  return { placements, unplaced: [...left].map(([need, hours]) => ({ need, hours })) };
}
