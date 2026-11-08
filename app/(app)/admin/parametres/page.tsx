import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/app/page-header";
import { requireRole } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requireRole("admin");
  return (
    <div className="max-w-3xl">
      <PageHeader title="Paramètres" description="Ces informations alimentent les mentions légales et la page de confidentialité, sans toucher au code." />
      <SettingsForm settings={await getSiteSettings()} />
    </div>
  );
}
