import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErpHeader, KpiBand, Panel, RowList } from "@/components/erp/ui";
import { OnlineCoursesPanel } from "@/components/online-courses";
import { requireErp } from "@/lib/erp/context";
import { longDay } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ma journée" };

const DAYS = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

type TeacherDay = {
  courses: { class_id: string; class: string; subject_id: string; subject: string; color: string | null; weekday: number; slot: string; from: string; to: string; room: string | null }[];
  classes: { id: string; name: string; subject_id: string; subject: string; count: number }[];
  open_items: { id: string; title: string; class: string; subject: string; filled: number; total: number }[];
};

export default async function TeacherDayPage() {
  const { est, profile } = await requireErp();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("teacher_day", { p_est: est.id });

  if (error || !data) {
    return (
      <>
        <ErpHeader eyebrow="Espace enseignant" title="Ma journée" />
        <Panel title="Indisponible">
          <p className="text-sm text-destructive">{error?.message ?? "Impossible de charger votre journée."}</p>
        </Panel>
      </>
    );
  }

  const d = data as TeacherDay;
  const jsDay = new Date().getDay();
  const todayIso = jsDay === 0 ? 7 : jsDay;
  const todayCourses = d.courses.filter((c) => c.weekday === todayIso);

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow={`Espace enseignant · ${est.name}`}
        title={`Ma journée, ${profile.full_name.split(" ")[0]}`}
        description={<span className="first-letter:uppercase">{longDay()}</span>}
        actions={
          <>
            <Button asChild size="sm">
              <Link href="/erp/presences/appel">Faire l’appel</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/erp/pedagogie/cahier/nouveau">Cahier de textes</Link>
            </Button>
          </>
        }
      />

      <KpiBand
        items={[
          { label: "Cours aujourd’hui", value: todayCourses.length, hint: DAYS[todayIso] },
          { label: "Heures / semaine", value: d.courses.length, hint: "sur l’année en cours" },
          { label: "Classes confiées", value: d.classes.length, hint: `${d.classes.reduce((s, c) => s + Number(c.count), 0)} étudiants au total` },
          { label: "Évaluations ouvertes", value: d.open_items.length, hint: "notes en cours de saisie", tone: d.open_items.length > 0 ? "accent" : undefined },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`Cours du jour (${DAYS[todayIso]})`} flush>
          <RowList
            empty="Aucun cours planifié aujourd’hui."
            rows={todayCourses.map((c) => ({
              title: `${c.from.slice(0, 5)}–${c.to.slice(0, 5)} · ${c.class} — ${c.subject}`,
              sub: [c.slot, c.room ? `Salle ${c.room}` : null].filter(Boolean).join(" · "),
              href: `/erp/presences/appel?classe=${c.class_id}&matiere=${c.subject_id}`,
              value: "Appel",
            }))}
          />
        </Panel>

        <Panel title="Évaluations à compléter" flush actions={<Link href="/erp/notes/nouvelle" className="text-sm font-semibold text-primary hover:underline">+ Nouvelle</Link>}>
          <RowList
            empty="Toutes vos évaluations sont clôturées."
            rows={d.open_items.map((i) => ({
              title: i.title,
              sub: `${i.class} · ${i.subject}`,
              href: `/erp/notes/${i.id}`,
              value: `${i.filled} / ${i.total}`,
              tone: i.filled < i.total ? "warn" : "ok",
            }))}
          />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Mes classes" flush>
          <RowList
            empty="Aucune affectation d’enseignement pour l’année en cours."
            rows={d.classes.map((c) => ({
              title: `${c.name} — ${c.subject}`,
              sub: `${c.count} étudiant(s) inscrits`,
              href: `/erp/presences/appel?classe=${c.id}&matiere=${c.subject_id}`,
              value: "Appel",
            }))}
          />
        </Panel>

        <Panel title="Emploi du temps de la semaine" flush>
          <RowList
            empty="Aucun créneau dans votre emploi du temps."
            rows={d.courses.map((c) => ({
              title: `${DAYS[c.weekday]} ${c.from.slice(0, 5)} · ${c.class} (${c.subject})`,
              sub: [c.slot, c.room ? `Salle ${c.room}` : null].filter(Boolean).join(" · "),
            }))}
          />
        </Panel>
      </div>

      <OnlineCoursesPanel description="Les cours en ligne du tronc commun : à recommander à vos étudiants, ou à projeter en classe. Chaque cours s'ouvre dans un nouvel onglet." />
    </div>
  );
}
