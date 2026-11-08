import { KeyRound, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { PermissionMatrix, type MatrixTeacher } from "@/components/admin/permission-matrix";
import { EmptyState, PageHeader, Section } from "@/components/app/page-header";
import { requireRole } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { PERMISSION_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Permission } from "@/lib/types";

export const metadata: Metadata = { title: "Permissions" };

type Row = { id: string; email: string; full_name: string; user_permissions: { permission_code: Permission }[] };

export default async function PermissionsPage() {
  await requireRole("admin");
  const teachers: MatrixTeacher[] = rows<Row>(
    await (await createClient()).from("profiles").select("id, email, full_name, user_permissions (permission_code)").eq("role", "teacher").order("full_name"),
  ).map((t) => ({ id: t.id, name: t.full_name || t.email, permissions: t.user_permissions.map((p) => p.permission_code) }));

  return (
    <>
      <PageHeader title="Permissions" description="Ce que chaque enseignant peut faire en plus du suivi de ses étudiants. Ces droits sont vérifiés par la base de données, pas seulement à l'écran." />
      {teachers.length === 0 ? (
        <EmptyState icon={KeyRound} title="Aucun enseignant à configurer">Créez d&apos;abord un compte enseignant.</EmptyState>
      ) : (
        <PermissionMatrix teachers={teachers} />
      )}
      <Section title="Ce que signifie chaque droit" className="mt-6">
        <ul className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(PERMISSION_LABELS) as Permission[]).map((code) => (
            <li key={code} className="flex gap-3">
              <ShieldCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span><span className="block font-bold">{PERMISSION_LABELS[code].label}</span><span className="text-sm text-muted-foreground">{PERMISSION_LABELS[code].description}</span></span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">Un administrateur possède tous ces droits. Un étudiant n&apos;en possède aucun, et rien ne permet de se les attribuer soi-même.</p>
      </Section>
    </>
  );
}
