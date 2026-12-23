"use client";

import { ChevronDown, Eye, EyeOff, GraduationCap, Loader2, MailCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset, signIn, signUp, updatePassword, type FormState } from "@/lib/actions/auth";
import { FILIERE_GROUPS, FILIERE_OPTIONS } from "@/lib/ipj";
import { cn } from "@/lib/utils";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
      {children}
    </Button>
  );
}

function Feedback({ state }: { state: FormState }) {
  if (state.error)
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription>{state.error}</AlertDescription>
      </Alert>
    );
  if (state.success)
    return (
      <Alert role="status" className="border-success/50 bg-success/10">
        <AlertDescription>{state.success}</AlertDescription>
      </Alert>
    );
  return null;
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} className="h-11" required {...props} />
    </div>
  );
}

function PasswordField({
  id = "password", label, autoComplete, onValue, describedBy, children,
}: { id?: string; label: string; autoComplete: string; onValue?: (value: string) => void; describedBy?: string; children?: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} name={id} type={visible ? "text" : "password"} autoComplete={autoComplete} className="h-11 pr-11" required
          minLength={autoComplete === "new-password" ? 8 : undefined} maxLength={72} aria-describedby={describedBy}
          onChange={onValue ? (e) => onValue(e.target.value) : undefined} />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {children}
    </div>
  );
}

/** Solidité indicative du mot de passe : longueur, majuscules et minuscules, chiffres ou symboles. */
function strengthOf(value: string) {
  if (value.length < 8) return 0;
  let score = 1;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++;
  else if (/\d|[^A-Za-z0-9]/.test(value) && value.length >= 10) score++;
  return Math.min(score, 4);
}

const STRENGTH = [
  { label: "8 caractères minimum", tone: "bg-muted-foreground/30", text: "text-muted-foreground" },
  { label: "Faible : allongez-le ou mélangez lettres et chiffres", tone: "bg-destructive", text: "text-destructive" },
  { label: "Correct", tone: "bg-warning", text: "text-warning" },
  { label: "Bon", tone: "bg-success/80", text: "text-success" },
  { label: "Excellent", tone: "bg-success", text: "text-success" },
];

function PasswordStrength({ id, value }: { id: string; value: string }) {
  const score = strengthOf(value);
  const s = STRENGTH[score];
  return (
    <div id={id} className="space-y-1.5 pt-0.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={cn("h-1.5 rounded-full transition-colors duration-300", value && score >= n ? s.tone : "bg-muted")} />
        ))}
      </div>
      <p className={cn("text-xs font-medium", value ? s.text : "text-muted-foreground")}>{value ? s.label : STRENGTH[0].label}</p>
    </div>
  );
}

/** Titre d'une étape du formulaire : numéro et intitulé. */
function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-4 rounded-2xl border bg-card/70 p-4 shadow-soft sm:p-5">
      <legend className="float-left mb-1 flex w-full items-center gap-3 font-display text-base font-extrabold">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{n}</span>
        {title}
      </legend>
      <div className="clear-both space-y-4">{children}</div>
    </fieldset>
  );
}

function FiliereSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const info = FILIERE_OPTIONS.find((o) => o.value === value);
  return (
    <div className="space-y-1.5">
      <Label htmlFor="filiere">Filière</Label>
      <div className="relative">
        <GraduationCap aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
        <select
          id="filiere"
          name="filiere"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby="filiere-aide"
          className={cn(
            "h-11 w-full appearance-none rounded-md border border-input bg-background pl-10 pr-10 text-[0.95rem] shadow-sm transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            !value && "text-muted-foreground",
          )}
        >
          <option value="" disabled>Choisissez votre filière</option>
          {FILIERE_GROUPS.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.options.map((o) => <option key={o.slug} value={o.value} className="text-foreground">{o.value}</option>)}
            </optgroup>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      </div>
      <p id="filiere-aide" className="flex min-h-[1.5rem] flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {info ? (
          <>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-bold text-primary">{info.level}</span>
            <span>{info.duration}</span>
            <Link href={`/formations/${info.slug}`} target="_blank" className="ml-auto font-semibold text-primary underline-offset-4 hover:underline">Voir le programme</Link>
          </>
        ) : (
          "Licences, BTS, certifications ou formation continue."
        )}
      </p>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Feedback state={state} />
      <Field id="email" label="Adresse email" type="email" autoComplete="email" defaultValue={state.values?.email} />
      <PasswordField label="Mot de passe" autoComplete="current-password" />
      <div className="text-right text-sm">
        <Link href="/mot-de-passe-oublie" className="text-primary underline-offset-4 hover:underline">
          Mot de passe oublié ?
        </Link>
      </div>
      <Submit>Se connecter</Submit>
    </form>
  );
}

export function RegisterForm({ defaultFiliere = "" }: { defaultFiliere?: string }) {
  const [state, action] = useActionState(signUp, {});
  const [filiere, setFiliere] = useState(defaultFiliere);
  const [password, setPassword] = useState("");
  // Après un envoi refusé, le champ mot de passe est vidé : l'indicateur repart de zéro.
  useEffect(() => setPassword(""), [state]);

  if (state.success) {
    return (
      <div role="status" className="animate-scale-in rounded-3xl border bg-card p-6 text-center shadow-lift sm:p-8">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success">
          <MailCheck aria-hidden className="h-8 w-8" />
        </span>
        <h2 className="mt-5 font-display text-2xl font-extrabold">Vérifiez votre boîte mail</h2>
        <p className="mt-2 text-muted-foreground">
          Un lien d’activation vient d’être envoyé à <b className="break-all text-foreground">{state.values?.email}</b>.
          Cliquez dessus pour activer votre compte, puis connectez-vous.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">Rien reçu après quelques minutes ? Regardez dans les courriers indésirables.</p>
        <Button asChild size="lg" className="mt-6 w-full"><Link href="/connexion">Aller à la connexion</Link></Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <Step n={1} title="Votre identité">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="lastName" label="Nom" autoComplete="family-name" autoCapitalize="characters" maxLength={60} minLength={2} defaultValue={state.values?.lastName} />
          <Field id="firstName" label="Prénom(s)" autoComplete="given-name" autoCapitalize="words" maxLength={60} minLength={2} defaultValue={state.values?.firstName} />
        </div>
      </Step>
      <Step n={2} title="Votre filière">
        <FiliereSelect value={filiere} onChange={setFiliere} />
      </Step>
      <Step n={3} title="Vos accès">
        <Field id="email" label="Adresse email" type="email" inputMode="email" autoComplete="email" maxLength={200} placeholder="prenom.nom@exemple.com" defaultValue={state.values?.email} />
        <PasswordField label="Mot de passe" autoComplete="new-password" onValue={setPassword} describedBy="password-solidite">
          <PasswordStrength id="password-solidite" value={password} />
        </PasswordField>
      </Step>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl p-1 text-sm">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]" />
        <span className="text-muted-foreground">
          J&apos;ai lu la{" "}
          <Link href="/confidentialite" className="font-semibold text-primary underline underline-offset-4">
            politique de confidentialité
          </Link>{" "}
          et j&apos;accepte le traitement de mes données pour le suivi de ma formation.
        </span>
      </label>
      <Submit><UserPlus aria-hidden className="mr-2 h-4 w-4" />Créer mon compte</Submit>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <Field id="email" label="Adresse email" type="email" autoComplete="email" />
      <Submit>Recevoir le lien</Submit>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <PasswordField label="Nouveau mot de passe" autoComplete="new-password" />
      <PasswordField id="confirm" label="Confirmez le mot de passe" autoComplete="new-password" />
      <Submit>Enregistrer</Submit>
    </form>
  );
}
