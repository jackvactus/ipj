"use client";

import {
  ArrowUpRight, Building2, CheckCircle2, Circle, Database, FileText, FileUp, Globe, HardDriveDownload, History, KeyRound, ListPlus, Palette, PlugZap, ScrollText, Search, Users, X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { normalize, relative } from "@/components/erp/navbar/model";
import { cn } from "@/lib/utils";

const ICONS = { documents: FileText, apparence: Palette, etablissement: Building2, comptes: Users, roles: KeyRound, audit: ScrollText, integrations: PlugZap, importation: FileUp, sauvegardes: HardDriveDownload, site: Globe, donnees: Database, champs: ListPlus } as const;

export type SettingsLink = { slug: keyof typeof ICONS; title: string; description: string; tone: string; group: string; keywords: string };
export type SetupStep = { label: string; done: boolean; href: string; hint: string };
export type Activity = { id: number; at: string; title: string; by: string };

/** Accueil des paramètres : recherche instantanée, réglages groupés, état de la configuration et activité récente. */
export function SettingsHome({ links, steps, activity }: { links: SettingsLink[]; steps: SetupStep[]; activity: Activity[] | null }) {
  const [query, setQuery] = useState("");
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const shown = useMemo(() => links.filter((l) => words.every((w) => normalize(`${l.title} ${l.description} ${l.keywords} ${l.group}`).includes(w))), [links, words.join(" ")]); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = Array.from(new Set(shown.map((l) => l.group)));
  const done = steps.filter((s) => s.done).length;
  const score = steps.length ? Math.round((done / steps.length) * 100) : 100;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <label className="relative mb-5 block">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un réglage : logo, mot de passe, sauvegarde, couleur…" aria-label="Rechercher un réglage"
            className="h-12 w-full rounded-2xl border bg-card pl-12 pr-11 text-[0.95rem] shadow-soft outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Effacer" className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>}
        </label>

        {groups.map((group, gi) => (
          <section key={group} className="mb-7" aria-labelledby={`grp-${gi}`}>
            <h2 id={`grp-${gi}`} className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground"><span aria-hidden className="h-px w-5 bg-gradient-to-r from-primary to-highlight" />{group}</h2>
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {shown.filter((l) => l.group === group).map(({ slug, title, description, tone }, index) => {
                const Icon = ICONS[slug];
                return (
                  <Link key={slug} href={`/erp/parametres/${slug}`} style={{ ["--i" as string]: index }}
                    className="erp-col group relative flex min-h-36 flex-col overflow-hidden rounded-2xl border bg-card p-5 shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift">
                    <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-150" />
                    <span className={cn("relative grid h-12 w-12 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3", tone)}><Icon aria-hidden className="h-5 w-5" /></span>
                    <span className="relative mt-4 flex items-center justify-between gap-2 font-bold"><span>{title}</span><ArrowUpRight aria-hidden className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" /></span>
                    <span className="relative mt-1 text-sm leading-relaxed text-muted-foreground">{description}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
        {shown.length === 0 && <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">{links.length ? `Aucun réglage ne correspond à « ${query} ».` : "Aucun réglage n’est disponible pour votre rôle."}</p>}
      </div>

      <aside className="space-y-5 xl:sticky xl:top-[calc(var(--erp-header,6.5rem)+1rem)] xl:self-start">
        {steps.length > 0 && (
          <section className="erp-col overflow-hidden rounded-2xl border bg-card shadow-soft" aria-labelledby="setup-title">
            <div className="flex items-center gap-4 border-b bg-gradient-to-r from-primary/[0.07] to-transparent p-5">
              <span className="relative grid h-16 w-16 shrink-0 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-muted" />
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" strokeLinecap="round" className={score === 100 ? "stroke-success" : "stroke-primary"}
                    strokeDasharray={`${(score / 100) * 97.4} 97.4`} style={{ transition: "stroke-dasharray .8s cubic-bezier(.22,1,.36,1)" }} />
                </svg>
                <span className="font-display text-sm font-extrabold tabular-nums">{score} %</span>
              </span>
              <div><h2 id="setup-title" className="font-bold">État de la configuration</h2><p className="text-xs text-muted-foreground">{done} sur {steps.length} étapes terminées{score === 100 ? " : tout est prêt." : "."}</p></div>
            </div>
            <ul className="divide-y">
              {steps.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="group flex items-start gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
                    {s.done ? <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <Circle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                    <span className="min-w-0 flex-1"><span className={cn("block text-sm font-semibold", s.done && "text-muted-foreground line-through decoration-muted-foreground/40")}>{s.label}</span>{!s.done && <span className="block text-xs text-muted-foreground">{s.hint}</span>}</span>
                    {!s.done && <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {activity && (
          <section className="erp-col overflow-hidden rounded-2xl border bg-card shadow-soft" style={{ ["--i" as string]: 1 }} aria-labelledby="activity-title">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <h2 id="activity-title" className="flex items-center gap-2 font-bold"><History aria-hidden className="h-4 w-4 text-primary" />Activité récente</h2>
              <Link href="/erp/parametres/audit" className="text-xs font-semibold text-primary hover:underline">Journal complet</Link>
            </div>
            {activity.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted-foreground">Aucune opération enregistrée.</p> : (
              <ol className="relative space-y-4 px-5 py-4 before:absolute before:bottom-6 before:left-[1.6rem] before:top-6 before:w-px before:bg-border">
                {activity.map((a) => (
                  <li key={a.id} className="relative flex gap-3">
                    <span aria-hidden className="relative z-[1] mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-card bg-primary ring-2 ring-primary/20" />
                    <span className="min-w-0"><span className="block truncate text-sm font-semibold">{a.title}</span><span className="block text-xs text-muted-foreground">{a.by} · {relative(new Date(a.at).getTime())}</span></span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}
