import { type NextRequest, NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { rows, unwrap } from "@/lib/errors";
import { reportRows, type ActivityReport } from "@/lib/report";
import { queryResults } from "@/lib/results";
import { createClient } from "@/lib/supabase/server";
import type { StudentOverview } from "@/lib/types";

export const dynamic = "force-dynamic";

const download = (body: string, name: string, type: string) =>
  new NextResponse(body, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.${type.includes("json") ? "json" : "csv"}"`,
      "Cache-Control": "no-store",
    },
  });

const csv = (body: string, name: string) => download(body, name, "text/csv; charset=utf-8");

export async function GET(request: NextRequest) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin" || !profile.is_active) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const type = params.get("type");
  const supabase = await createClient();

  if (type === "etudiants") {
    const { students } = unwrap(await supabase.rpc("student_overview")) as StudentOverview;
    return csv(toCsv(
      ["Nom", "Email", "Actif", "Inscription", "Leçons terminées", "Progression (%)", "Évaluations", "Réussies", "Note moyenne", "Dernière activité", "Attestation"],
      students.map((s) => [
        s.full_name, s.email, s.is_active ? "oui" : "non", s.created_at, s.completed_lessons, s.progress,
        s.attempts, s.passed_attempts, s.average_score, s.last_activity, s.certificate_code,
      ]),
    ), type);
  }

  if (type === "resultats") {
    const { results } = await queryResults({});
    return csv(toCsv(
      ["Étudiant", "Email", "Évaluation", "Date", "Note (%)", "Réussi"],
      results.map((r) => [
        r.profiles?.full_name, r.profiles?.email, r.assessments?.title, r.submitted_at, r.score, r.passed ? "oui" : "non",
      ]),
    ), type);
  }

  if (type === "utilisateurs") {
    let query = supabase.from("profiles").select("full_name, email, role, is_active, created_at").order("created_at", { ascending: false });
    const role = params.get("role");
    const status = params.get("status");
    const q = params.get("q")?.replace(/[%,()*\\]/g, " ").trim().slice(0, 100);
    if (role === "admin" || role === "teacher" || role === "student") query = query.eq("role", role);
    if (status === "actifs" || status === "desactives") query = query.eq("is_active", status === "actifs");
    if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);
    const users = rows<{ full_name: string; email: string; role: string; is_active: boolean; created_at: string }>(await query);
    return csv(toCsv(
      ["Nom", "Email", "Rôle", "Actif", "Inscription"],
      users.map((u) => [u.full_name, u.email, u.role, u.is_active ? "oui" : "non", u.created_at]),
    ), type);
  }

  if (type === "attestations") {
    const list = unwrap(await supabase.rpc("list_certificates")) as {
      full_name: string; email: string; formation: string; code: string; score: number; issued_at: string; revoked_at: string | null; revoked_reason: string | null;
    }[];
    return csv(toCsv(
      ["Étudiant", "Email", "Formation", "Code", "Note (%)", "Délivrée le", "Révoquée le", "Motif"],
      list.map((c) => [c.full_name, c.email, c.formation, c.code, c.score, c.issued_at, c.revoked_at, c.revoked_reason]),
    ), type);
  }

  if (type === "messages") {
    const list = rows<{ name: string; email: string; subject: string; message: string; handled: boolean; note: string | null; created_at: string }>(
      await supabase.from("contact_messages").select("name, email, subject, message, handled, note, created_at").order("created_at", { ascending: false }),
    );
    return csv(toCsv(
      ["Date", "Nom", "Email", "Sujet", "Message", "Traité", "Note interne"],
      list.map((m) => [m.created_at, m.name, m.email, m.subject, m.message, m.handled ? "oui" : "non", m.note]),
    ), type);
  }

  if (type === "journal") {
    const list = rows<{ created_at: string; action: string; entity: string; details: Record<string, unknown>; profiles: { email: string } | null }>(
      await supabase.from("audit_logs").select("created_at, action, entity, details, profiles (email)").order("created_at", { ascending: false }).limit(5000),
    );
    return csv(toCsv(
      ["Date", "Auteur", "Opération", "Élément", "Détails"],
      list.map((l) => [l.created_at, l.profiles?.email ?? "Système", l.action, l.entity, JSON.stringify(l.details)]),
    ), type);
  }

  if (type === "questions") {
    const list = rows<{ prompt: string; type: string; difficulty: string; explanation: string | null; assessments: { title: string } | null; question_options: { label: string; is_correct: boolean }[] }>(
      await supabase.from("questions").select("prompt, type, difficulty, explanation, assessments (title), question_options (label, is_correct)").order("created_at"),
    );
    return csv(toCsv(
      ["Évaluation", "Énoncé", "Type", "Difficulté", "Bonnes réponses", "Autres propositions", "Explication"],
      list.map((q) => [
        q.assessments?.title, q.prompt, q.type, q.difficulty,
        q.question_options.filter((o) => o.is_correct).map((o) => o.label).join(" | "),
        q.question_options.filter((o) => !o.is_correct).map((o) => o.label).join(" | "),
        q.explanation,
      ]),
    ), type);
  }

  if (type === "emails") {
    const list = rows<{ created_at: string; kind: string; recipient: string; recipient_name: string; subject: string; status: string; error: string | null }>(
      await supabase.from("email_logs").select("created_at, kind, recipient, recipient_name, subject, status, error").order("created_at", { ascending: false }).limit(5000),
    );
    return csv(toCsv(
      ["Date", "Type", "Destinataire", "Nom", "Objet", "Statut", "Erreur"],
      list.map((l) => [l.created_at, l.kind, l.recipient, l.recipient_name, l.subject, l.status, l.error]),
    ), type);
  }

  if (type === "rapport") {
    const days = Math.min(365, Math.max(1, Number(params.get("jours")) || 30));
    const report = unwrap(await supabase.rpc("admin_activity_report", { p_days: days })) as ActivityReport;
    return csv(toCsv(
      ["Indicateur", `Sur ${report.days} jours`, "Évolution"],
      reportRows(report).map((r) => [r.label, r.value, r.delta]),
    ), type);
  }

  if (type === "contenu") {
    const [formations, modules, chapters, lessons, exercises, solutions] = await Promise.all([
      supabase.from("formations").select("*").order("position"),
      supabase.from("modules").select("*").order("position"),
      supabase.from("chapters").select("*").order("position"),
      supabase.from("lessons").select("*").order("position"),
      supabase.from("exercises").select("*").order("position"),
      supabase.from("exercise_solutions").select("*"),
    ]);
    const body = {
      exported_at: new Date().toISOString(),
      formations: rows(formations),
      modules: rows(modules),
      chapters: rows(chapters),
      lessons: rows(lessons),
      exercises: rows(exercises),
      exercise_solutions: rows(solutions),
    };
    return download(JSON.stringify(body, null, 2), "contenu", "application/json; charset=utf-8");
  }

  return NextResponse.json({ error: "Type d'export inconnu" }, { status: 400 });
}
