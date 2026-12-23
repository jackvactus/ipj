"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { fieldClass } from "@/lib/erp/styles";

/* ─── Contrôle d'accès / Scan badge ─────────────────────────────────────── */
export function BadgeScanner({ estId }: { estId: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [gate, setGate] = useState("Entrée principale");
  const [result, setResult] = useState<{ granted: boolean; reason: string | null; name: string | null; class: string | null } | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-4">
      <form
        className="grid gap-3 rounded-lg border bg-card p-5 sm:grid-cols-[1fr_140px_180px_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (!code.trim()) return;
          start(async () => {
            const r = await callRpc("scan_badge", { p_est: estId, p_code: code.trim(), p_direction: direction, p_gate: gate }, "/erp/securite");
            if (!r.ok) { toast.error(r.message); return; }
            setResult(r.data as typeof result);
            setCode("");
            router.refresh();
          });
        }}
      >
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Code badge / QR</label>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Scannez ou saisissez le code…" className={fieldClass} autoFocus required />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Sens</label>
          <select value={direction} onChange={(e) => setDirection(e.target.value as "in" | "out")} className={fieldClass}>
            <option value="in">Entrée</option>
            <option value="out">Sortie</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Portail</label>
          <input value={gate} onChange={(e) => setGate(e.target.value)} className={fieldClass} />
        </div>
        <Button type="submit" disabled={pending}>Contrôler</Button>
      </form>

      {result && (
        <div className={`rounded-lg border p-4 text-sm ${result.granted ? "border-success/50 bg-success/10" : "border-destructive/50 bg-destructive/10"}`}>
          <p className="font-bold">{result.granted ? "Accès autorisé" : `Accès refusé — ${result.reason ?? "Badge invalide"}`}</p>
          {result.name && <p className="mt-0.5 text-muted-foreground">{result.name}{result.class ? ` · ${result.class}` : ""}</p>}
        </div>
      )}
    </div>
  );
}

/* ─── Bibliothèque : prêt et retour ─────────────────────────────────────── */
export function LendCopyForm({
  copies,
  students,
}: {
  copies: { id: string; label: string }[];
  students: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [copyId, setCopyId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [due, setDue] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
  const [pending, start] = useTransition();

  return (
    <form
      className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (!copyId || !studentId) { toast.error("Choisissez un exemplaire et un étudiant."); return; }
        start(async () => {
          const r = await callRpc("lend_copy", { p_copy: copyId, p_student: studentId, p_staff: null, p_due: due }, "/erp/bibliotheque");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Prêt enregistré.");
          setCopyId("");
          router.refresh();
        });
      }}
    >
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Exemplaire disponible</label>
        <select value={copyId} onChange={(e) => setCopyId(e.target.value)} className={fieldClass} required>
          <option value="">Choisir…</option>
          {copies.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Étudiant emprunteur</label>
        <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={fieldClass} required>
          <option value="">Choisir…</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label className="text-xs font-semibold text-muted-foreground">Retour prévu</label>
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={fieldClass} required />
      </div>
      <Button type="submit" disabled={pending}>Prêter</Button>
    </form>
  );
}

export function ReturnLoanButton({ loanId }: { loanId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await callRpc("return_loan", { p_loan: loanId, p_outcome: "rendu" }, "/erp/bibliotheque");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Retour enregistré.");
          router.refresh();
        })
      }
    >
      Enregistrer retour
    </Button>
  );
}

/* ─── Intégrations : Clés API & Passerelles de paiement ─────────────────── */
export function IntegrationsManager({ estId }: { estId: string }) {
  const router = useRouter();
  const [keyName, setKeyName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [provider, setProvider] = useState("yas");
  const [label, setLabel] = useState("");
  const [secret, setSecret] = useState("");
  const [pending, start] = useTransition();

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        className="space-y-3 rounded-lg border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!keyName.trim()) return;
          start(async () => {
            const r = await callRpc("create_api_key", { p_est: estId, p_name: keyName.trim(), p_scopes: ["read", "worker"] }, "/erp/parametres/integrations");
            if (!r.ok) { toast.error(r.message); return; }
            setCreatedKey(String(r.data ?? ""));
            setKeyName("");
            toast.success("Clé API créée : copiez-la maintenant, elle ne sera plus affichée.");
            router.refresh();
          });
        }}
      >
        <h3 className="font-bold">Nouvelle clé API</h3>
        <input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Ex. Synchronisation comptable" className={fieldClass} required />
        <Button size="sm" type="submit" disabled={pending}>Générer une clé</Button>
        {createdKey && (
          <div className="rounded-md border border-warning/50 bg-warning/10 p-3 font-mono text-xs break-all">
            {createdKey}
          </div>
        )}
      </form>

      <form
        className="space-y-3 rounded-lg border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim() || !secret.trim()) { toast.error("Renseignez le libellé marchand et le secret webhook."); return; }
          start(async () => {
            const r = await callRpc(
              "save_gateway",
              { p_est: estId, p_provider: provider, p_label: label.trim(), p_secret: secret.trim(), p_status: "active" },
              "/erp/parametres/integrations",
            );
            if (!r.ok) { toast.error(r.message); return; }
            toast.success("Passerelle Mobile Money enregistrée.");
            setLabel("");
            setSecret("");
            router.refresh();
          });
        }}
      >
        <h3 className="font-bold">Configurer une passerelle Mobile Money</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={provider} onChange={(e) => setProvider(e.target.value)} className={fieldClass}>
            <option value="yas">Mixx by Yas (TMoney)</option>
            <option value="moov">Moov Money (Flooz)</option>
            <option value="orange">Orange Money</option>
            <option value="wave">Wave</option>
            <option value="mtn">MTN MoMo</option>
            <option value="autre">Autre agrégateur</option>
          </select>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nom marchand" className={fieldClass} required />
        </div>
        <input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Clé secrète webhook (HMAC)" className={fieldClass} required />
        <Button size="sm" type="submit" disabled={pending}>Enregistrer la passerelle</Button>
      </form>
    </div>
  );
}

export function RevokeKeyButton({ keyId }: { keyId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await callRpc("revoke_api_key", { p_id: keyId }, "/erp/parametres/integrations");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Clé révoquée.");
          router.refresh();
        })
      }
    >
      Révoquer
    </Button>
  );
}
