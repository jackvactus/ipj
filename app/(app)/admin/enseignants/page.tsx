import { GraduationCap, KeyRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TeacherStudents } from "@/components/admin/teacher-students";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { CreateUserDialog } from "@/components/app/user-controls";
import { UserAvatar } from "@/components/app/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { PERMISSION_LABELS, plural } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Permission, Profile } from "@/lib/types";

export const metadata: Metadata = { title: "Enseignants" };

type Teacher = Pick<Profile, "id" | "email" | "full_name" | "is_active"> & { user_permissions: { permission_code: Permission }[] };
type Student = Pick<Profile, "id" | "email" | "full_name">;

export default async function TeachersPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [teacherRows, studentRows, linkRows] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, is_active, user_permissions (permission_code)").eq("role", "teacher").order("full_name"),
    supabase.from("profiles").select("id, email, full_name").eq("role", "student").eq("is_active", true).order("full_name").limit(1000),
    supabase.from("teacher_students").select("teacher_id, student_id"),
  ]);
  const teachers = rows<Teacher>(teacherRows);
  const students = rows<Student>(studentRows);
  const links = rows<{ teacher_id: string; student_id: string }>(linkRows);
  const owners = new Map(links.map((l) => [l.student_id, l.teacher_id]));

  return (
    <>
      <PageHeader
        title="Enseignants"
        description={`${plural(teachers.length, "enseignant")}, ${plural(students.length, "étudiant actif", "étudiants actifs")}, ${plural(students.length - owners.size, "sans enseignant", "sans enseignant")}.`}
        actions={<CreateUserDialog defaultRole="teacher" label="Ajouter un enseignant" />}
      />
      {teachers.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Aucun enseignant pour le moment">Ajoutez un compte enseignant, ou changez le rôle d&apos;un utilisateur existant.</EmptyState>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {teachers.map((teacher, index) => {
            const own = links.filter((l) => l.teacher_id === teacher.id).map((l) => l.student_id);
            return (
              <li key={teacher.id} className="stagger surface surface-hover p-5" style={{ "--i": index } as React.CSSProperties}>
                <div className="flex items-center gap-3">
                  <UserAvatar name={teacher.full_name || teacher.email} url={null} className="h-12 w-12" />
                  <div className="min-w-0 flex-1">
                    <Link prefetch={false} href={`/admin/utilisateurs/${teacher.id}`} className="block truncate font-bold hover:underline">{teacher.full_name || "Sans nom"}</Link>
                    <p className="truncate text-sm text-muted-foreground">{teacher.email}</p>
                  </div>
                  {!teacher.is_active && <Badge variant="destructive">Désactivé</Badge>}
                </div>
                <p className="mt-3 text-sm"><strong>{plural(own.length, "étudiant attribué", "étudiants attribués")}</strong></p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {teacher.user_permissions.map((p) => <li key={p.permission_code}><Badge variant="secondary">{PERMISSION_LABELS[p.permission_code]?.label ?? p.permission_code}</Badge></li>)}
                  {teacher.user_permissions.length === 0 && <li className="text-sm text-muted-foreground">Aucune permission particulière</li>}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  <TeacherStudents teacher={{ id: teacher.id, name: teacher.full_name || teacher.email }} students={students} assigned={own} owners={Object.fromEntries(owners)} />
                  <Button asChild variant="outline" size="sm"><Link prefetch={false} href="/admin/permissions"><KeyRound aria-hidden className="mr-1.5 h-4 w-4" /> Permissions</Link></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
