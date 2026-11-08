"use client";

import { Check, Copy, KeyRound, Loader2, Save, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { assignTeacher, sendPasswordReset, setPermission, setUserFiliere, updateUser, type ActionResult } from "@/lib/actions/admin";
import { createAccount, type AccountState } from "@/lib/actions/administration";
import { FILIERE_MAX } from "@/lib/filiere";
import { PERMISSION_LABELS, ROLE_LABELS } from "@/lib/format";
import type { Permission, Profile, Role } from "@/lib/types";

const NONE = "none";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    start(async () => {
      const { error, success } = await action();
      if (error) toast.error(error);
      else toast.success(success ?? "Modification enregistrée.");
      router.refresh();
    });
  return { pending, run };
}

/** Rôle et statut, directement depuis la liste des utilisateurs. */
export function UserControls({ user, currentUserId }: { user: Profile; currentUserId: string }) {
  const { pending, run } = useRun();
  const self = user.id === currentUserId;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Select value={user.role} disabled={pending || self} onValueChange={(role) => run(() => updateUser(user.id, { role: role as Role }))}>
        <SelectTrigger className="w-40" aria-label={`Rôle de ${user.email}`}><SelectValue /></SelectTrigger>
        <SelectContent>
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
        </SelectContent>
      </Select>
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={user.is_active} disabled={pending || self} onCheckedChange={(value) => run(() => updateUser(user.id, { is_active: value }))} />
        Actif
      </label>
      {pending && <Loader2 aria-label="Enregistrement" className="h-4 w-4 animate-spin" />}
    </div>
  );
}

export function UserNameForm({ user }: { user: Profile }) {
  const [name, setName] = useState(user.full_name);
  const { pending, run } = useRun();
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateUser(user.id, { full_name: name }));
      }}
    >
      <div className="min-w-[14rem] flex-1 space-y-1.5">
        <Label htmlFor="u-name">Prénom et nom</Label>
        <Input id="u-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
      </div>
      <Button type="submit" disabled={pending}><Save aria-hidden className="mr-2 h-4 w-4" /> Enregistrer</Button>
    </form>
  );
}

export function UserFiliereForm({ userId, filiere, enabled }: { userId: string; filiere: string | null; enabled: boolean }) {
  const [value, setValue] = useState(filiere ?? "");
  const { pending, run } = useRun();
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setUserFiliere(userId, value));
      }}
    >
      <div className="min-w-[14rem] flex-1 space-y-1.5">
        <Label htmlFor="u-filiere">Filière</Label>
        <Input id="u-filiere" value={value} onChange={(e) => setValue(e.target.value)} required minLength={2} maxLength={FILIERE_MAX} disabled={!enabled} placeholder="Non renseignée" />
      </div>
      <Button type="submit" disabled={pending || !enabled}><Save aria-hidden className="mr-2 h-4 w-4" /> Enregistrer</Button>
    </form>
  );
}

export function TeacherAssignment({
  studentId, teacherId, teachers,
}: { studentId: string; teacherId: string | null; teachers: Pick<Profile, "id" | "full_name" | "email">[] }) {
  const { pending, run } = useRun();
  return (
    <Select value={teacherId ?? NONE} disabled={pending} onValueChange={(value) => run(() => assignTeacher(studentId, value === NONE ? null : value))}>
      <SelectTrigger className="w-full max-w-sm" aria-label="Enseignant attribué"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Aucun enseignant</SelectItem>
        {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.full_name || t.email}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function PermissionSwitches({ userId, permissions }: { userId: string; permissions: Permission[] }) {
  const { pending, run } = useRun();
  return (
    <ul className="divide-y">
      {(Object.keys(PERMISSION_LABELS) as Permission[]).map((code) => (
        <li key={code} className="flex items-center justify-between gap-4 py-3">
          <span className="min-w-0">
            <span className="block font-bold">{PERMISSION_LABELS[code].label}</span>
            <span className="block text-sm text-muted-foreground">{PERMISSION_LABELS[code].description}</span>
          </span>
          <Switch
            aria-label={PERMISSION_LABELS[code].label}
            checked={permissions.includes(code)}
            disabled={pending}
            onCheckedChange={(value) => run(() => setPermission(userId, code, value))}
          />
        </li>
      ))}
    </ul>
  );
}

export function PasswordResetButton({ userId }: { userId: string }) {
  const { pending, run } = useRun();
  return (
    <Button variant="outline" disabled={pending} onClick={() => run(() => sendPasswordReset(userId))}>
      {pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound aria-hidden className="mr-2 h-4 w-4" />}
      Envoyer un lien de réinitialisation
    </Button>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending} className="w-full">Créer le compte</Button>;
}

/** Identifiants à transmettre : ils ne sont affichés qu'une seule fois. */
export function Credentials({ email, password }: { email: string; password: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Adresse : ${email}\nMot de passe provisoire : ${password}`);
      setCopied(true);
    } catch {
      toast.error("La copie a échoué. Recopiez ces informations à la main.");
    }
  };
  return (
    <div className="rounded-xl border border-success/40 bg-success/10 p-4">
      <p className="text-sm font-bold text-success">À transmettre à la personne : affiché une seule fois</p>
      <dl className="mt-2 space-y-1 text-sm">
        <div><dt className="inline text-muted-foreground">Adresse : </dt><dd className="inline break-all font-bold">{email}</dd></div>
        <div><dt className="inline text-muted-foreground">Mot de passe : </dt><dd className="inline break-all font-mono font-bold">{password}</dd></div>
      </dl>
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={copy}>
        {copied ? <Check aria-hidden className="mr-1.5 h-4 w-4" /> : <Copy aria-hidden className="mr-1.5 h-4 w-4" />}
        {copied ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}

const INITIAL: AccountState = {};

export function CreateUserDialog({ defaultRole = "student", label = "Créer un compte" }: { defaultRole?: Role; label?: string }) {
  const [state, action] = useActionState(createAccount, INITIAL);
  const router = useRouter();
  return (
    <Dialog onOpenChange={(open) => { if (!open) router.refresh(); }}>
      <DialogTrigger asChild>
        <Button><UserPlus aria-hidden className="mr-2 h-4 w-4" /> {label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{label}</DialogTitle></DialogHeader>
        <form action={action} className="space-y-4">
          {state.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
          {state.credentials && <Credentials {...state.credentials} />}
          <div className="space-y-1.5"><Label htmlFor="fullName">Prénom et nom</Label><Input id="fullName" name="fullName" defaultValue={state.values?.fullName} required /></div>
          <div className="space-y-1.5">
            <Label htmlFor="filiere">Filière <span className="font-normal text-muted-foreground">(obligatoire pour un étudiant)</span></Label>
            <Input id="filiere" name="filiere" defaultValue={state.values?.filiere} maxLength={FILIERE_MAX} placeholder="Par exemple : Comptabilité" autoComplete="off" />
          </div>
          <div className="space-y-1.5"><Label htmlFor="email">Adresse email</Label><Input id="email" name="email" type="email" defaultValue={state.values?.email} required /></div>
          <div className="space-y-1.5">
            <Label htmlFor="role">Rôle</Label>
            <select id="role" name="role" defaultValue={state.values?.role ?? defaultRole} className="h-10 w-full rounded-lg border bg-card px-3">
              {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Mot de passe provisoire (facultatif)</Label>
            <Input id="password" name="password" type="text" minLength={8} autoComplete="off" placeholder="Laissez vide pour en générer un" />
          </div>
          <Submit />
        </form>
      </DialogContent>
    </Dialog>
  );
}
