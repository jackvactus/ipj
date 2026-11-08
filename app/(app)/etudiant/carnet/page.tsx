import type { Metadata } from "next";
import { Notebook } from "@/components/student/notebook";
import { PageBanner } from "@/components/student/page-banner";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Carnet de notes" };

export default async function NotebookPage() {
  const profile = await requireUser();
  return (
    <>
      <PageBanner
        eyebrow="Mes outils"
        title="Mon carnet de notes"
        description="Gardez vos astuces, vos raccourcis et vos questions au même endroit."
        photo="bureau-lumiere"
      />
      <Notebook userId={profile.id} />
    </>
  );
}
