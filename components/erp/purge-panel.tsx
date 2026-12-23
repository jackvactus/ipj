"use client";

import { Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { int } from "@/lib/erp/format";
import { fieldClass } from "@/lib/erp/styles";
import { cn } from "@/lib/utils";

export function PurgePanel({ estId, code, name, admin, counts }: { estId: string; code: string; name: string; admin: boolean; counts: { label: string; n: number }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [keep, setKeep] = useState(true);
  const [audit, setAudit] = useState(false);
  const [confirm, setConfirm] = useState("");
  const ok = confirm.trim().toUpperCase() === code.toUpperCase();

  const purge = () => start(async () => {
    if (!window.confirm(`Dernière vérification : effacer définitivement les données de ${name} ? Cette action ne peut pas être annulée.`)) return;
    const res = await callRpc("purge_establishment", { p_est: estId, p_confirm: confirm, p_keep_structure: keep, p_wipe_audit: audit }, "/erp");
    if (!res.ok) { toast.error(res.message); return; }
    const d = res.data as { rows: number; left: string[] };
    if (d.left?.length) toast.warning(`${int(d.rows)} lignes effacées. Non vidé : ${d.left.join(", ")}.`);
    else toast.success(`${int(d.rows)} lignes effacées. L'établissement est prêt pour vos vraies données.`);
    setConfirm("");
    router.push("/erp");
    router.refresh();
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <section className="rounded-lg border bg-card">
        <h2 className="border-b px-5 py-3.5 text-base font-bold">Contenu actuel</h2>
        <dl className="grid grid-cols-2 sm:grid-cols-3">
          {counts.map((c) => (
            <div key={c.label} className="-ml-px -mt-px border-l border-t px-5 py-3">
              <dt className="text-xs font-semibold text-muted-foreground">{c.label}</dt>
              <dd className="font-display text-xl font-extrabold tabular-nums">{int(c.n)}</dd>
            </div>
          ))}
        </dl>
        <div className="border-t px-5 py-4 text-sm text-muted-foreground">
          <p className="font-semibold text-foreground">Toujours conservé</p>
          <p className="mt-1">L’établissement et sa fiche, les modules, les rôles et leurs permissions, votre compte administrateur et les comptes du personnel, les contenus de la plateforme d’apprentissage.</p>
        </div>
      </section>

      <section className="h-fit rounded-lg border-2 border-destructive/40 bg-card">
        <div className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/5 px-5 py-3.5">
          <ShieldAlert aria-hidden className="h-5 w-5 text-destructive" />
          <h2 className="text-base font-bold text-destructive">Supprimer toutes les données</h2>
        </div>
        <div className="space-y-4 p-5">
          <p className="text-sm">Étudiants, familles, inscriptions, notes, bulletins, présences, factures, paiements, écritures, paie, prêts, messages… tout est effacé <b>définitivement</b>. Utile pour quitter la démonstration et repartir de zéro.</p>
          {!admin ? (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">Réservé à un administrateur de l’établissement.</p>
          ) : (
            <>
              <label className="flex items-start gap-3 rounded-md border px-3 py-2.5 text-sm">
                <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
                <span><b>Garder la structure</b><span className="block text-xs text-muted-foreground">Années, trimestres, cycles, niveaux, classes, matières, salles, créneaux, frais et plan comptable.</span></span>
              </label>
              <label className="flex items-start gap-3 rounded-md border px-3 py-2.5 text-sm">
                <input type="checkbox" checked={audit} onChange={(e) => setAudit(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
                <span><b>Effacer aussi le journal d’audit</b><span className="block text-xs text-muted-foreground">L’effacement lui-même reste inscrit au journal.</span></span>
              </label>
              <label className="block text-sm font-semibold">Pour confirmer, saisissez le sigle <span className="rounded bg-muted px-1.5 font-mono">{code}</span>
                <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" aria-label="Sigle de confirmation" className={cn(fieldClass, "mt-1.5 font-mono uppercase tracking-wider")} />
              </label>
              <Button variant="destructive" className="w-full" disabled={!ok || pending} onClick={purge}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Supprimer toutes les données
              </Button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
