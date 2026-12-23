"use client";

import { Check, Copy, Database, Download, FileCode2, HardDriveDownload, Loader2, ShieldCheck, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { dayTime } from "@/lib/erp/format";
import { cn } from "@/lib/utils";

type Scope = "etablissement" | "complete" | "comptes";

export type BackupEntry = { id: number; at: string; by: string; title: string };

function Command({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="group relative mt-2 rounded-md bg-ink px-3 py-2.5 pr-11 font-mono text-xs text-ink-foreground">
      <code className="block overflow-x-auto whitespace-pre">{text}</code>
      <button type="button" aria-label="Copier la commande" onClick={() => { navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
        className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded text-ink-foreground/70 transition-colors hover:bg-white/10 hover:text-ink-foreground">
        {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

export function BackupPanel({ estCode, canEstablishment, canFull, full, history }: {
  estCode: string; canEstablishment: boolean; canFull: boolean; full: { ok: boolean; version?: string; reason?: string }; history: BackupEntry[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  /** Téléchargement suivi : l'erreur du serveur s'affiche au lieu d'un fichier vide. */
  const download = async (scope: Scope, format: "sql" | "dump") => {
    const key = `${scope}-${format}`;
    setBusy(key);
    const started = Date.now();
    try {
      const res = await fetch(`/erp/sauvegarde?portee=${scope}&format=${format}`, { cache: "no-store" });
      if (!res.ok) { toast.error(await res.text() || "Sauvegarde impossible."); return; }
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? `gnosis.${format}`;
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success(`${name} · ${(blob.size / 1024 / 1024).toFixed(2)} Mo en ${Math.max(1, Math.round((Date.now() - started) / 1000))} s`);
      router.refresh();
    } catch {
      toast.error("La connexion a été interrompue pendant la sauvegarde.");
    } finally {
      setBusy(null);
    }
  };

  const button = (scope: Scope, format: "sql" | "dump", label: string, disabled = false) => (
    <Button variant={format === "dump" ? "default" : "outline"} disabled={disabled || busy !== null} onClick={() => download(scope, format)}>
      {busy === `${scope}-${format}` ? <Loader2 className="h-4 w-4 animate-spin" /> : format === "dump" ? <HardDriveDownload className="h-4 w-4" /> : <FileCode2 className="h-4 w-4" />} {label}
    </Button>
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-soft">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Download className="h-5 w-5" /></span>
          <h2 className="mt-4 text-lg font-bold">Données de l’établissement</h2>
          <p className="mt-1 text-sm text-muted-foreground">Étudiants, classes, notes, présences, finances, personnel… de <strong>{estCode}</strong>, en instructions SQL rejouables. Les secrets (clés d’API, passerelles de paiement, webhooks) sont exclus.</p>
          <div className="mt-4 flex flex-wrap gap-2">{button("etablissement", "sql", "Télécharger le .sql", !canEstablishment)}</div>
          {!canEstablishment && <p className="mt-2 text-xs text-warning">Droit « Établissement et modules » requis.</p>}
        </section>

        <section className={cn("rounded-xl border bg-card p-5 shadow-soft", !canFull && "opacity-70")}>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-highlight/20 text-foreground"><Database className="h-5 w-5" /></span>
          <h2 className="mt-4 text-lg font-bold">Base complète (pg_dump)</h2>
          <p className="mt-1 text-sm text-muted-foreground">Tous les établissements, structure et données (schémas <code>public</code> et <code>app_private</code>). <strong>.dump</strong> : format compressé pour <code>pg_restore</code>. <strong>.sql</strong> : script lisible pour <code>psql</code>. Les comptes de connexion se sauvegardent à part.</p>
          {canFull ? (
            <>
              <p className={cn("mt-3 flex items-start gap-2 rounded-md px-3 py-2 text-xs", full.ok ? "bg-success/10 text-success" : "bg-warning/10 text-warning")}>
                {full.ok ? <ShieldCheck className="mt-px h-4 w-4 shrink-0" /> : <TriangleAlert className="mt-px h-4 w-4 shrink-0" />}{full.ok ? `Prêt · ${full.version}` : full.reason}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">{button("complete", "dump", "Télécharger le .dump", !full.ok)}{button("complete", "sql", "Télécharger le .sql", !full.ok)}</div>
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t pt-3"><span className="text-xs text-muted-foreground">Comptes de connexion (auth) :</span>{button("comptes", "dump", "Comptes .dump", !full.ok)}</div>
            </>
          ) : <p className="mt-3 text-xs text-muted-foreground">Réservé à l’administrateur de la plateforme.</p>}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="rounded-xl border bg-card p-5 shadow-soft">
          <h2 className="font-bold">Restaurer ou sauvegarder en ligne de commande</h2>
          <p className="mt-3 text-sm font-semibold">Les deux formats, dans le dossier backups/ du projet</p>
          <Command text="npm run db:backup" />
          <p className="mt-4 text-sm font-semibold">Restaurer un .dump (les comptes d’abord, puis la base)</p>
          <Command text={'pg_restore --data-only --no-owner -d "$DATABASE_URL" gnosis-comptes-AAAAMMJJ-HHMM.dump\npg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" gnosis-complete-AAAAMMJJ-HHMM.dump'} />
          <p className="mt-4 text-sm font-semibold">Restaurer un .sql</p>
          <Command text={'psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f gnosis-AAAAMMJJ-HHMM.sql'} />
          <p className="mt-3 text-xs text-muted-foreground">Testez d’abord la restauration sur une base de recette. Conservez au moins une copie hors du serveur (disque externe, stockage chiffré).</p>
        </section>
        <section className="rounded-xl border bg-card p-5 shadow-soft">
          <h2 className="font-bold">Historique</h2>
          {history.length === 0 ? <p className="mt-6 text-center text-sm text-muted-foreground">Aucune sauvegarde téléchargée pour le moment.</p> : (
            <ol className="mt-3 space-y-3 border-l-2 border-primary/20 pl-4 text-sm">
              {history.map((h) => (
                <li key={h.id} className="relative"><span aria-hidden className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-card" />
                  <span className="font-semibold">{h.title}</span><span className="block text-xs text-muted-foreground">{h.by} · {dayTime(h.at)}</span></li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
