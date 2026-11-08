import type { Metadata } from "next";
import { EmailComposer, type AudienceOption } from "@/components/admin/email-composer";
import { requireRole } from "@/lib/auth";
import { AUDIENCES, pickAudience, type AudienceKey, type Person } from "@/lib/email-audience";
import { isUuid, unwrap } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { StudentOverview } from "@/lib/types";

export const metadata: Metadata = { title: "Envoyer un email" };
export const dynamic = "force-dynamic";

export default async function SendEmailPage(props: { searchParams: Promise<{ a?: string; annonce?: string }> }) {
  const { a: userId, annonce } = await props.searchParams;
  await requireRole("admin");
  const supabase = await createClient();
  const [{ data: people }, overview, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, is_active, email_optout"),
    supabase.rpc("student_overview"),
    supabase.from("email_settings").select("host, sender_email").maybeSingle(),
  ]);
  const { students } = unwrap(overview) as StudentOverview;
  const list = (people ?? []) as Person[];

  const options: AudienceOption[] = (Object.keys(AUDIENCES) as AudienceKey[]).map((key) => ({
    key, ...AUDIENCES[key], count: pickAudience(key, list, students).length,
  }));

  let initialAudience = "students";
  if (userId && isUuid(userId)) {
    const person = list.find((p) => p.id === userId);
    if (person) {
      initialAudience = `user:${person.id}`;
      options.unshift({ key: initialAudience, label: person.full_name || person.email, hint: person.email, count: 1 });
    }
  }

  let subject = "";
  let body = "";
  if (annonce && isUuid(annonce)) {
    const { data } = await supabase.from("announcements").select("title, body").eq("id", annonce).maybeSingle();
    if (data) {
      subject = data.title;
      body = `Bonjour {{prenom}},\n\n${data.body}`;
    }
  }

  return (
    <EmailComposer
      audiences={options}
      initialAudience={initialAudience}
      initialSubject={subject}
      initialBody={body}
      ready={!!settings?.host && !!settings.sender_email}
    />
  );
}
