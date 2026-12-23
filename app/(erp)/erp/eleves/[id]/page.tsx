import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ErpHeader, KpiBand, Panel, Status, RowList } from "@/components/erp/ui";
import { requireErp } from "@/lib/erp/context";
import { day, xof } from "@/lib/erp/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dossier étudiant 360°" };

export default async function Student360Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { est, can } = await requireErp();
  const supabase = await createClient();

  const { data: student } = await supabase
    .from("student_records")
    .select("id, matricule, full_name, admitted_on, previous_school, status, person_id")
    .eq("id", id)
    .eq("establishment_id", est.id)
    .maybeSingle();

  if (!student) notFound();

  const [
    { data: person },
    { data: enrollments },
    { data: guardians },
    { data: cards },
    { data: absences },
    { data: invoices },
    { data: behavior },
  ] = await Promise.all([
    supabase.from("persons").select("sex, birth_date, birth_place, nationality, phone, email, address, city").eq("id", student.person_id).maybeSingle(),
    supabase
      .from("enrollments")
      .select("id, status, enrolled_on, classes(name), academic_years(label)")
      .eq("student_record_id", id)
      .order("enrolled_on", { ascending: false }),
    supabase
      .from("guardian_links")
      .select("id, relationship, is_primary, is_payer, persons!guardian_links_guardian_person_id_fkey(full_name, phone, email)")
      .eq("student_record_id", id),
    supabase
      .from("report_cards")
      .select("id, number, general_average, rank, class_size, mention, status, terms(name)")
      .eq("student_record_id", id)
      .order("published_at", { ascending: false })
      .limit(8),
    supabase
      .from("attendance_entries")
      .select("id, mark, late_minutes, excused, attendance_sheets(on_date, period_label)")
      .eq("student_record_id", id)
      .in("mark", ["absent", "late"])
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("invoices")
      .select("id, number, label, due_on, total, paid, balance, status")
      .eq("student_record_id", id)
      .order("due_on", { ascending: false })
      .limit(12),
    supabase
      .from("behavior_events")
      .select("id, happened_on, kind, title, points, status")
      .eq("student_record_id", id)
      .order("happened_on", { ascending: false })
      .limit(8),
  ]);

  const activeEnrollment = enrollments?.[0];
  const className = (activeEnrollment?.classes as unknown as { name: string } | null)?.name ?? "Non affecté";
  const balance = (invoices ?? []).reduce((s, i) => s + Number(i.balance ?? 0), 0);
  const latestAvg = cards?.[0]?.general_average;

  return (
    <div className="space-y-6">
      <ErpHeader
        eyebrow={`Dossier étudiant · ${student.matricule}`}
        title={student.full_name}
        description={[className, person?.birth_date ? `Né(e) le ${day(person.birth_date)}` : null, student.previous_school ? `Provenance : ${student.previous_school}` : null].filter(Boolean).join(" · ")}
        actions={
          <>
            {can("finance.collect") && (
              <Button asChild size="sm">
                <Link href={`/erp/finances/encaisser?eleve=${student.id}`}>Encaisser un paiement</Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={`/erp/scolarite/eleves/${student.id}`}>Modifier la fiche</Link>
            </Button>
          </>
        }
      />

      <KpiBand
        items={[
          { label: "Classe actuelle", value: className, hint: (activeEnrollment?.academic_years as unknown as { label: string } | null)?.label ?? "" },
          { label: "Dernière moyenne", value: latestAvg != null ? `${String(latestAvg).replace(".", ",")} / 20` : "—", hint: cards?.[0]?.mention ?? "Aucun bulletin" },
          { label: "Absences & retards", value: absences?.length ?? 0, hint: "sur les 12 derniers événements", tone: (absences?.length ?? 0) >= 4 ? "warn" : undefined },
          { label: "Solde financier", value: balance, format: "xof", hint: balance > 0 ? "impayé" : "à jour", tone: balance > 0 ? "bad" : "accent" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Identité et responsables">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Sexe</dt><dd className="font-semibold">{person?.sex ?? "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Nationalité</dt><dd className="font-semibold">{person?.nationality ?? "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Téléphone</dt><dd className="font-semibold">{person?.phone ?? "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Ville / Adresse</dt><dd className="font-semibold">{[person?.address, person?.city].filter(Boolean).join(", ") || "—"}</dd></div>
          </dl>
          <div className="mt-4 border-t pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Responsables légaux</p>
            {(guardians ?? []).length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Aucun responsable enregistré.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {(guardians ?? []).map((g) => {
                  const p = g.persons as unknown as { full_name: string; phone: string | null; email: string | null } | null;
                  return (
                    <li key={g.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                      <div>
                        <p className="font-semibold">{p?.full_name ?? "Responsable"}</p>
                        <p className="text-xs text-muted-foreground">{[g.relationship, p?.phone, p?.email].filter(Boolean).join(" · ")}</p>
                      </div>
                      {g.is_payer && <Status label="Payeur" />}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Panel>

        <Panel title="Bulletins scolaires" flush>
          <RowList
            empty="Aucun bulletin publié."
            rows={(cards ?? []).map((c) => ({
              title: `${(c.terms as unknown as { name: string } | null)?.name ?? "Période"} · ${c.number}`,
              sub: [c.rank && c.class_size ? `Rang ${c.rank}/${c.class_size}` : null, c.mention, c.status].filter(Boolean).join(" · "),
              value: c.general_average != null ? `${String(c.general_average).replace(".", ",")} / 20` : "—",
              tone: c.general_average != null && c.general_average < 10 ? "bad" : "ok",
            }))}
          />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Absences et retards" flush>
          <RowList
            empty="Aucune absence ni retard."
            rows={(absences ?? []).map((a) => {
              const sh = a.attendance_sheets as unknown as { on_date: string; period_label: string } | null;
              return {
                title: `${sh ? day(sh.on_date) : ""} · ${sh?.period_label ?? ""}`,
                sub: a.mark === "absent" ? "Absence" : `Retard (${a.late_minutes ?? 0} min)`,
                value: a.excused ? "Justifiée" : "Non just.",
                tone: a.excused ? "ok" : "warn",
              };
            })}
          />
        </Panel>

        <Panel title="Factures" flush>
          <RowList
            empty="Aucune facture."
            rows={(invoices ?? []).map((i) => ({
              title: `${i.label}`,
              sub: `${i.number} · éch. ${day(i.due_on)}`,
              value: i.balance > 0 ? xof(i.balance) : "Payée",
              tone: i.balance > 0 ? "warn" : "ok",
            }))}
          />
        </Panel>

        <Panel title="Vie scolaire" flush>
          <RowList
            empty="Aucun événement disciplinaire."
            rows={(behavior ?? []).map((b) => ({
              title: b.title,
              sub: `${day(b.happened_on)} · ${b.kind}`,
              value: b.points ?? b.status,
              tone: b.kind === "felicitations" ? "ok" : "warn",
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
