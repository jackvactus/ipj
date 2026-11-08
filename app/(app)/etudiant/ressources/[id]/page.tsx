import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { PdfViewer } from "@/components/course/pdf-viewer";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { Resource } from "@/lib/types";

export const metadata: Metadata = { title: "Lecteur PDF" };

export default async function ResourceViewerPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  const params = await props.params;
  const { page } = await props.searchParams;
  const initialPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  if (!isUuid(params.id)) notFound();
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("resources").select("*").eq("id", params.id).maybeSingle();
  const resource = data as Resource | null;
  if (!resource?.storage_path || resource.kind !== "pdf") notFound();

  const { data: signed } = await supabase.storage.from("resources").createSignedUrl(resource.storage_path, 3600);
  if (!signed?.signedUrl) notFound();

  return (
    <>
      <Link href="/etudiant/ressources" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Toutes les ressources
      </Link>
      <PageHeader title={resource.title} />
      <PdfViewer url={signed.signedUrl} title={resource.title} allowDownload={resource.allow_download} initialPage={initialPage} />
    </>
  );
}
