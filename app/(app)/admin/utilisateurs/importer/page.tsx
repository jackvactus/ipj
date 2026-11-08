import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { UserImport } from "@/components/admin/user-import";
import { PageHeader } from "@/components/app/page-header";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Importer des comptes" };

export default async function ImportUsersPage() {
  await requireRole("admin");
  return (
    <div className="max-w-3xl">
      <Link href="/admin/utilisateurs" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Tous les utilisateurs
      </Link>
      <PageHeader title="Importer des comptes" description="Créez d'un coup les comptes d'une promotion ou d'une équipe. Chaque compte reçoit un mot de passe provisoire." />
      <UserImport />
    </div>
  );
}
