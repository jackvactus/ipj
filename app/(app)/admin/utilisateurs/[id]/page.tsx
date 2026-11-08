import { ArrowLeft, GraduationCap, Mail, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttemptGrants, DeleteUser, TemporaryPassword, UserNotes, type GrantRow, type UserNote } from "@/components/admin/user-tools";
import { PageHeader, Section } from "@/components/app/page-header";
import {
  PasswordResetButton, PermissionSwitches, TeacherAssignment, UserControls, UserFiliereForm, UserNameForm,
} from "@/components/app/user-controls";
import { UserAvatar } from "@/components/app/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { avatarUrl } from "@/lib/avatar";
import { isUuid, rows } from "@/lib/errors";
import { getUserFiliere } from "@/lib/filiere-server";
import { formatDate, ROLE_LABELS } from "@/lib/format";
import { hasServiceKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Permission, Profile } from "@/lib/types";

export const metadata: Metadata = { title: "Fiche utilisateur" };

type Row = Omit<Profile, "permissions"> & { user_permissions: { permission_code: Permission }[] };

export default async function UserDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!isUuid(params.id)) notFound();
  const admin = await requireRole("admin");
  const supabase = await createClient();

  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active, avatar_path, created_at, user_permissions (permission_code)")
    .eq("id", params.id)
    .maybeSingle();
  if (!data) notFound();
  const { user_permissions: granted, ...rest } = data as unknown as Row;
  const user: Profile = { ...rest, permissions: granted.map((p) => p.permission_code) };

  const [teacherRows, linkRows, noteRows, limitedRows, attemptRows, grantRows, filiere, avatar] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email").eq("role", "teacher").eq("is_active", true).order("full_name"),
    supabase.from("teacher_students").select("teacher_id").eq("student_id", user.id).limit(1),
    supabase.from("user_notes").select("id, body, created_at, profiles!user_notes_author_id_fkey (full_name, email)").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("assessments").select("id, title, max_attempts").not("max_attempts", "is", null).neq("kind", "lesson_check").order("position"),
    supabase.from("attempts").select("assessment_id").eq("user_id", user.id).eq("status", "submitted"),
    supabase.from("attempt_grants").select("assessment_id, extra").eq("user_id", user.id),
    getUserFiliere(user.id),
    avatarUrl(user.avatar_path),
  ]);
  const notes = rows<UserNote>(noteRows);
  const used = new Map<string, number>();
  for (const a of rows<{ assessment_id: string }>(attemptRows)) used.set(a.assessment_id, (used.get(a.assessment_id) ?? 0) + 1);
  const extras = new Map(rows<{ assessment_id: string; extra: number }>(grantRows).map((g) => [g.assessment_id, g.extra]));
  const grants: GrantRow[] = rows<{ id: string; title: string; max_attempts: number }>(limitedRows).map((a) => ({
    ...a, used: used.get(a.id) ?? 0, extra: extras.get(a.id) ?? 0,
  }));
  const teachers = rows<Pick<Profile, "id" | "full_name" | "email">>(teacherRows);
  const teacherId = rows<{ teacher_id: string }>(linkRows)[0]?.teacher_id ?? null;

  return (
    <div className="max-w-3xl">
      <Link href="/admin/utilisateurs" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Tous les utilisateurs
      </Link>
      <div className="mb-2 flex flex-wrap items-center gap-4">
        <UserAvatar name={user.full_name || user.email} url={avatar} className="h-16 w-16 text-2xl" />
        <div className="min-w-0 flex-1">
          <PageHeader title={user.full_name || "Sans nom"} description={`${user.email} · inscrit le ${formatDate(user.created_at)}`} />
        </div>
      </div>
      <p className="mb-6 flex flex-wrap gap-2">
        <Badge>{ROLE_LABELS[user.role]}</Badge>
        {filiere && <Badge variant="outline">{filiere}</Badge>}
        {!user.is_active && <Badge variant="destructive">Désactivé</Badge>}
        {user.id === admin.id && <Badge variant="secondary">Vous</Badge>}
      </p>

      <div className="space-y-6">
        <Section title="Identité">
          <div className="space-y-4">
            <UserNameForm user={user} />
            <UserFiliereForm userId={user.id} filiere={filiere} enabled={hasServiceKey()} />
          </div>
        </Section>

        <Section title="Rôle et statut" description={user.id === admin.id ? "Vous ne pouvez pas modifier votre propre rôle." : "Un compte désactivé perd immédiatement son accès."}>
          <UserControls user={user} currentUserId={admin.id} />
        </Section>

        {user.role === "student" && (
          <Section title="Enseignant attribué">
            <TeacherAssignment studentId={user.id} teacherId={teacherId} teachers={teachers} />
            <Button asChild variant="outline" className="mt-3">
              <Link href={`/enseignant/etudiants/${user.id}`}><GraduationCap aria-hidden className="mr-2 h-4 w-4" /> Voir sa progression</Link>
            </Button>
          </Section>
        )}

        {user.role === "teacher" && (
          <Section title="Permissions" description="Un enseignant n'a accès qu'aux fonctions cochées. Ces droits sont vérifiés par la base de données.">
            <PermissionSwitches userId={user.id} permissions={user.permissions} />
          </Section>
        )}

        <Section title="Mot de passe" description="Envoyez un lien par email, ou générez un mot de passe provisoire à lui transmettre vous-même.">
          <div className="space-y-3">
            <PasswordResetButton userId={user.id} />
            <TemporaryPassword userId={user.id} email={user.email} />
          </div>
        </Section>

        {user.id !== admin.id && (
          <Section title="Écrire à cette personne">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline"><Link href={`/messagerie/${user.id}`}><MessageSquare aria-hidden className="mr-2 h-4 w-4" /> Ouvrir la conversation</Link></Button>
              <Button asChild variant="outline"><Link href={`/admin/emails/envoyer?a=${user.id}`} prefetch={false}><Mail aria-hidden className="mr-2 h-4 w-4" /> Envoyer un email</Link></Button>
            </div>
          </Section>
        )}

        <Section title="Notes internes" description="Visibles par l'équipe uniquement, jamais par la personne concernée.">
          <UserNotes userId={user.id} notes={notes} />
        </Section>

        {user.role === "student" && (
          <Section title="Tentatives supplémentaires" description="Accordez à cet étudiant des essais en plus de la limite d'une évaluation.">
            <AttemptGrants userId={user.id} assessments={grants} />
          </Section>
        )}

        {user.id !== admin.id && (
          <Section title="Supprimer le compte" description="Pour répondre à une demande d'effacement. Préférez la désactivation si le compte doit pouvoir revenir.">
            <DeleteUser userId={user.id} email={user.email} />
          </Section>
        )}
      </div>
    </div>
  );
}
