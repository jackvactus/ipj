import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ApplicationActions,
  EnrollStudentForm,
  GradebookEditor,
  OpenRollCallForm,
  RollCallSheet,
  TimetableGenerator,
} from "@/components/erp/academics-client";
import { ErpHeader, Panel, Status } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { requireErp } from "@/lib/erp/context";
import { day } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

const DAYS = [
  { id: 1, label: "Lundi" },
  { id: 2, label: "Mardi" },
  { id: 3, label: "Mercredi" },
  { id: 4, label: "Jeudi" },
  { id: 5, label: "Vendredi" },
];

export async function EnrollStudentScreen() {
  const { est } = await requireErp("students.manage");
  const supabase = await createClient();
  const { data: classes } = await supabase
    .from("classes")
    .select("id, name")
    .eq("establishment_id", est.id)
    .is("archived_at", null)
    .order("name");

  return (
    <div className="space-y-6">
      <ErpHeader eyebrow="Scolarité" title="Inscrire un étudiant" description="Crée la fiche personne, le dossier étudiant, le matricule automatique et l’inscription en classe." />
      <EnrollStudentForm classes={classes ?? []} />
    </div>
  );
}

export async function RollCallScreen({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { est } = await requireErp("attendance.take", "attendance.correct");
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const sheetId = typeof searchParams.sheet === "string" ? searchParams.sheet : "";
  const initialClass = typeof searchParams.classe === "string" ? searchParams.classe : "";
  const initialSubject = typeof searchParams.matiere === "string" ? searchParams.matiere : "";

  const [{ data: classes }, { data: subjects }] = await Promise.all([
    supabase.from("classes").select("id, name").eq("establishment_id", est.id).is("archived_at", null).order("name"),
    supabase.from("subjects").select("id, name").eq("establishment_id", est.id).is("archived_at", null).order("name"),
  ]);

  type SheetRow = { id: string; on_date: string; period_label: string; status: string; classes: { name: string } | null };
  let sheet: SheetRow | null = null;
  let entries: { studentId: string; name: string; matricule: string; mark: "present" | "absent" | "late"; late: number }[] = [];

  if (sheetId) {
    const { data: sh } = await supabase
      .from("attendance_sheets")
      .select("id, on_date, period_label, status, classes(name)")
      .eq("id", sheetId)
      .eq("establishment_id", est.id)
      .maybeSingle();
    if (sh) {
      sheet = sh as unknown as SheetRow;
      const { data: rows } = await supabase
        .from("attendance_entries")
        .select("student_record_id, mark, late_minutes, student_records(full_name, matricule)")
        .eq("sheet_id", sh.id);
      entries = (rows ?? [])
        .map((r) => {
          const st = r.student_records as unknown as { full_name: string; matricule: string } | null;
          return {
            studentId: r.student_record_id,
            name: st?.full_name ?? "Étudiant",
            matricule: st?.matricule ?? "",
            mark: (r.mark === "absent" || r.mark === "late" ? r.mark : "present") as "present" | "absent" | "late",
            late: r.late_minutes ?? 0,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "fr"));
    }
  }

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow="Présences"
        title="Faire l’appel"
        description="Ouvrez une feuille d’appel puis marquez les absents et retards. Les parents sont notifiés à la clôture."
        actions={<Button asChild size="sm" variant="outline"><Link href="/erp/presences">Toutes les feuilles</Link></Button>}
      />
      <OpenRollCallForm
        classes={classes ?? []}
        subjects={subjects ?? []}
        initialClass={initialClass}
        initialSubject={initialSubject}
        initialDate={today}
        initialPeriod="Matin"
      />
      {sheet && (
        <Panel title={`${sheet.classes?.name ?? "Classe"} · ${day(sheet.on_date)} · ${sheet.period_label}`} actions={<Status tone={sheet.status === "closed" ? "good" : "warn"} label={sheet.status === "closed" ? "Clôturé" : "Ouvert"} />}>
          <RollCallSheet sheetId={sheet.id} closed={sheet.status === "closed"} entries={entries} />
        </Panel>
      )}
    </div>
  );
}

export async function GradebookScreen({ id }: { id: string }) {
  const { est, can } = await requireErp("grades.enter", "grades.validate", "grades.publish");
  const supabase = await createClient();

  const { data: item } = await supabase
    .from("grade_items")
    .select("id, title, kind, weight, held_on, status, class_id, classes(name), subjects(name), terms(name)")
    .eq("id", id)
    .eq("establishment_id", est.id)
    .maybeSingle();

  if (!item) notFound();

  const [{ data: enrollments }, { data: existing }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("student_record_id, student_records(full_name, matricule)")
      .eq("class_id", item.class_id)
      .in("status", ["enrolled", "suspended"]),
    supabase.from("grade_entries").select("student_record_id, raw_value, code, comment").eq("grade_item_id", item.id),
  ]);

  const byStudent = new Map((existing ?? []).map((g) => [g.student_record_id, g]));
  const rows = (enrollments ?? [])
    .map((e) => {
      const st = e.student_records as unknown as { full_name: string; matricule: string } | null;
      const g = byStudent.get(e.student_record_id);
      return {
        studentId: e.student_record_id,
        name: st?.full_name ?? "Étudiant",
        matricule: st?.matricule ?? "",
        value: g?.raw_value != null ? String(g.raw_value) : "",
        code: g?.code ?? "",
        comment: g?.comment ?? "",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const cls = (item.classes as unknown as { name: string } | null)?.name ?? "";
  const subj = (item.subjects as unknown as { name: string } | null)?.name ?? "";
  const term = (item.terms as unknown as { name: string } | null)?.name ?? "";

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow={`Notes · ${cls} · ${subj}`}
        title={item.title}
        description={`${term} · ${day(item.held_on)} · coef. ${item.weight} · état : ${item.status}`}
        actions={<Button asChild size="sm" variant="outline"><Link href="/erp/notes">Toutes les évaluations</Link></Button>}
      />
      <GradebookEditor itemId={item.id} status={item.status} canValidate={can("grades.validate")} rows={rows} />
    </div>
  );
}

export async function TimetableScreen({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { est, can } = await requireErp("timetable.manage", "attendance.take");
  const supabase = await createClient();

  const [{ data: classes }, { data: slots }, { data: entries }, { data: assignments }, { data: unav }] = await Promise.all([
    supabase.from("classes").select("id, name, room_id").eq("establishment_id", est.id).is("archived_at", null).order("name"),
    supabase.from("bell_slots").select("id, label, starts_at, ends_at, position, is_break").eq("establishment_id", est.id).is("archived_at", null).order("position"),
    supabase
      .from("timetable_entries")
      .select("id, class_id, weekday, slot_id, subjects(name, color), staff_records(full_name), rooms(name)")
      .eq("establishment_id", est.id),
    supabase.from("teaching_assignments").select("class_id, subject_id, teacher_id, weekly_hours").eq("establishment_id", est.id).is("archived_at", null),
    supabase.from("teacher_unavailabilities").select("teacher_id, weekday, slot_id").eq("establishment_id", est.id),
  ]);

  const selectedClass = (typeof searchParams.classe === "string" && classes?.some((c) => c.id === searchParams.classe))
    ? searchParams.classe
    : classes?.[0]?.id ?? "";

  const classRoom = new Map((classes ?? []).map((c) => [c.id, c.room_id as string | null]));
  const classEntries = (entries ?? []).filter((e) => e.class_id === selectedClass);
  const byCell = new Map(classEntries.map((e) => [`${e.weekday}:${e.slot_id}`, e]));

  const teachSlots = (slots ?? []).filter((s) => !s.is_break).map((s) => ({ id: s.id, morning: String(s.starts_at) < "12:30" }));
  const needs = (assignments ?? []).map((a) => ({
    classId: a.class_id,
    subjectId: a.subject_id,
    teacherId: a.teacher_id,
    hours: Number(a.weekly_hours),
    roomId: classRoom.get(a.class_id) ?? null,
  }));

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow="Scolarité"
        title="Emplois du temps"
        description="Grille hebdomadaire par classe et génération automatique sans conflit d’enseignant ni de salle."
        actions={
          can("timetable.manage") && est.year && (
            <TimetableGenerator
              yearId={est.year.id}
              classIds={(classes ?? []).map((c) => c.id)}
              needs={needs}
              slots={teachSlots}
              unavailable={(unav ?? []).map((u) => ({ teacherId: u.teacher_id, weekday: u.weekday, slotId: u.slot_id }))}
            />
          )
        }
      >
        {(classes ?? []).length > 0 && (
          <nav aria-label="Classes" className="-mb-1 mt-4 flex gap-1.5 overflow-x-auto border-t pt-3">
            {(classes ?? []).map((c) => (
              <Link
                key={c.id}
                href={`/erp/emplois-du-temps?classe=${c.id}`}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors",
                  c.id === selectedClass ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {c.name}
              </Link>
            ))}
          </nav>
        )}
      </ErpHeader>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <th className="w-36 px-3 py-2.5">Créneau</th>
              {DAYS.map((d) => <th key={d.id} className="border-l px-3 py-2.5">{d.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y">
            {(slots ?? []).map((slot) => (
              <tr key={slot.id} className={slot.is_break ? "bg-muted/30" : undefined}>
                <td className="px-3 py-2.5">
                  <p className="font-semibold">{slot.label}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{String(slot.starts_at).slice(0, 5)}–{String(slot.ends_at).slice(0, 5)}</p>
                </td>
                {slot.is_break ? (
                  <td colSpan={DAYS.length} className="border-l px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Pause / Récréation
                  </td>
                ) : (
                  DAYS.map((d) => {
                    const entry = byCell.get(`${d.id}:${slot.id}`);
                    if (!entry) return <td key={d.id} className="border-l px-3 py-2 text-xs text-muted-foreground/40">—</td>;
                    const sub = entry.subjects as unknown as { name: string } | null;
                    const teacher = entry.staff_records as unknown as { full_name: string } | null;
                    const room = entry.rooms as unknown as { name: string } | null;
                    return (
                      <td key={d.id} className="border-l bg-accent/25 px-3 py-2 align-top">
                        <p className="font-bold text-foreground">{sub?.name ?? "Cours"}</p>
                        <p className="text-xs text-muted-foreground">{teacher?.full_name ?? ""}</p>
                        {room?.name && <p className="text-[11px] text-primary">{room.name}</p>}
                      </td>
                    );
                  })
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const STAGES = [
  { key: "submitted", label: "Soumises" },
  { key: "in_review", label: "En étude" },
  { key: "accepted", label: "Acceptées" },
  { key: "enrolled", label: "Inscrites" },
];

export async function AdmissionsPipelineScreen() {
  const { est } = await requireErp("admissions.manage");
  const supabase = await createClient();

  const [{ data: apps }, { data: classes }] = await Promise.all([
    supabase
      .from("applications")
      .select("id, number, family_name, given_names, status, guardian_phone, submitted_at")
      .eq("establishment_id", est.id)
      .is("archived_at", null)
      .order("submitted_at", { ascending: false })
      .limit(100),
    supabase.from("classes").select("id, name").eq("establishment_id", est.id).is("archived_at", null).order("name"),
  ]);

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow="Scolarité"
        title="Suivi des candidatures"
        description="Faites avancer chaque dossier jusqu’à l’inscription en classe."
        actions={
          <>
            <Button asChild size="sm" variant="outline"><Link href="/erp/admissions/candidatures">Vue tableau</Link></Button>
            <Button asChild size="sm"><Link href="/preinscription">Formulaire public</Link></Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.map((stage) => {
          const items = (apps ?? []).filter((a) => a.status === stage.key);
          return (
            <Panel key={stage.key} title={`${stage.label} (${items.length})`} flush>
              {items.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">Aucun dossier</p>
              ) : (
                <ul className="divide-y">
                  {items.map((a) => (
                    <li key={a.id} className="px-4 py-3 text-sm">
                      <Link href={`/erp/admissions/candidatures/${a.id}`} className="font-bold hover:text-primary">
                        {a.family_name} {a.given_names}
                      </Link>
                      <p className="text-xs text-muted-foreground">{a.number}{a.guardian_phone ? ` · ${a.guardian_phone}` : ""}</p>
                      <ApplicationActions appId={a.id} status={a.status} classes={classes ?? []} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
