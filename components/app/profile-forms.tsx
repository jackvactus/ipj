"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { UserAvatar } from "@/components/app/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { FormState } from "@/lib/actions/auth";
import { changePassword, saveAvatar, setEmailOptOut, updateProfileFiliere, updateProfileName } from "@/lib/actions/learning";
import { FILIERE_MAX } from "@/lib/filiere";
import { createClient } from "@/lib/supabase/client";

const MAX_AVATAR = 2 * 1024 * 1024;
const AVATAR_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{children}</Button>;
}

function Feedback({ state }: { state: FormState }) {
  const message = state.error ?? state.success;
  if (!message) return null;
  return (
    <Alert variant={state.error ? "destructive" : "default"} className={state.success ? "border-success/50 bg-success/10" : undefined}>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

/** Photo de profil : déposée dans le dossier privé de l'utilisateur. */
export function AvatarForm({ userId, name, url }: { userId: string; name: string; url: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    const extension = AVATAR_TYPES[file.type];
    if (!extension) {
      toast.error("Choisissez une image au format JPG, PNG ou WebP.");
      return;
    }
    if (file.size > MAX_AVATAR) {
      toast.error("L'image dépasse la limite de 2 Mo.");
      return;
    }
    setBusy(true);
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (error) {
      setBusy(false);
      toast.error("La photo n'a pas pu être envoyée.");
      return;
    }
    const result = await saveAvatar(path);
    setBusy(false);
    if (result.error) {
      await supabase.storage.from("avatars").remove([path]);
      toast.error(result.error);
      return;
    }
    toast.success("Votre photo a été mise à jour.");
    router.refresh();
  };

  const remove = async () => {
    setBusy(true);
    const result = await saveAvatar(null);
    setBusy(false);
    if (result.error) toast.error(result.error);
    else toast.success("Votre photo a été retirée.");
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center gap-5">
      <UserAvatar name={name} url={url} className="h-20 w-20 text-3xl" />
      <div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choisir une photo de profil"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Camera aria-hidden className="mr-2 h-4 w-4" />}
            Changer ma photo
          </Button>
          {url && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => void remove()}>
              <Trash2 aria-hidden className="mr-2 h-4 w-4" /> Retirer
            </Button>
          )}
        </div>
        <p className="mt-1.5 text-sm text-muted-foreground">JPG, PNG ou WebP, 2 Mo maximum. Visible par vous et l&apos;équipe pédagogique.</p>
      </div>
    </div>
  );
}

export function ProfileNameForm({ fullName }: { fullName: string }) {
  const [state, action] = useActionState(updateProfileName, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="space-y-1.5">
        <Label htmlFor="fullName">Prénom et nom</Label>
        <Input id="fullName" name="fullName" defaultValue={fullName} required maxLength={120} autoComplete="name" />
      </div>
      <Submit>Enregistrer</Submit>
    </form>
  );
}

export function EmailPreference({ optedOut }: { optedOut: boolean }) {
  const [value, setValue] = useState(optedOut);
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-3">
      <Switch
        checked={!value}
        disabled={pending}
        onCheckedChange={(checked) =>
          start(async () => {
            const { error } = await setEmailOptOut(!checked);
            if (error) toast.error(error);
            else setValue(!checked);
          })
        }
      />
      {value ? "Je ne reçois pas les emails de la formation" : "Je reçois les emails de la formation"}
    </label>
  );
}

export function ProfileFiliereForm({ filiere }: { filiere: string | null }) {
  const [state, action] = useActionState(updateProfileFiliere, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="space-y-1.5">
        <Label htmlFor="filiere">Filière</Label>
        <Input id="filiere" name="filiere" defaultValue={filiere ?? ""} required minLength={2} maxLength={FILIERE_MAX} placeholder="Par exemple : Comptabilité" autoComplete="off" />
      </div>
      <Submit>Enregistrer</Submit>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePassword, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="space-y-1.5">
        <Label htmlFor="password">Nouveau mot de passe</Label>
        <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirmez le mot de passe</Label>
        <Input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <Submit>Changer le mot de passe</Submit>
    </form>
  );
}
