import { ArrowLeft, History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VersionList, type LessonVersion } from "@/components/admin/version-list";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { requirePermission } from "@/lib/auth";
import { isUuid, rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Historique de la leçon" };

export default async function LessonHistoryPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  if (!isUuid(id)) notFound();
  await requirePermission("content.manage");
  const supabase = await createClient();
  const [{ data: lesson }, versionRows] = await Promise.all([
    supabase.from("lessons").select("title, body").eq("id", id).maybeSingle(),
    supabase
      .from("lesson_versions")
      .select("id, title, body, created_at, profiles!lesson_versions_saved_by_fkey (full_name, email)")
      .eq("lesson_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!lesson) notFound();
  const versions = rows<LessonVersion>(versionRows);

  return (
    <div className="max-w-3xl">
      <Link href={`/admin/contenus/lecon/${id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Retour à la leçon
      </Link>
      <PageHeader title="Historique de la leçon" description={`${lesson.title} : les 20 dernières versions sont conservées.`} />
      {versions.length === 0 ? (
        <EmptyState icon={History} title="Aucune version antérieure">L&apos;historique se remplit à chaque modification du texte.</EmptyState>
      ) : (
        <VersionList versions={versions} currentLength={lesson.body.length} />
      )}
    </div>
  );
}
