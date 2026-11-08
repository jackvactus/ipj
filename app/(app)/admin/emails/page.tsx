import type { Metadata } from "next";
import { SmtpPanel, type SmtpView } from "@/components/admin/smtp-panel";
import { requireRole } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { hasEmailKey } from "@/lib/secret-box";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Emails et SMTP" };
export const dynamic = "force-dynamic";

type Row = Omit<SmtpView, "has_password"> & { password_encrypted: string | null };

export default async function EmailSettingsPage() {
  const admin = await requireRole("admin");
  const row = unwrap(await (await createClient()).from("email_settings").select("*").single()) as Row;
  // Le mot de passe chiffré reste ici : seul le fait qu'il existe part vers le navigateur.
  const { password_encrypted: password, ...settings } = row;
  return <SmtpPanel settings={{ ...settings, has_password: !!password }} hasKey={hasEmailKey()} adminEmail={admin.email} />;
}
