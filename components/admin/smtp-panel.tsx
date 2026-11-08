"use client";

import { Check, CheckCircle2, CircleAlert, CircleDashed, Copy, ExternalLink, KeyRound, Loader2, PlugZap, Save, Send, ShieldCheck, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAction } from "@/components/admin/use-action";
import { Section } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { applyToSupabase, saveSmtpSettings, sendTestEmail, testSmtpConnection } from "@/lib/actions/emails";
import { SECURITY_LABELS, SMTP_PROVIDERS, type SmtpSecurity } from "@/lib/email-providers";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type SmtpView = {
  provider: string;
  host: string;
  port: number;
  security: SmtpSecurity;
  username: string;
  sender_name: string;
  sender_email: string;
  reply_to: string;
  has_password: boolean;
  last_test_at: string | null;
  last_test_ok: boolean | null;
  last_test_error: string | null;
  auth_applied_at: string | null;
};

type StepState = "done" | "error" | "todo";

const STEP_STYLES: Record<StepState, { icon: typeof CheckCircle2; className: string }> = {
  done: { icon: CheckCircle2, className: "border-success/40 bg-success/10 text-success" },
  error: { icon: CircleAlert, className: "border-destructive/40 bg-destructive/10 text-destructive" },
  todo: { icon: CircleDashed, className: "border-border bg-card text-muted-foreground" },
};

function Step({ index, title, text, state }: { index: number; title: string; text: string; state: StepState }) {
  const style = STEP_STYLES[state];
  return (
    <li className={cn("flex items-start gap-3 rounded-2xl border p-4", style.className)}>
      <style.icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
      <span className="min-w-0">
        <span className="block font-bold text-foreground">{index}. {title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
    </li>
  );
}

/** Ce qui manque au serveur pour garder le mot de passe chiffré. */
function KeyNotice() {
  const [key, setKey] = useState("");
  const [copied, setCopied] = useState(false);
  const generate = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    setKey(btoa(String.fromCharCode(...bytes)));
    setCopied(false);
  };
  const copy = async () => {
    await navigator.clipboard.writeText(key).catch(() => toast.error("La copie a échoué : sélectionnez la clé à la main."));
    setCopied(true);
  };
  return (
    <section className="mb-6 rounded-2xl border border-warning/40 bg-warning/10 p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><KeyRound aria-hidden className="h-5 w-5 text-warning" /> Une clé de chiffrement est nécessaire</h2>
      <p className="mt-1 text-sm text-muted-foreground">Votre mot de passe SMTP est enregistré chiffré. La clé qui le protège doit rester sur le serveur, à part de la base.</p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
        <li>Cliquez sur « Générer une clé », puis copiez-la.</li>
        <li>Sur Vercel, ouvrez Settings puis Environment Variables, et ajoutez <code className="font-bold">EMAIL_ENCRYPTION_KEY</code> avec cette valeur.</li>
        <li>Relancez le déploiement, et revenez sur cette page.</li>
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={generate}>Générer une clé</Button>
        {key && (
          <>
            <code className="break-all rounded-lg bg-background px-3 py-1.5 text-sm">{key}</code>
            <Button type="button" variant="outline" size="sm" onClick={copy}>
              {copied ? <Check aria-hidden className="mr-1.5 h-4 w-4" /> : <Copy aria-hidden className="mr-1.5 h-4 w-4" />} {copied ? "Copiée" : "Copier"}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

export function SmtpPanel({ settings, hasKey, adminEmail }: { settings: SmtpView; hasKey: boolean; adminEmail: string }) {
  const [values, setValues] = useState({
    provider: settings.provider, host: settings.host, port: String(settings.port), security: settings.security,
    username: settings.username, password: "", sender_name: settings.sender_name, sender_email: settings.sender_email, reply_to: settings.reply_to,
  });
  const [testTo, setTestTo] = useState(adminEmail);
  const [token, setToken] = useState("");
  const { pending, run } = useAction();

  const provider = SMTP_PROVIDERS.find((p) => p.id === values.provider) ?? SMTP_PROVIDERS[SMTP_PROVIDERS.length - 1];
  const set = (key: keyof typeof values, value: string) => setValues({ ...values, [key]: value });

  const choose = (id: string) => {
    const next = SMTP_PROVIDERS.find((p) => p.id === id);
    if (!next) return;
    setValues({ ...values, provider: id, host: next.host || values.host, port: String(next.port), security: next.security, username: next.username || (id === values.provider ? values.username : "") });
  };

  const configured = !!settings.host && !!settings.sender_email;
  const testState: StepState = settings.last_test_ok === true ? "done" : settings.last_test_ok === false ? "error" : "todo";

  return (
    <>
      <ol className="mb-6 grid gap-3 md:grid-cols-3">
        <Step index={1} title="Serveur SMTP" state={configured ? "done" : "todo"} text={configured ? `${settings.host}, port ${settings.port}` : "À renseigner ci-dessous."} />
        <Step
          index={2}
          title="Test d'envoi"
          state={testState}
          text={settings.last_test_ok === false ? (settings.last_test_error ?? "Le dernier test a échoué.") : settings.last_test_at ? `Réussi le ${formatDateTime(settings.last_test_at)}` : "Pas encore testé."}
        />
        <Step index={3} title="Emails d'inscription" state={settings.auth_applied_at ? "done" : "todo"} text={settings.auth_applied_at ? `Appliqué le ${formatDateTime(settings.auth_applied_at)}` : "À appliquer à Supabase, plus bas."} />
      </ol>

      {!hasKey && <KeyNotice />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => saveSmtpSettings({ ...values, port: Number(values.port) }), () => set("password", ""));
          }}
        >
          <Section title="Votre service d'envoi" description="Choisissez-le : les réglages techniques se remplissent tout seuls.">
            <div role="radiogroup" aria-label="Service d'envoi" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SMTP_PROVIDERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={item.id === values.provider}
                  onClick={() => choose(item.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 font-bold transition-colors",
                    item.id === values.provider ? "border-primary bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:border-primary/40",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Serveur SMTP">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
              <div className="space-y-1.5"><Label htmlFor="m-host">Adresse du serveur</Label><Input id="m-host" value={values.host} onChange={(e) => set("host", e.target.value)} placeholder="smtp.exemple.com" required /></div>
              <div className="space-y-1.5"><Label htmlFor="m-port">Port</Label><Input id="m-port" type="number" min={1} max={65535} value={values.port} onChange={(e) => set("port", e.target.value)} required /></div>
            </div>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="m-security">Sécurité de la connexion</Label>
              <select id="m-security" value={values.security} onChange={(e) => set("security", e.target.value)} className="h-10 w-full rounded-lg border bg-card px-3">
                {(Object.keys(SECURITY_LABELS) as SmtpSecurity[]).map((key) => <option key={key} value={key}>{SECURITY_LABELS[key]}</option>)}
              </select>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="m-user">Identifiant</Label>
                <Input id="m-user" value={values.username} onChange={(e) => set("username", e.target.value)} autoComplete="off" />
                <p className="text-xs text-muted-foreground">{provider.usernameHint}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="m-pass">Mot de passe</Label>
                <Input
                  id="m-pass"
                  type="password"
                  value={values.password}
                  onChange={(e) => set("password", e.target.value)}
                  autoComplete="new-password"
                  placeholder={settings.has_password ? "Enregistré : laissez vide pour le garder" : ""}
                />
                <p className="text-xs text-muted-foreground">{provider.passwordHint}</p>
              </div>
            </div>
          </Section>

          <Section title="Expéditeur" description="Ce que vos étudiants verront dans leur boîte de réception.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="m-name">Nom affiché</Label><Input id="m-name" value={values.sender_name} onChange={(e) => set("sender_name", e.target.value)} placeholder="Institut Polytechnique Jameson" /></div>
              <div className="space-y-1.5"><Label htmlFor="m-from">Adresse d&apos;expédition</Label><Input id="m-from" type="email" value={values.sender_email} onChange={(e) => set("sender_email", e.target.value)} placeholder="no-reply@votre-domaine.tg" required /></div>
            </div>
            <div className="mt-4 space-y-1.5"><Label htmlFor="m-reply">Adresse de réponse (facultative)</Label><Input id="m-reply" type="email" value={values.reply_to} onChange={(e) => set("reply_to", e.target.value)} placeholder="Pour recevoir les réponses à une adresse surveillée" /></div>
          </Section>

          <Button type="submit" size="lg" disabled={pending}>
            {pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Save aria-hidden className="mr-2 h-4 w-4" />} Enregistrer les réglages
          </Button>
        </form>

        <aside className="space-y-6">
          <Section title={`Aide : ${provider.label}`}>
            <p>{provider.guide}</p>
            {provider.url && (
              <a href={provider.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-bold text-primary underline-offset-4 hover:underline">
                Ouvrir la page de {provider.label} <ExternalLink aria-hidden className="h-4 w-4" />
              </a>
            )}
          </Section>

          <Section title="Tester" description="À faire après chaque modification.">
            <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={() => run(testSmtpConnection)}>
              <PlugZap aria-hidden className="mr-2 h-4 w-4" /> Tester la connexion
            </Button>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="m-test">Envoyer un email de test à</Label>
              <Input id="m-test" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
            </div>
            <Button type="button" className="mt-2 w-full" disabled={pending || !testTo.trim()} onClick={() => run(() => sendTestEmail(testTo))}>
              <Send aria-hidden className="mr-2 h-4 w-4" /> Envoyer le test
            </Button>
          </Section>

          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            Votre mot de passe est chiffré sur le serveur. Il n&apos;est jamais renvoyé à cette page, ni inscrit dans le journal.
          </p>
        </aside>
      </div>

      <Section
        title="Emails d'inscription et de mot de passe"
        description="Ces emails sont envoyés par Supabase. Cette étape lui transmet votre serveur SMTP et les modèles de la plateforme."
        className="mt-6"
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="m-token">Jeton personnel Supabase</Label>
            <Input id="m-token" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" placeholder="Utilisé une seule fois, jamais enregistré" />
          </div>
          <Button type="button" disabled={pending} onClick={() => run(() => applyToSupabase(token), () => setToken(""))}>
            <Upload aria-hidden className="mr-2 h-4 w-4" /> Appliquer à Supabase
          </Button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Créez ce jeton sur{" "}
          <a href="https://supabase.com/dashboard/account/tokens" target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline-offset-4 hover:underline">la page des jetons de Supabase</a>
          . Une fois appliqué, Supabase limite d&apos;abord l&apos;envoi à 30 emails par heure : cette limite se relève dans ses réglages Auth.
        </p>
      </Section>
    </>
  );
}
