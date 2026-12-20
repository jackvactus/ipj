"use client";

import { Check, ChevronRight, Loader2, Lock, Plus, RotateCcw, Save, ShieldCheck, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/lib/erp/styles";
import { callRpc } from "@/lib/actions/erp";
import { cn } from "@/lib/utils";

export type MatrixRole = { code: string; label: string; description: string | null; system: boolean; members: number; caps: string[]; limits: string[] };
export type MatrixModule = { code: string; label: string; base: { code: string; label: string }[]; valider: { code: string; label: string }[] };

const ACTIONS = [
  { code: "voir", label: "Voir" }, { code: "ajouter", label: "Ajouter" }, { code: "modifier", label: "Modifier" },
  { code: "archiver", label: "Supprimer" }, { code: "exporter", label: "Exporter" }, { code: "valider", label: "Valider" },
] as const;
const LIMITABLE = ["ajouter", "modifier", "archiver", "exporter"];

function Box({ checked, disabled, onChange, label, partial }: { checked: boolean; disabled?: boolean; onChange?: () => void; label: string; partial?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={partial ? "mixed" : checked} aria-label={label} disabled={disabled} onClick={onChange}
      className={cn("mx-auto grid h-6 w-6 place-items-center rounded-md border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        checked ? "border-primary bg-primary text-primary-foreground" : partial ? "border-primary bg-primary/15 text-primary" : "border-input bg-background hover:border-primary/50",
        disabled && "cursor-not-allowed opacity-40 hover:border-input")}>
      {checked ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : partial ? <span className="h-0.5 w-2.5 rounded bg-current" /> : null}
    </button>
  );
}

export function RolesMatrix({ estId, roles, modules, canEdit }: { estId: string; roles: MatrixRole[]; modules: MatrixModule[]; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState(roles.find((r) => r.code !== "admin")?.code ?? roles[0]?.code ?? "");
  const [draft, setDraft] = useState<Record<string, { caps: Set<string>; limits: Set<string>; label: string; description: string }>>({});
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const role = roles.find((r) => r.code === selected);
  const isNew = creating;
  const admin = !isNew && role?.code === "admin";
  const key = isNew ? "__new" : selected;
  const state = draft[key] ?? (isNew
    ? { caps: new Set<string>(), limits: new Set<string>(), label: "", description: "" }
    : { caps: new Set(role?.caps ?? []), limits: new Set(role?.limits ?? []), label: role?.label ?? "", description: role?.description ?? "" });
  const dirty = !!draft[key];
  const editable = canEdit && !admin;

  const update = (fn: (s: typeof state) => void) => {
    const next = { caps: new Set(state.caps), limits: new Set(state.limits), label: state.label, description: state.description };
    fn(next);
    setDraft((d) => ({ ...d, [key]: next }));
  };

  const cell = (m: MatrixModule, action: string) => {
    const all = [...m.base, ...m.valider].map((c) => c.code);
    const sees = admin || m.base.some((c) => state.caps.has(c.code)) || (m.base.length === 0 && m.valider.some((c) => state.caps.has(c.code)));
    if (action === "voir") {
      const some = all.some((c) => state.caps.has(c));
      return { checked: admin || sees, partial: !sees && some, disabled: !editable, toggle: () => update((s) => {
        if (sees || some) { all.forEach((c) => s.caps.delete(c)); LIMITABLE.forEach((a) => s.limits.delete(`${m.code}:${a}`)); }
        else (m.base.length ? m.base : m.valider).forEach((c) => s.caps.add(c.code));
      }) };
    }
    if (action === "valider") {
      if (!m.valider.length) return { checked: false, partial: false, disabled: true, none: true, toggle: () => {} };
      const n = m.valider.filter((c) => state.caps.has(c.code)).length;
      return { checked: admin || n === m.valider.length, partial: n > 0 && n < m.valider.length, disabled: !editable || !sees, toggle: () => update((s) => {
        if (n > 0) m.valider.forEach((c) => s.caps.delete(c.code)); else m.valider.forEach((c) => s.caps.add(c.code));
      }) };
    }
    const limited = state.limits.has(`${m.code}:${action}`);
    return { checked: admin || (sees && !limited), partial: false, disabled: !editable || !sees, toggle: () => update((s) => {
      if (limited) s.limits.delete(`${m.code}:${action}`); else s.limits.add(`${m.code}:${action}`);
    }) };
  };

  const visible = modules.filter((m) => admin || [...m.base, ...m.valider].some((c) => state.caps.has(c.code))).length;
  const counts = { visible, caps: admin ? modules.reduce((n, m) => n + m.base.length + m.valider.length, 0) : state.caps.size };

  const save = () => start(async () => {
    const res = await callRpc("save_role", {
      p_est: estId, p_role: isNew ? null : selected, p_label: state.label, p_description: state.description,
      p_caps: Array.from(state.caps), p_limits: Array.from(state.limits),
    }, "/erp");
    if (!res.ok) { toast.error(res.message); return; }
    toast.success(isNew ? "Rôle personnalisé créé." : "Rôle enregistré.");
    setDraft((d) => { const n = { ...d }; delete n[key]; return n; });
    if (isNew) { setCreating(false); if (typeof res.data === "string") setSelected(res.data); }
    router.refresh();
  });

  const reset = () => start(async () => {
    if (!window.confirm("Rendre à ce rôle ses droits d'origine ? Les ajustements de l'établissement seront effacés.")) return;
    const res = await callRpc("reset_role", { p_est: estId, p_role: selected }, "/erp");
    if (!res.ok) { toast.error(res.message); return; }
    toast.success("Droits d'origine rétablis.");
    setDraft((d) => { const n = { ...d }; delete n[key]; return n; });
    router.refresh();
  });

  const systemRoles = roles.filter((r) => r.system);
  const customRoles = roles.filter((r) => !r.system);
  const RoleItem = ({ r }: { r: MatrixRole }) => (
    <li>
      <button type="button" onClick={() => { setCreating(false); setSelected(r.code); setOpen(null); }} aria-current={!creating && selected === r.code}
        className={cn("group flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors", !creating && selected === r.code ? "bg-ink text-ink-foreground" : "hover:bg-muted")}>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 truncate text-sm font-bold">{r.label}{draft[r.code] && <span className="h-1.5 w-1.5 rounded-full bg-highlight" aria-label="modifié" />}</span>
          <span className={cn("block truncate text-xs", !creating && selected === r.code ? "text-ink-foreground/70" : "text-muted-foreground")}>{r.members} membre{r.members > 1 ? "s" : ""}{r.code === "admin" ? " · tous les droits" : ""}</span>
        </span>
        {r.code === "admin" ? <Lock aria-hidden className="h-3.5 w-3.5 opacity-60" /> : <ChevronRight aria-hidden className="h-4 w-4 opacity-40" />}
      </button>
    </li>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[270px_minmax(0,1fr)]">
      <aside className="h-fit rounded-lg border bg-card xl:sticky xl:top-[calc(var(--erp-header,6.5rem)+1rem)]">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-bold">Rôles</p>
          {canEdit && <Button size="sm" variant="outline" onClick={() => { setCreating(true); setOpen(null); }}><Plus className="h-4 w-4" /> Rôle personnalisé</Button>}
        </div>
        <div className="p-2">
          <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Rôles système</p>
          <ul className="grid gap-0.5 sm:grid-cols-2 xl:grid-cols-1">{systemRoles.map((r) => <RoleItem key={r.code} r={r} />)}</ul>
          <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Rôles personnalisés</p>
          {customRoles.length ? <ul className="grid gap-0.5 sm:grid-cols-2 xl:grid-cols-1">{customRoles.map((r) => <RoleItem key={r.code} r={r} />)}</ul> : <p className="px-3 pb-3 text-xs text-muted-foreground">Aucun pour l’instant. Créez-en un pour un poste propre à votre école (surveillant général, économe…).</p>}
          {creating && <p className="mx-1 mt-2 rounded-md bg-highlight/15 px-3 py-2 text-sm font-bold">Nouveau rôle (brouillon)</p>}
        </div>
      </aside>

      <section className="min-w-0 rounded-lg border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-[260px] flex-1">
            {isNew || (role && !role.system && editable) ? (
              <div className="grid max-w-xl gap-2 sm:grid-cols-2">
                <input aria-label="Nom du rôle" placeholder="Nom du rôle, ex. Surveillant général" value={state.label} onChange={(e) => update((s) => { s.label = e.target.value; })} className={fieldClass} />
                <input aria-label="Description" placeholder="Description (facultatif)" value={state.description} onChange={(e) => update((s) => { s.description = e.target.value; })} className={fieldClass} />
              </div>
            ) : (
              <>
                <p className="flex items-center gap-2 text-lg font-extrabold [font-stretch:108%]"><ShieldCheck className="h-5 w-5 text-primary" /> {role?.label}</p>
                {role?.description && <p className="text-sm text-muted-foreground">{role.description}</p>}
              </>
            )}
            <p className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
              <span>{counts.visible} module{counts.visible > 1 ? "s" : ""} ouvert{counts.visible > 1 ? "s" : ""}</span><span>·</span><span>{counts.caps} droit{counts.caps > 1 ? "s" : ""}</span>
              {!isNew && role && <><span>·</span><span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {role.members}</span></>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {role?.system && !admin && !isNew && canEdit && <Button variant="ghost" size="sm" onClick={reset} disabled={pending}><RotateCcw className="h-4 w-4" /> Droits d’origine</Button>}
            {editable && <Button size="sm" onClick={save} disabled={pending || (!dirty && !isNew)}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer le rôle</Button>}
          </div>
        </div>
        {admin && <p className="border-b bg-muted/40 px-5 py-2.5 text-sm text-muted-foreground">L’administrateur garde tous les droits de l’établissement : ce rôle ne se restreint pas.</p>}
        {!canEdit && <p className="border-b bg-muted/40 px-5 py-2.5 text-sm text-muted-foreground">Lecture seule : il faut le droit « Paramètres » pour modifier les rôles.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th scope="col" className="px-5 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">Module</th>
                {ACTIONS.map((a) => <th key={a.code} scope="col" className="w-24 px-2 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">{a.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {modules.map((m) => {
                const expanded = open === m.code;
                return [
                  <tr key={m.code} className="border-b transition-colors hover:bg-muted/30">
                    <th scope="row" className="px-5 py-2 text-left font-semibold">
                      <button type="button" onClick={() => setOpen(expanded ? null : m.code)} aria-expanded={expanded} className="inline-flex items-center gap-1.5 hover:text-primary">
                        <ChevronRight aria-hidden className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", expanded && "rotate-90")} />{m.label}
                      </button>
                    </th>
                    {ACTIONS.map((a) => {
                      const c = cell(m, a.code);
                      return <td key={a.code} className="px-2 py-2 text-center">{"none" in c && c.none ? <span className="text-muted-foreground/50">—</span> : <Box checked={c.checked} partial={c.partial} disabled={c.disabled} onChange={c.toggle} label={`${a.label} : ${m.label}`} />}</td>;
                    })}
                  </tr>,
                  expanded && (
                    <tr key={`${m.code}-detail`} className="border-b bg-muted/20">
                      <td colSpan={7} className="px-5 py-3">
                        <p className="mb-2 text-xs font-semibold text-muted-foreground">Droits détaillés du module</p>
                        <div className="flex flex-wrap gap-2">
                          {[...m.base.map((c) => ({ ...c, v: false })), ...m.valider.map((c) => ({ ...c, v: true }))].map((c) => {
                            const on = admin || state.caps.has(c.code);
                            return (
                              <button key={c.code} type="button" disabled={!editable} onClick={() => update((s) => { if (s.caps.has(c.code)) s.caps.delete(c.code); else s.caps.add(c.code); })}
                                className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed",
                                  on ? "border-primary bg-primary/10 text-primary" : "bg-background text-muted-foreground hover:border-primary/40")}>
                                {on && <Check className="h-3 w-3" />}{c.label}{c.v && <span className="rounded bg-highlight/25 px-1 text-[10px] text-foreground">validation</span>}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t px-5 py-3 text-xs text-muted-foreground">
          « Voir » ouvre le module. Décocher Ajouter, Modifier, Supprimer ou Exporter retire cette action au rôle, même s’il voit le module : la base de données la refuse.
          « Valider » donne les droits de validation (notes, corrections d’appel, comptabilité…). Une personne qui cumule deux rôles garde ce que l’un des deux autorise.
        </p>
      </section>
    </div>
  );
}
