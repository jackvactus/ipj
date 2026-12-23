"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset, signIn, updatePassword, type FormState } from "@/lib/actions/auth";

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

function PasswordField({ id = "password", label, autoComplete }: { id?: string; label: string; autoComplete: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} name={id} type={visible ? "text" : "password"} autoComplete={autoComplete} className="h-11 pr-11" required
          minLength={autoComplete === "new-password" ? 8 : undefined} maxLength={72} />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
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
