import { ArrowDown, ArrowUp, Download, History, Pencil, Plus, Search } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArchiveButton, RecordForm, type RefOptions } from "@/components/erp/record-form";
import { fieldClass } from "@/lib/erp/styles";
import { Empty, ErpHeader, Panel } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { Cell, recordHref, selectFor } from "@/lib/erp/cells";
import { requireErp } from "@/lib/erp/context";
import { dayTime, int } from "@/lib/erp/format";
import { columnLabel, valueLabel } from "@/lib/erp/labels";
import { MODULES, moduleVisible } from "@/lib/erp/modules";
import { childrenOf, columnOf, columnsOf, displayOf, formColumns, resourceFor, type Column, type Resource } from "@/lib/erp/resources";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = 50;
type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Écran, module et droits : la page s'arrête ici si la personne n'y a pas accès. */
export async function guard(moduleCode: string, slug: string) {
  const resource = resourceFor(moduleCode, slug);
  const mod = MODULES.find((m) => m.code === moduleCode);
  if (!resource || !mod) notFound();
  const page = mod.pages.find((p) => p.slug === slug);
  const erp = await requireErp(...(page?.caps ?? mod.caps));
  if (!moduleVisible(mod, erp.est.caps, erp.est.modules)) redirect("/erp?refus=1");
  return { ...erp, resource, mod, page };
}

const base = (r: Resource) => (r.slug ? `/erp/${r.module}/${r.slug}` : `/erp/${r.module}`);
const detail = (r: Resource, id: string) => `${base(r)}/${id}`;

/** Libellés des lignes liées, pour les listes déroulantes des formulaires et des filtres. */
async function refOptions(columns: Column[], estId: string): Promise<RefOptions> {
  const supabase = await createClient();
  const out: RefOptions = {};
  await Promise.all(columns.filter((c) => c.ref && c.ref !== "establishments").map(async (c) => {
    const table = c.ref!;
    const display = displayOf(table);
    const cols = columnsOf(table);
    let q = supabase.from(table).select(`id,${display}`).order(display, { ascending: true }).limit(600);
    if (cols.some((x) => x.name === "establishment_id")) q = q.eq("establishment_id", estId);
    if (cols.some((x) => x.name === "archived_at")) q = q.is("archived_at", null);
    if (table === "academic_years") q = q.neq("status", "archived");
    const { data } = await q;
    out[c.name] = ((data ?? []) as unknown as Record<string, unknown>[]).map((r) => ({ id: String(r.id), label: String(r[display] ?? r.id) }));
  }));
  return out;
}

/** Applique recherche, filtres et filtre permanent à une requête de liste ou d'export. */
export function applyFilters(query: any, r: Resource, params: Params) {
  const cols = columnsOf(r.table);
  let q = query;
  if (r.where) {
    for (const [k, v] of Object.entries(r.where)) {
      if (k === "overdue") q = q.lt("due_on", new Date().toISOString().slice(0, 10)).gt("balance", 0);
      else q = v === null ? q.is(k, null) : q.eq(k, v);
    }
  }
  if (cols.some((c) => c.name === "archived_at")) q = one(params.archives) === "1" ? q.not("archived_at", "is", null) : q.is("archived_at", null);
  const term = one(params.q).replace(/[,()*%\\]/g, " ").trim().slice(0, 80);
  const search = (r.search ?? []).filter((c) => cols.some((x) => x.name === c));
  if (term && search.length) q = q.or(search.map((c) => `${c}.ilike.*${term}*`).join(","));
  for (const [key, raw] of Object.entries(params)) {
    if (!key.startsWith("f_")) continue;
    const col = cols.find((c) => c.name === key.slice(2));
    const value = one(raw);
    if (!col || !value) continue;
    if (col.ref && !UUID.test(value)) continue;
    q = col.type === "boolean" ? q.eq(col.name, value === "true") : q.eq(col.name, value);
  }
  return q;
}

function hrefWith(path: string, params: Params, change: Record<string, string | null>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (one(v)) s.set(k, one(v));
  for (const [k, v] of Object.entries(change)) if (v == null || v === "") s.delete(k); else s.set(k, v);
  const str = s.toString();
  return str ? `${path}?${str}` : path;
}

export async function ResourceList({ moduleCode, slug, params }: { moduleCode: string; slug: string; params: Params }) {
  const { est, resource: r, mod, page, blocked } = await guard(moduleCode, slug);
  const cols = columnsOf(r.table);
  const list = r.list.map((n) => columnOf(r.table, n)).filter((c): c is Column => !!c);
  const supabase = await createClient();
  const pageNo = Math.max(1, Number(one(params.page)) || 1);
  const sortCol = cols.find((c) => c.name === one(params.tri))?.name ?? r.order?.[0] ?? (cols.some((c) => c.name === "created_at") ? "created_at" : "id");
  const asc = one(params.tri) ? one(params.ordre) !== "desc" : r.order ? r.order[1] : false;
  let q = supabase.from(r.table).select(selectFor(cols, r.list), { count: "exact" }).eq("establishment_id", est.id);
  q = applyFilters(q, r, params).order(sortCol, { ascending: asc, nullsFirst: false }).range((pageNo - 1) * PAGE, pageNo * PAGE - 1);
  const { data, count, error } = await q;
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  const filterCols = (r.filters ?? []).map((n) => columnOf(r.table, n)).filter((c): c is Column => !!c);
  const refs = await refOptions(filterCols.filter((c) => c.ref), est.id);
  const path = base(r);
  const creatable = r.create !== false && formColumns(r).length > 0 && !blocked(r.module, "ajouter");
  const createHref = typeof r.create === "string" ? r.create : `${path}/nouveau`;
  const archived = one(params.archives) === "1";
  const active = Object.keys(params).some((k) => k.startsWith("f_") && one(params[k])) || !!one(params.q);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const exportHref = hrefWith("/erp/export", params, { r: r.key, page: null });

  return (
    <>
      <ErpHeader
        eyebrow={`${mod.label} · ${page?.label ?? r.title}`}
        title={r.title}
        description={r.help ?? `${int(count ?? 0)} ${r.singular}${(count ?? 0) > 1 ? "s" : ""}${archived ? " archivé(e)s" : ""}${active ? " correspondant à la recherche" : ""}.`}
        actions={
          <>
            {!blocked(r.module, "exporter") && <Button asChild variant="outline" size="sm"><a href={exportHref}><Download className="h-4 w-4" /> Exporter</a></Button>}
            {creatable && <Button asChild size="sm"><Link href={createHref}><Plus className="h-4 w-4" /> Ajouter</Link></Button>}
          </>
        }
      />
      <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
        {(r.search?.length ?? 0) > 0 && (
          <div className="relative min-w-[220px] basis-full sm:basis-auto sm:flex-1">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={one(params.q)} placeholder={`Rechercher (${r.search!.map(columnLabel).join(", ").toLowerCase()})`} aria-label="Rechercher" className={cn(fieldClass, "pl-9")} />
          </div>
        )}
        {filterCols.map((c) => (
          <select key={c.name} name={`f_${c.name}`} defaultValue={one(params[`f_${c.name}`])} aria-label={columnLabel(c.name)} className={cn(fieldClass, "min-w-[140px] flex-1 sm:w-auto sm:flex-none")}>
            <option value="">{columnLabel(c.name)} : tous</option>
            {c.ref ? (refs[c.name] ?? []).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)
              : c.type === "boolean" ? [<option key="t" value="true">Oui</option>, <option key="f" value="false">Non</option>]
              : (c.options ?? []).map((o) => <option key={o} value={o}>{valueLabel(o)}</option>)}
          </select>
        ))}
        {Object.entries(params).filter(([k]) => k.startsWith("f_") && !filterCols.some((c) => `f_${c.name}` === k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={one(v)} />)}
        {archived && <input type="hidden" name="archives" value="1" />}
        <Button type="submit" variant="outline">Filtrer</Button>
        {active && <Button asChild variant="ghost"><Link href={archived ? `${path}?archives=1` : path}>Effacer</Link></Button>}
        {cols.some((c) => c.name === "archived_at") && (
          <Link href={archived ? path : `${path}?archives=1`} className="ml-auto self-center text-sm font-semibold text-muted-foreground hover:text-foreground">{archived ? "Voir les éléments actifs" : "Voir les archives"}</Link>
        )}
      </form>
      {error ? (
        <Empty title="La liste n'a pas pu être chargée.">{error.message}</Empty>
      ) : rows.length === 0 ? (
        <Empty title={active ? "Aucun résultat." : `Aucun(e) ${r.singular} pour le moment.`} action={creatable && !active ? <Button asChild size="sm"><Link href={createHref}><Plus className="h-4 w-4" /> Ajouter</Link></Button> : undefined}>
          {active ? "Modifiez la recherche ou les filtres." : undefined}
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  {list.map((c) => {
                    const sorted = sortCol === c.name;
                    return (
                      <th key={c.name} scope="col" className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                        <Link href={hrefWith(path, params, { tri: c.name, ordre: sorted && asc ? "desc" : "asc", page: null })} className="inline-flex items-center gap-1 hover:text-foreground">
                          {columnLabel(c.name)}{sorted && (asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => (
                  <tr key={String(row.id)} className="group transition-colors hover:bg-muted/40">
                    {list.map((c, i) => (
                      <td key={c.name} className="px-4 py-2.5 align-middle">
                        {i === 0 ? (
                          <Link href={r.table === "student_records" ? `/erp/eleves/${row.id}` : detail(r, String(row.id))} className="font-semibold text-foreground underline-offset-4 group-hover:underline">
                            <Cell column={c} row={row} link={false} />
                          </Link>
                        ) : <Cell column={c} row={row} />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between border-t px-4 py-2.5 text-sm">
              <span className="text-muted-foreground">Page {pageNo} sur {pages}</span>
              <span className="flex gap-2">
                {pageNo > 1 && <Button asChild variant="outline" size="sm"><Link href={hrefWith(path, params, { page: String(pageNo - 1) })}>Précédente</Link></Button>}
                {pageNo < pages && <Button asChild variant="outline" size="sm"><Link href={hrefWith(path, params, { page: String(pageNo + 1) })}>Suivante</Link></Button>}
              </span>
            </nav>
          )}
        </div>
      )}
    </>
  );
}

export async function ResourceCreate({ moduleCode, slug }: { moduleCode: string; slug: string }) {
  const { est, resource: r, mod, blocked } = await guard(moduleCode, slug);
  const columns = formColumns(r);
  if (r.create === false || columns.length === 0 || blocked(r.module, "ajouter")) redirect(base(r));
  const refs = await refOptions(columns, est.id);
  const defaults: Record<string, unknown> = {};
  for (const c of columns) {
    if (c.ref === "academic_years" && est.year) defaults[c.name] = est.year.id;
    if (c.type === "date" && /(on|date)$/.test(c.name) && c.required) defaults[c.name] = new Date().toISOString().slice(0, 10);
  }
  return (
    <>
      <ErpHeader eyebrow={`${mod.label} · ${r.title}`} title={`Nouveau : ${r.singular}`} description="Les champs suivent la structure de la base ; les règles métier sont vérifiées à l'enregistrement." />
      <Panel className="max-w-4xl"><RecordForm module={r.module} slug={r.slug} id={null} columns={columns} values={defaults} refs={refs} after={`${base(r)}/:id`} /></Panel>
    </>
  );
}

export async function ResourceDetail({ moduleCode, slug, id, edit }: { moduleCode: string; slug: string; id: string; edit: boolean }) {
  if (!UUID.test(id) && !/^\d+$/.test(id)) notFound();
  const { est, resource: r, mod, blocked, can } = await guard(moduleCode, slug);
  const cols = columnsOf(r.table);
  const supabase = await createClient();
  const { data, error } = await supabase.from(r.table).select(selectFor(cols, "*")).eq("id", id).eq("establishment_id", est.id).maybeSingle();
  if (error || !data) notFound();
  const row = data as unknown as Record<string, unknown>;
  const name = String(row[displayOf(r.table)] ?? r.singular);
  const archived = !!row.archived_at;
  const editable = r.edit !== false && formColumns(r).length > 0 && !blocked(r.module, "modifier") && !archived;
  const shown = cols.filter((c) => !["id", "establishment_id", "archived_at"].includes(c.name) && c.type !== "jsonb");
  const children = childrenOf(r.table);
  const [counts, history, refs] = await Promise.all([
    Promise.all(children.map(async (ch) => {
      let q = supabase.from(ch.resource.table).select("id", { count: "exact", head: true }).eq(ch.column, id);
      if (columnsOf(ch.resource.table).some((c) => c.name === "archived_at")) q = q.is("archived_at", null);
      const { count } = await q;
      return count ?? 0;
    })),
    can("audit.view")
      ? supabase.from("audit_logs").select("id, created_at, action, actor:actor_id(full_name)").eq("establishment_id", est.id).eq("entity", r.table).eq("entity_id", id).order("created_at", { ascending: false }).limit(12).then((x) => x.data ?? [])
      : Promise.resolve([]),
    edit && editable ? refOptions(formColumns(r), est.id) : Promise.resolve({} as RefOptions),
  ]);

  return (
    <>
      <ErpHeader
        eyebrow={`${mod.label} · ${r.title}`}
        title={r.table === "timetable_entries" ? r.singular : name}
        description={archived ? <span className="font-semibold text-warning">Archivé le {dayTime(String(row.archived_at))}</span> : row.created_at ? `Créé le ${dayTime(String(row.created_at))}` : undefined}
        actions={
          <>
            <Button asChild variant="ghost" size="sm"><Link href={base(r)}>Retour à la liste</Link></Button>
            {editable && !edit && <Button asChild size="sm"><Link href={`${detail(r, id)}?modifier=1`}><Pencil className="h-4 w-4" /> Modifier</Link></Button>}
            {cols.some((c) => c.name === "archived_at") && r.edit !== false && !blocked(r.module, "archiver") && <ArchiveButton module={r.module} slug={r.slug} id={id} archived={archived} after={base(r)} />}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {edit && editable ? (
          <Panel title="Modifier"><RecordForm module={r.module} slug={r.slug} id={id} columns={formColumns(r)} values={row} refs={refs} after={detail(r, id)} /></Panel>
        ) : (
          <Panel title="Fiche" flush>
            <dl className="grid sm:grid-cols-2">
              {shown.map((c) => (
                <div key={c.name} className="border-b px-5 py-3 sm:[&:nth-child(odd)]:border-r">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{columnLabel(c.name)}</dt>
                  <dd className="mt-0.5 text-sm"><Cell column={c} row={row} /></dd>
                </div>
              ))}
            </dl>
          </Panel>
        )}
        <div className="space-y-6">
          {children.length > 0 && (
            <Panel title="Éléments liés" flush>
              <ul className="divide-y">
                {children.map((ch, i) => (
                  <li key={`${ch.resource.key}-${ch.column}`}>
                    <Link href={`${base(ch.resource)}?f_${ch.column}=${id}`} className="flex items-center justify-between px-5 py-2.5 text-sm transition-colors hover:bg-muted/60">
                      <span>{ch.resource.title}</span><span className="font-bold tabular-nums">{counts[i]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {history.length > 0 && (
            <Panel title="Historique" flush>
              <ul className="divide-y">
                {(history as unknown as { id: string; created_at: string; action: string; actor: { full_name: string } | null }[]).map((h) => (
                  <li key={h.id} className="flex gap-3 px-5 py-2.5 text-sm">
                    <History aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span><span className="font-semibold">{valueLabel(h.action)}</span>{h.actor && <> par {h.actor.full_name}</>}<span className="block text-xs text-muted-foreground">{dayTime(h.created_at)}</span></span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

export { recordHref };
