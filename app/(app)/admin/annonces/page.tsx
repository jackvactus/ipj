import type { Metadata } from "next";
import { AnnouncementManager, type Announcement } from "@/components/admin/announcement-manager";
import { PageHeader } from "@/components/app/page-header";
import { requirePermission } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Gérer les annonces" };

export default async function AnnouncementsAdminPage() {
  await requirePermission("announcements.manage");
  const announcements = rows<Announcement>(
    await (await createClient()).from("announcements").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }),
  );
  return (
    <>
      <PageHeader title="Gérer les annonces" description="Une information pour tous, pour les étudiants ou pour l'équipe, immédiatement ou à une date choisie." />
      <AnnouncementManager announcements={announcements} />
    </>
  );
}
