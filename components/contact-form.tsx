"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendContactMessage } from "@/lib/actions/contact";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
      Envoyer
    </Button>
  );
}

/** defaultSubject : objet proposé quand on arrive d'une page précise (entreprise, formation…). */
export function ContactForm({ defaultSubject }: { defaultSubject?: string } = {}) {
  const [state, action] = useActionState(sendContactMessage, {});
  if (state.success)
    return (
      <Alert role="status" className="border-success/50 bg-success/10">
        <AlertDescription>{state.success}</AlertDescription>
      </Alert>
    );
  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div aria-hidden className="absolute left-[-9999px]">
        <label>
          Site web
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Votre nom</Label>
          <Input id="name" name="name" defaultValue={state.values?.name} required maxLength={120} autoComplete="name" className="h-11" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Votre adresse email</Label>
          <Input id="email" name="email" type="email" defaultValue={state.values?.email} required maxLength={200} autoComplete="email" className="h-11" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subject">Objet</Label>
        <Input id="subject" name="subject" defaultValue={state.values?.subject ?? defaultSubject} required maxLength={200} className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="message">Votre message</Label>
        <Textarea id="message" name="message" defaultValue={state.values?.message} required minLength={10} maxLength={5000} rows={6} />
      </div>
      <Submit />
    </form>
  );
}
