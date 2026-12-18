import { NextResponse, type NextRequest } from "next/server";
import { applyFilters } from "@/components/erp/resource-views";
import { plain, selectFor } from "@/lib/erp/cells";
import { activeEstablishment, getErpContext } from "@/lib/erp/context";
import { columnLabel } from "@/lib/erp/labels";
import { MODULES } from "@/lib/erp/modules";
import { columnOf, columnsOf, RESOURCES, type Column } from "@/lib/erp/resources";
import { createClient } from "@/lib/supabase/server";

/** Export CSV d'une liste, avec les mêmes filtres que l'écran. Lisible directement par Excel (séparateur « ; », BOM UTF-8). */
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const r = RESOURCES.find((x) => x.key === params.r);
  const mod = MODULES.find((m) => m.code === r?.module);
  if (!r || !mod) return new NextResponse("Liste inconnue.", { status: 404 });
  const ctx = await getErpContext().catch(() => null);
  const est = ctx ? await activeEstablishment(ctx) : null;
  if (!est) return new NextResponse("Connexion requise.", { status: 401 });
  const page = mod.pages.find((p) => p.slug === r.slug);
  if (!(page?.caps ?? mod.caps).some((c) => est.caps.includes(c))) return new NextResponse("Accès refusé.", { status: 403 });
  if (est.limits.includes(`${r.module}:exporter`)) return new NextResponse("Votre rôle ne permet pas l'export dans ce module.", { status: 403 });

  const all = columnsOf(r.table);
  const names = Array.from(new Set([...r.list, ...all.filter((c) => !["id", "establishment_id", "archived_at"].includes(c.name) && c.type !== "jsonb").map((c) => c.name)]));
  const columns = names.map((n) => columnOf(r.table, n)).filter((c): c is Column => !!c);
  const supabase = await createClient();
  let q = supabase.from(r.table).select(selectFor(all, names)).eq("establishment_id", est.id);
  q = applyFilters(q, r, params).order(r.order?.[0] ?? "id", { ascending: r.order?.[1] ?? true }).limit(5000);
  const { data, error } = await q;
  if (error) return new NextResponse(`Export impossible : ${error.message}`, { status: 400 });

  const esc = (v: string) => (/[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [columns.map((c) => esc(columnLabel(c.name))).join(";")];
  for (const row of (data ?? []) as unknown as Record<string, unknown>[]) lines.push(columns.map((c) => esc(plain(c, row))).join(";"));
  const name = `${est.code}-${r.module}-${r.slug || "liste"}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
