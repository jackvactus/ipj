"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { fieldClass } from "@/lib/erp/styles";
import { solveTimetable, type Need } from "@/lib/erp/timetable";
import { cn } from "@/lib/utils";

/* ─── Inscription directe (enroll_student) ──────────────────────────────── */
export function EnrollStudentForm({ classes }: { classes: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <form
      className="max-w-2xl space-y-5 rounded-lg border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const classId = String(fd.get("class_id") ?? "");
        if (!classId) { toast.error("Choisissez une classe."); return; }
        const payload = {
          family_name: String(fd.get("family_name") ?? "").trim(),
          given_names: String(fd.get("given_names") ?? "").trim(),
          sex: String(fd.get("sex") ?? ""),
          birth_date: String(fd.get("birth_date") ?? ""),
          birth_place: String(fd.get("birth_place") ?? "").trim(),
          nationality: String(fd.get("nationality") ?? "").trim(),
          previous_school: String(fd.get("previous_school") ?? "").trim(),
          address: String(fd.get("address") ?? "").trim(),
          city: String(fd.get("city") ?? "").trim(),
          guardian_name: String(fd.get("guardian_name") ?? "").trim(),
          guardian_relationship: String(fd.get("guardian_relationship") ?? "parent"),
          guardian_phone: String(fd.get("guardian_phone") ?? "").trim(),
          guardian_email: String(fd.get("guardian_email") ?? "").trim(),
        };
        start(async () => {
          const r = await callRpc("enroll_student", { p_class: classId, p: payload }, "/erp/scolarite");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Étudiant inscrit avec succès.");
          router.push(r.data ? `/erp/eleves/${r.data}` : "/erp/scolarite/eleves");
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Nom de famille *</label>
          <input name="family_name" required className={fieldClass} placeholder="Ex. MENSAH" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Prénoms *</label>
          <input name="given_names" required className={fieldClass} placeholder="Ex. Koffi Ama" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Classe *</label>
          <select name="class_id" required className={fieldClass}>
            <option value="">Choisir une classe…</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Sexe</label>
          <select name="sex" className={fieldClass}>
            <option value="">Non précisé</option>
            <option value="F">Féminin</option>
            <option value="M">Masculin</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Date de naissance</label>
          <input type="date" name="birth_date" className={fieldClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Lieu de naissance</label>
          <input name="birth_place" className={fieldClass} placeholder="Lomé" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Nationalité</label>
          <input name="nationality" defaultValue="Togolaise" className={fieldClass} />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Établissement précédent</label>
          <input name="previous_school" className={fieldClass} />
        </div>
      </div>

      <div className="border-t pt-4">
        <p className="mb-3 text-sm font-bold">Responsable légal (facultatif)</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Nom complet du responsable</label>
            <input name="guardian_name" className={fieldClass} placeholder="Ex. MENSAH Kossi" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Lien</label>
            <select name="guardian_relationship" className={fieldClass}>
              <option value="father">Père</option>
              <option value="mother">Mère</option>
              <option value="guardian">Tuteur</option>
              <option value="other">Autre</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Téléphone</label>
            <input name="guardian_phone" className={fieldClass} placeholder="+228 90 00 00 00" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Email</label>
            <input type="email" name="guardian_email" className={fieldClass} />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>Annuler</Button>
        <Button type="submit" disabled={pending}>{pending ? "Inscription…" : "Inscrire l’étudiant"}</Button>
      </div>
    </form>
  );
}

/* ─── Feuille d'appel (open_attendance + save_attendance) ───────────────── */
type RollEntry = { studentId: string; name: string; matricule: string; mark: "present" | "absent" | "late"; late: number };

export function RollCallSheet({
  sheetId,
  closed,
  entries,
}: {
  sheetId: string;
  closed: boolean;
  entries: RollEntry[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<RollEntry[]>(entries);
  const [pending, start] = useTransition();

  const setMark = (studentId: string, mark: "present" | "absent" | "late") =>
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, mark, late: mark === "late" ? r.late || 10 : 0 } : r)));

  const setLate = (studentId: string, late: number) =>
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, late } : r)));

  const save = (close: boolean) =>
    start(async () => {
      const marks = rows.map((r) => ({ student: r.studentId, mark: r.mark, late: r.mark === "late" ? r.late : null }));
      const r = await callRpc("save_attendance", { p_sheet: sheetId, p_marks: marks, p_close: close }, "/erp/presences");
      if (!r.ok) { toast.error(r.message); return; }
      toast.success(close ? "Appel clôturé et familles notifiées." : "Appel enregistré.");
      router.refresh();
    });

  const absents = rows.filter((r) => r.mark === "absent").length;
  const lates = rows.filter((r) => r.mark === "late").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
        <div className="flex flex-wrap gap-4 tabular-nums">
          <span><strong>{rows.length - absents - lates}</strong> présents</span>
          <span className="text-destructive"><strong>{absents}</strong> absents</span>
          <span className="text-warning"><strong>{lates}</strong> retards</span>
        </div>
        {!closed && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" onClick={() => setRows((p) => p.map((r) => ({ ...r, mark: "present", late: 0 })))}>
              Tous présents
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => save(false)}>
              Enregistrer
            </Button>
            <Button size="sm" disabled={pending} onClick={() => save(true)}>
              Clôturer l’appel
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.studentId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-semibold">{row.name}</p>
                <p className="text-xs text-muted-foreground">{row.matricule}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {(["present", "late", "absent"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={closed}
                    onClick={() => setMark(row.studentId, m)}
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs font-bold transition-colors",
                      row.mark === m
                        ? m === "present"
                          ? "border-success bg-success text-success-foreground"
                          : m === "late"
                            ? "border-warning bg-warning text-warning-foreground"
                            : "border-destructive bg-destructive text-destructive-foreground"
                        : "bg-background text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {m === "present" ? "Présent" : m === "late" ? "Retard" : "Absent"}
                  </button>
                ))}
                {row.mark === "late" && (
                  <input
                    type="number"
                    min={1}
                    max={120}
                    disabled={closed}
                    value={row.late}
                    onChange={(e) => setLate(row.studentId, Number(e.target.value) || 5)}
                    className="h-8 w-16 rounded-md border bg-background px-2 text-center text-xs tabular-nums"
                    aria-label="Minutes de retard"
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function OpenRollCallForm({
  classes,
  subjects,
  initialClass,
  initialSubject,
  initialDate,
  initialPeriod,
}: {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  initialClass: string;
  initialSubject: string;
  initialDate: string;
  initialPeriod: string;
}) {
  const router = useRouter();
  const [classId, setClassId] = useState(initialClass);
  const [subjectId, setSubjectId] = useState(initialSubject);
  const [date, setDate] = useState(initialDate);
  const [period, setPeriod] = useState(initialPeriod);
  const [pending, start] = useTransition();

  return (
    <form
      className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_160px_150px_auto] lg:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (!classId) { toast.error("Choisissez une classe."); return; }
        start(async () => {
          const r = await callRpc(
            "open_attendance",
            { p_class: classId, p_date: date, p_period: period, p_subject: subjectId || null },
            "/erp/presences",
          );
          if (!r.ok) { toast.error(r.message); return; }
          router.push(`/erp/presences/appel?sheet=${r.data}`);
          router.refresh();
        });
      }}
    >
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Classe</label>
        <select value={classId} onChange={(e) => setClassId(e.target.value)} className={fieldClass} required>
          <option value="">Choisir…</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Matière (facultatif)</label>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={fieldClass}>
          <option value="">Appel général</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Date</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} required />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Créneau</label>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className={fieldClass}>
          <option value="Matin">Matin</option>
          <option value="Après-midi">Après-midi</option>
          <option value="Séance">Séance</option>
        </select>
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Ouverture…" : "Ouvrir la feuille"}</Button>
    </form>
  );
}

/* ─── Grille de notes (save_grades + set_grade_item_status) ─────────────── */
type GradeRow = { studentId: string; name: string; matricule: string; value: string; code: string; comment: string };

export function GradebookEditor({
  itemId,
  status,
  canValidate,
  rows: initial,
}: {
  itemId: string;
  status: string;
  canValidate: boolean;
  rows: GradeRow[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<GradeRow[]>(initial);
  const [pending, start] = useTransition();
  const locked = status !== "open";

  const update = (studentId: string, patch: Partial<GradeRow>) =>
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, ...patch } : r)));

  const save = () =>
    start(async () => {
      const entries = rows.map((r) => ({
        student: r.studentId,
        value: r.code ? null : r.value.trim() === "" ? null : Number(r.value.replace(",", ".")),
        code: r.code || null,
        comment: r.comment.trim() || null,
      }));
      const res = await callRpc("save_grades", { p_item: itemId, p_entries: entries }, "/erp/notes");
      if (!res.ok) { toast.error(res.message); return; }
      toast.success("Notes enregistrées.");
      router.refresh();
    });

  const transition = (next: string) =>
    start(async () => {
      const res = await callRpc("set_grade_item_status", { p_item: itemId, p_status: next }, "/erp/notes");
      if (!res.ok) { toast.error(res.message); return; }
      toast.success("État de l’évaluation mis à jour.");
      router.refresh();
    });

  const nums = rows.map((r) => (r.code ? NaN : Number(r.value.replace(",", ".")))).filter((n) => !Number.isNaN(n));
  const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2).replace(".", ",") : "—";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
        <div className="flex flex-wrap gap-4 tabular-nums">
          <span><strong>{nums.length}</strong> / {rows.length} saisies</span>
          <span>Moyenne : <strong>{avg}</strong></span>
        </div>
        <div className="flex flex-wrap gap-2">
          {!locked && (
            <>
              <Button size="sm" variant="outline" disabled={pending} onClick={save}>Enregistrer les notes</Button>
              <Button size="sm" disabled={pending} onClick={() => transition("closed")}>Clôturer la saisie</Button>
            </>
          )}
          {status === "closed" && canValidate && (
            <>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => transition("open")}>Rouvrir</Button>
              <Button size="sm" disabled={pending} onClick={() => transition("validated")}>Valider les notes</Button>
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Étudiant</th>
              <th className="px-4 py-2.5 w-28">Note</th>
              <th className="px-4 py-2.5 w-28">Code</th>
              <th className="px-4 py-2.5">Appréciation</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.studentId}>
                <td className="px-4 py-2.5">
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.matricule}</p>
                </td>
                <td className="px-4 py-2.5">
                  <input
                    disabled={locked || !!r.code}
                    value={r.value}
                    onChange={(e) => update(r.studentId, { value: e.target.value })}
                    placeholder="0–20"
                    className="h-9 w-24 rounded-md border bg-background px-2.5 text-sm tabular-nums"
                  />
                </td>
                <td className="px-4 py-2.5">
                  <select
                    disabled={locked}
                    value={r.code}
                    onChange={(e) => update(r.studentId, { code: e.target.value, value: e.target.value ? "" : r.value })}
                    className="h-9 rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="">—</option>
                    <option value="ABS">ABS</option>
                    <option value="EJ">EJ</option>
                    <option value="DISP">DISP</option>
                    <option value="NR">NR</option>
                  </select>
                </td>
                <td className="px-4 py-2.5">
                  <input
                    disabled={locked}
                    value={r.comment}
                    onChange={(e) => update(r.studentId, { comment: e.target.value })}
                    placeholder="Observation facultative…"
                    className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Générateur d'emploi du temps (solveTimetable + save_timetable) ────── */
export function TimetableGenerator({
  yearId,
  classIds,
  needs,
  slots,
  unavailable,
}: {
  yearId: string;
  classIds: string[];
  needs: Need[];
  slots: { id: string; morning: boolean }[];
  unavailable: { teacherId: string; weekday: number; slotId: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <Button
      size="sm"
      disabled={pending || !needs.length || !slots.length}
      onClick={() =>
        start(async () => {
          const result = solveTimetable({ needs, slots, days: [1, 2, 3, 4, 5], unavailable, attempts: 24 });
          const res = await callRpc(
            "save_timetable",
            { p_year: yearId, p_classes: classIds, p_entries: result.placements },
            "/erp/emplois-du-temps",
          );
          if (!res.ok) { toast.error(res.message); return; }
          const unplaced = result.unplaced.reduce((s, u) => s + u.hours, 0);
          toast.success(
            unplaced
              ? `${result.placements.length} heures placées (${unplaced} h non placées faute de créneau libre).`
              : `Emploi du temps généré : ${result.placements.length} heures placées sans conflit.`,
          );
          router.refresh();
        })
      }
    >
      {pending ? "Génération…" : "Générer automatiquement"}
    </Button>
  );
}

/* ─── Actions pipeline admissions ───────────────────────────────────────── */
export function ApplicationActions({
  appId,
  status,
  classes,
}: {
  appId: string;
  status: string;
  classes: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [pending, start] = useTransition();

  const setStatus = (next: string) =>
    start(async () => {
      const r = await callRpc("set_application_status", { p_application: appId, p_status: next }, "/erp/admissions");
      if (!r.ok) { toast.error(r.message); return; }
      toast.success("Statut mis à jour.");
      router.refresh();
    });

  const enroll = () =>
    start(async () => {
      if (!classId) { toast.error("Choisissez une classe."); return; }
      const r = await callRpc("enroll_application", { p_application: appId, p_class: classId }, "/erp/admissions");
      if (!r.ok) { toast.error(r.message); return; }
      toast.success("Candidat inscrit dans la classe.");
      router.refresh();
    });

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {status === "submitted" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => setStatus("in_review")}>Étudier</Button>
      )}
      {["submitted", "in_review", "waitlisted"].includes(status) && (
        <>
          <Button size="sm" disabled={pending} onClick={() => setStatus("accepted")}>Accepter</Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => setStatus("rejected")}>Refuser</Button>
        </>
      )}
      {status === "accepted" && classes.length > 0 && (
        <>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs">
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button size="sm" disabled={pending} onClick={enroll}>Inscrire</Button>
        </>
      )}
    </div>
  );
}
