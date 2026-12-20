import { NextResponse, type NextRequest } from "next/server";
import { backupName, establishmentSql, fullBackupStatus, pgDumpStream } from "@/lib/backup";
import { getProfile } from "@/lib/auth";
import { activeEstablishment, getErpContext } from "@/lib/erp/context";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Téléchargement d'une sauvegarde.
 *   ?portee=etablissement&format=sql  → données de l'établissement actif (.sql)
 *   ?portee=complete&format=dump|sql  → schémas de l'application par pg_dump (.dump ou .sql), administrateur de la plateforme
 *   ?portee=comptes&format=dump|sql   → comptes de connexion (schéma auth, données seules)
 */
export async function GET(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get("portee");
  const format = request.nextUrl.searchParams.get("format");
  const profile = await getProfile();
  if (!profile) return new NextResponse("Connexion requise.", { status: 401 });
  const ctx = await getErpContext().catch(() => null);
  if (!ctx) return new NextResponse("Contexte indisponible.", { status: 503 });
  const supabase = await createClient();

  if (scope === "etablissement" && format === "sql") {
    const est = await activeEstablishment(ctx);
    if (!est || !est.caps.includes("establishment.manage")) return new NextResponse("Accès refusé : droit « établissement » requis.", { status: 403 });
    const { error: denied } = await supabase.rpc("log_backup", { p_est: est.id, p_kind: "etablissement", p_format: "sql" });
    if (denied && !/function|schema cache/i.test(denied.message)) return new NextResponse("Accès refusé.", { status: 403 });
    const { sql } = await establishmentSql(supabase, est, profile.full_name || profile.email);
    return new NextResponse(sql, {
      headers: { "Content-Type": "application/sql; charset=utf-8", "Content-Disposition": `attachment; filename="${backupName(est.code, "sql")}"`, "Cache-Control": "no-store" },
    });
  }

  if ((scope === "complete" || scope === "comptes") && (format === "dump" || format === "sql")) {
    if (!(ctx.platform_admin || profile.role === "admin")) return new NextResponse("Accès refusé : réservé à l'administrateur de la plateforme.", { status: 403 });
    const status = fullBackupStatus();
    if (!status.ok) return new NextResponse(status.reason, { status: 501 });
    const { error: denied } = await supabase.rpc("log_backup", { p_est: null, p_kind: scope, p_format: format });
    if (denied && !/function|schema cache/i.test(denied.message)) return new NextResponse("Accès refusé.", { status: 403 });
    return new NextResponse(pgDumpStream(format, scope === "comptes" ? "comptes" : "base"), {
      headers: {
        "Content-Type": format === "dump" ? "application/octet-stream" : "application/sql; charset=utf-8",
        "Content-Disposition": `attachment; filename="${backupName(scope, format)}"`, "Cache-Control": "no-store",
      },
    });
  }

  return new NextResponse("Sauvegarde inconnue.", { status: 400 });
}
