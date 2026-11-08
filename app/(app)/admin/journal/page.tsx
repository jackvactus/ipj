import { Download, ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Journal" };

const PAGE_SIZE = 50;

const ACTIONS: Record<string, string> = {
  "content.insert": "Création de contenu",
  "content.update": "Modification de contenu",
  "content.delete": "Suppression de contenu",
  "user.update": "Modification d'un compte",
  "assignment.create": "Attribution d'un étudiant",
  "assignment.delete": "Retrait d'un étudiant",
  "attempt.submit": "Évaluation soumise",
  "permission.create": "Permission accordée",
  "permission.delete": "Permission retirée",
  "user.create": "Création d'un compte",
  "user.password": "Mot de passe modifié",
  "user.delete": "Suppression d'un compte",
  "settings.update": "Réglages du site",
  "certificate.revoke": "Attestation révoquée",
  "certificate.restore": "Attestation rétablie",
  "attempt.grant": "Tentatives accordées",
};

const ENTITIES: Record<string, string> = {
  formations: "Formation", modules: "Module", chapters: "Chapitre", lessons: "Leçon", assessments: "Évaluation",
  questions: "Question", resources: "Ressource", profiles: "Compte", teacher_students: "Affectation", attempts: "Tentative", user_permissions: "Permission",
  announcements: "Annonce", site_settings: "Réglages", certificates: "Attestation", attempt_grants: "Tentatives",
};

type Log = {
  id: number;
  action: string;
  entity: string;
  details: Record<string, unknown>;
  created_at: string;
  profiles: { email: string } | null;
};

function describe(log: Log) {
  const d = log.details;
  const permission = typeof d.permission === "string" ? ` (${d.permission})` : "";
  return String(d.title ?? d.prompt ?? d.email ?? d.assessment ?? "") + permission;
}

export default async function AuditPage(props: { searchParams: Promise<{ page?: string; action?: string; element?: string }> }) {
  const searchParams = await props.searchParams;
  await requireRole("admin");
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const action = Object.keys(ACTIONS).find((a) => a === searchParams.action);
  const element = Object.keys(ENTITIES).find((e) => e === searchParams.element);
  let query = (await createClient()).from("audit_logs")
    .select("id, action, entity, details, created_at, profiles (email)", { count: "exact" })
    .order("created_at", { ascending: false });
  if (action) query = query.eq("action", action);
  if (element) query = query.eq("entity", element);
  const { data, count } = await query.range(from, from + PAGE_SIZE - 1);
  const logs = (data ?? []) as unknown as Log[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const pageLink = (p: number) => `/admin/journal?${new URLSearchParams({ ...(action && { action }), ...(element && { element }), page: String(p) })}`;

  return (
    <>
      <PageHeader
        title="Journal des opérations"
        description="Toutes les opérations importantes, dans l'ordre chronologique."
        actions={<Button asChild variant="outline"><a href="/api/admin/export?type=journal"><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter</a></Button>}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <select name="action" defaultValue={action ?? ""} aria-label="Filtrer par opération" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Toutes les opérations</option>
          {Object.entries(ACTIONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select name="element" defaultValue={element ?? ""} aria-label="Filtrer par élément" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Tous les éléments</option>
          {Object.entries(ENTITIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>
      {logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="Aucune opération enregistrée" />
      ) : (
        <div className="overflow-x-auto surface">
          <Table className="min-w-[44rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Auteur</TableHead>
                <TableHead>Opération</TableHead>
                <TableHead>Élément</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap">{formatDateTime(log.created_at)}</TableCell>
                  <TableCell>{log.profiles?.email ?? "Système"}</TableCell>
                  <TableCell>{ACTIONS[log.action] ?? log.action}</TableCell>
                  <TableCell>
                    <span className="font-bold">{ENTITIES[log.entity] ?? log.entity}</span> {describe(log)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
          {page > 1 ? <Button asChild variant="outline"><Link href={pageLink(page - 1)}>Précédent</Link></Button> : <span />}
          <span className="text-sm text-muted-foreground">Page {page} sur {pages}</span>
          {page < pages ? <Button asChild variant="outline"><Link href={pageLink(page + 1)}>Suivant</Link></Button> : <span />}
        </nav>
      )}
    </>
  );
}
