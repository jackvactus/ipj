"use client";

import { CheckCircle2, Loader2, Send, Square, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Section } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createCampaign, sendCampaignBatch } from "@/lib/actions/emails";
import { personalize } from "@/lib/email-layout";
import { cn } from "@/lib/utils";

export type AudienceOption = { key: string; label: string; hint: string; count: number };

type Progress = { total: number; sent: number; failed: number; done: boolean };

export function EmailComposer({
  audiences, initialAudience, initialSubject, initialBody, ready,
}: { audiences: AudienceOption[]; initialAudience: string; initialSubject: string; initialBody: string; ready: boolean }) {
  const [audience, setAudience] = useState(initialAudience);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [sending, setSending] = useState(false);
  const stop = useRef(false);
  const field = useRef<HTMLTextAreaElement>(null);

  const selected = audiences.find((a) => a.key === audience);
  const sample = { name: "Marie Dupont", email: "" };

  const insert = (tag: string) => {
    const element = field.current;
    const at = element?.selectionStart ?? body.length;
    setBody(`${body.slice(0, at)}${tag}${body.slice(at)}`);
    element?.focus();
  };

  const send = async () => {
    setSending(true);
    stop.current = false;
    const created = await createCampaign({ subject, body, audience });
    if (created.error || !created.id) {
      toast.error(created.error ?? "L'envoi a échoué.");
      setSending(false);
      return;
    }
    let state: Progress = { total: created.total ?? 0, sent: 0, failed: 0, done: false };
    setProgress(state);
    while (!stop.current) {
      const batch = await sendCampaignBatch(created.id);
      if (batch.error) {
        toast.error(batch.error);
        break;
      }
      state = { ...state, sent: state.sent + (batch.sent ?? 0), failed: state.failed + (batch.failed ?? 0), done: batch.remaining === 0 };
      setProgress(state);
      if (batch.remaining === 0) break;
    }
    setSending(false);
  };

  const treated = progress ? progress.sent + progress.failed : 0;
  const percent = progress?.total ? Math.round((100 * treated) / progress.total) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <Section title="À qui ?" description="Les comptes désactivés et les personnes désabonnées ne reçoivent rien.">
          <div role="radiogroup" aria-label="Destinataires" className="grid gap-2 sm:grid-cols-2">
            {audiences.map((option) => (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={audience === option.key}
                onClick={() => setAudience(option.key)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                  audience === option.key ? "border-primary bg-accent" : "bg-card hover:border-primary/40",
                )}
              >
                {option.key.startsWith("user:") ? <UserRound aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <Users aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />}
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{option.label}</span>
                  <span className="block text-sm text-muted-foreground">{option.hint}</span>
                </span>
                <span className="rounded-full bg-background px-2 py-0.5 text-sm font-bold">{option.count}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Votre message">
          <div className="space-y-1.5"><Label htmlFor="e-subject">Objet</Label><Input id="e-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} /></div>
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="e-body">Texte</Label>
            <Textarea id="e-body" ref={field} value={body} onChange={(e) => setBody(e.target.value)} rows={10} maxLength={20000} placeholder={"Bonjour {{prenom}},\n\nVotre prochaine leçon vous attend."} />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            Personnaliser :
            <Button type="button" variant="outline" size="sm" onClick={() => insert("{{prenom}}")}>Prénom</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => insert("{{nom}}")}>Nom complet</Button>
          </p>
        </Section>
      </div>

      <aside className="space-y-6">
        <Section title="Aperçu" description="Exemple pour Marie Dupont.">
          <div className="overflow-hidden rounded-xl border">
            <p className="bg-ink px-4 py-3 font-bold text-ink-foreground">Institut Polytechnique Jameson</p>
            <div className="min-h-32 bg-white p-4 text-[#1c2d35]">
              <p className="text-lg font-bold text-[#085e90]">{personalize(subject, sample) || "Objet de votre message"}</p>
              <p className="mt-2 whitespace-pre-wrap">{personalize(body, sample) || "Votre texte apparaîtra ici."}</p>
            </div>
          </div>
        </Section>

        <Section title="Envoi">
          {!ready && (
            <p className="mb-3 rounded-xl bg-warning/10 p-3 text-sm">
              Le serveur SMTP n&apos;est pas encore configuré. <Link href="/admin/emails" className="font-bold text-primary underline">Le configurer</Link>
            </p>
          )}
          {progress && (
            <div className="mb-3">
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progression de l'envoi" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-primary to-highlight transition-[width] duration-300" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-2 text-sm">{progress.sent} envoyé{progress.sent > 1 ? "s" : ""}, {progress.failed} en échec, sur {progress.total}</p>
              {progress.done && (
                <p className="mt-1 flex items-center gap-1.5 font-bold text-success">
                  <CheckCircle2 aria-hidden className="h-4 w-4" /> Envoi terminé.{" "}
                  <Link href="/admin/emails/historique" className="text-primary underline">Voir l&apos;historique</Link>
                </p>
              )}
            </div>
          )}
          {sending ? (
            <Button type="button" variant="outline" className="w-full" onClick={() => { stop.current = true; }}>
              <Square aria-hidden className="mr-2 h-4 w-4" /> Arrêter après ce lot
            </Button>
          ) : (
            <Button type="button" size="lg" className="w-full" disabled={!ready || !selected?.count || subject.trim().length < 3 || body.trim().length < 3} onClick={send}>
              {sending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Send aria-hidden className="mr-2 h-4 w-4" />}
              Envoyer à {selected?.count ?? 0} personne{(selected?.count ?? 0) > 1 ? "s" : ""}
            </Button>
          )}
        </Section>
      </aside>
    </div>
  );
}
