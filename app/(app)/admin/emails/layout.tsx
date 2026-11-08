import { EmailTabs } from "@/components/admin/email-tabs";
import { PageHeader } from "@/components/app/page-header";
import { requireRole } from "@/lib/auth";

export default async function EmailsLayout({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  return (
    <>
      <PageHeader title="Emails et SMTP" description="Votre serveur d'envoi, vos messages groupés et le suivi de tout ce qui part de la plateforme." />
      <EmailTabs />
      {children}
    </>
  );
}
