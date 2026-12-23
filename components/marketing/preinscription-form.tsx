"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/lib/erp/styles";
import { createClient } from "@/lib/supabase/client";

type Campaign = { id: string; name: string; establishment: string; level: string | null; closes_on: string | null };

export function PreinscriptionForm({ campaigns }: { campaigns: Campaign[] }) {
  const [pending, start] = useTransition();
  const [submitted, setSubmitted] = useState<{ number: string; tracking_code: string } | null>(null);
  const [trackCode, setTrackCode] = useState("");
  const [trackResult, setTrackResult] = useState<{ number: string; status: string; establishment: string; campaign: string } | null>(null);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
      <div className="rounded-2xl border bg-card p-6 shadow-soft">
        <h2 className="font-display text-xl font-bold">Déposer une candidature</h2>
        {submitted ? (
          <div className="mt-4 space-y-3 rounded-xl border border-success/50 bg-success/10 p-5 text-sm">
            <p className="font-bold">Candidature enregistrée avec succès.</p>
            <p>Numéro de dossier : <strong className="font-mono">{submitted.number}</strong></p>
            <p>Code de suivi : <strong className="font-mono">{submitted.tracking_code}</strong></p>
            <p className="text-xs text-muted-foreground">Conservez ce code pour suivre l’avancement de votre dossier ci-contre.</p>
            <Button size="sm" variant="outline" onClick={() => setSubmitted(null)}>Déposer un autre dossier</Button>
          </div>
        ) : campaigns.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Aucune campagne d’admission publique n’est ouverte pour le moment.</p>
        ) : (
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const campaignId = String(fd.get("campaign_id") ?? "");
              const payload = {
                family_name: String(fd.get("family_name") ?? "").trim(),
                given_names: String(fd.get("given_names") ?? "").trim(),
                sex: String(fd.get("sex") ?? ""),
                birth_date: String(fd.get("birth_date") ?? ""),
                previous_school: String(fd.get("previous_school") ?? "").trim(),
                guardian_name: String(fd.get("guardian_name") ?? "").trim(),
                guardian_relationship: String(fd.get("guardian_relationship") ?? "father"),
                guardian_phone: String(fd.get("guardian_phone") ?? "").trim(),
                guardian_email: String(fd.get("guardian_email") ?? "").trim(),
              };
              start(async () => {
                const supabase = createClient();
                const { data, error } = await supabase.rpc("submit_application", { p_campaign: campaignId, p: payload });
                if (error) { toast.error(error.message); return; }
                setSubmitted(data as { number: string; tracking_code: string });
                toast.success("Candidature soumise.");
              });
            }}
          >
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Campagne / Établissement *</label>
              <select name="campaign_id" required className={fieldClass}>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.establishment} — {c.name}{c.level ? ` (${c.level})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Nom de l’étudiant *</label>
                <input name="family_name" required className={fieldClass} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Prénoms *</label>
                <input name="given_names" required className={fieldClass} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Sexe</label>
                <select name="sex" className={fieldClass}>
                  <option value="F">Féminin</option>
                  <option value="M">Masculin</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Date de naissance</label>
                <input type="date" name="birth_date" className={fieldClass} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-muted-foreground">École précédente</label>
                <input name="previous_school" className={fieldClass} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Nom du responsable *</label>
                <input name="guardian_name" required className={fieldClass} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Téléphone du responsable *</label>
                <input name="guardian_phone" required className={fieldClass} placeholder="+228 90 00 00 00" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-muted-foreground">Email du responsable</label>
                <input type="email" name="guardian_email" className={fieldClass} />
              </div>
            </div>
            <Button type="submit" disabled={pending}>{pending ? "Envoi…" : "Soumettre la candidature"}</Button>
          </form>
        )}
      </div>

      <div className="h-fit rounded-2xl border bg-card p-6 shadow-soft">
        <h2 className="font-display text-xl font-bold">Suivre mon dossier</h2>
        <p className="mt-1 text-sm text-muted-foreground">Saisissez le code reçu lors de votre dépôt.</p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!trackCode.trim()) return;
            start(async () => {
              const supabase = createClient();
              const { data, error } = await supabase.rpc("track_application", { p_code: trackCode.trim() });
              if (error || !data) { toast.error("Code de suivi introuvable."); return; }
              setTrackResult(data as typeof trackResult);
            });
          }}
        >
          <input value={trackCode} onChange={(e) => setTrackCode(e.target.value)} placeholder="Code de suivi…" className={fieldClass} required />
          <Button type="submit" variant="outline" className="w-full" disabled={pending}>Vérifier l’état</Button>
        </form>
        {trackResult && (
          <div className="mt-4 rounded-xl border bg-muted/40 p-4 text-sm">
            <p className="font-bold">{trackResult.number}</p>
            <p className="text-xs text-muted-foreground">{trackResult.establishment} · {trackResult.campaign}</p>
            <p className="mt-2 font-semibold text-primary">Statut : {trackResult.status}</p>
          </div>
        )}
      </div>
    </div>
  );
}
