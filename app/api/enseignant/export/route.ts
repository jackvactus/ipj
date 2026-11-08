import { type NextRequest, NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { KIND_LABELS } from "@/lib/format";
import { parseResultFilters, queryResults } from "@/lib/results";

export const dynamic = "force-dynamic";

/** Export des résultats filtrés. RLS limite l'enseignant à ses étudiants. */
export async function GET(request: NextRequest) {
  const profile = await getProfile();
  if (!profile || !profile.is_active || profile.role === "student") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { results } = await queryResults(parseResultFilters((name) => request.nextUrl.searchParams.get(name)));
  const csv = toCsv(
    ["Étudiant", "Email", "Évaluation", "Type", "Module", "Date", "Note (%)", "Réussi"],
    results.map((r) => [
      r.profiles?.full_name,
      r.profiles?.email,
      r.assessments?.title,
      r.assessments ? KIND_LABELS[r.assessments.kind] : "",
      r.assessments?.modules?.title,
      r.submitted_at,
      r.score,
      r.passed ? "oui" : "non",
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="resultats-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
