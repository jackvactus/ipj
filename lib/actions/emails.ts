"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { AUDIENCES, pickAudience, type AudienceKey, type Person } from "@/lib/email-audience";
import { personalize, renderEmail } from "@/lib/email-layout";
import { MAILS, renderMail } from "@/lib/email-templates";
import { unwrap } from "@/lib/errors";
import { createTransport, explainSmtpError, senderOf, type SmtpConfig } from "@/lib/mailer";
import { reportEmailHtml, type ActivityReport } from "@/lib/report";
import { decryptSecret, encryptSecret, hasEmailKey } from "@/lib/secret-box";
import { createClient } from "@/lib/supabase/server";
import type { StudentOverview } from "@/lib/types";

export type EmailResult = { error?: string; success?: string };

const uuid = z.string().uuid();
const email = z.string().trim().toLowerCase().email("Adresse email invalide.").max(200);
const BATCH = 10;

function refresh() {
  revalidatePath("/admin/emails", "layout");
  revalidatePath("/admin/sante");
  revalidatePath("/admin");
}

/** Lit les réglages et déchiffre le mot de passe : il ne quitte jamais le serveur. */
async function loadConfig(): Promise<{ config?: SmtpConfig; error?: string }> {
  const { data } = await (await createClient()).from("email_settings").select("*").maybeSingle();
  if (!data?.host || !data.sender_email) return { error: "Renseignez d'abord le serveur SMTP et l'adresse d'expédition, puis enregistrez." };
  const password = decryptSecret(data.password_encrypted);
  if (data.username && !password) {
    return { error: hasEmailKey() ? "Le mot de passe enregistré n'est plus lisible : saisissez-le de nouveau." : "La variable EMAIL_ENCRYPTION_KEY manque sur le serveur." };
  }
  return {
    config: {
      host: data.host, port: data.port, security: data.security, username: data.username, password,
      senderName: data.sender_name, senderEmail: data.sender_email, replyTo: data.reply_to,
    },
  };
}

const settingsSchema = z.object({
  provider: z.string().max(30),
  host: z.string().trim().min(3, "Indiquez le serveur SMTP.").max(200),
  port: z.number().int().min(1, "Port invalide.").max(65535, "Port invalide."),
  security: z.enum(["starttls", "tls", "none"]),
  username: z.string().trim().max(200),
  password: z.string().max(500),
  sender_name: z.string().trim().max(120),
  sender_email: email,
  reply_to: z.union([z.literal(""), email]),
});

export async function saveSmtpSettings(input: z.infer<typeof settingsSchema>): Promise<EmailResult> {
  await requireRole("admin");
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { password, ...values } = parsed.data;
  if (password && !hasEmailKey()) return { error: "Ajoutez d'abord la variable EMAIL_ENCRYPTION_KEY sur le serveur : le mot de passe ne sera jamais enregistré en clair." };

  const { error } = await (await createClient())
    .from("email_settings")
    .update({
      ...values,
      ...(password ? { password_encrypted: encryptSecret(password) } : {}),
      // Un réglage modifié doit être testé de nouveau.
      last_test_at: null, last_test_ok: null, last_test_error: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) return { error: "L'enregistrement a échoué." };
  refresh();
  return { success: "Réglages enregistrés. Testez maintenant la connexion." };
}

async function recordTest(ok: boolean, message: string | null) {
  await (await createClient())
    .from("email_settings")
    .update({ last_test_at: new Date().toISOString(), last_test_ok: ok, last_test_error: message })
    .eq("id", true);
  refresh();
}

export async function testSmtpConnection(): Promise<EmailResult> {
  await requireRole("admin");
  const { config, error } = await loadConfig();
  if (!config) return { error };
  try {
    await createTransport(config).verify();
    await recordTest(true, null);
    return { success: "Connexion réussie : le serveur accepte vos identifiants." };
  } catch (cause) {
    const message = explainSmtpError(cause);
    await recordTest(false, message);
    return { error: message };
  }
}

export async function sendTestEmail(to: string): Promise<EmailResult> {
  const admin = await requireRole("admin");
  const address = email.safeParse(to);
  if (!address.success) return { error: address.error.issues[0].message };
  const { config, error } = await loadConfig();
  if (!config) return { error };

  const subject = "Email de test de la plateforme";
  const supabase = await createClient();
  const log = { kind: "test", recipient: address.data, recipient_name: admin.full_name, subject };
  try {
    await createTransport(config).sendMail({
      from: senderOf(config),
      to: address.data,
      replyTo: config.replyTo || undefined,
      subject,
      text: "Vos réglages SMTP fonctionnent.",
      html: renderEmail({ subject, body: "Bonne nouvelle : vos réglages SMTP fonctionnent. La plateforme peut envoyer des emails.", footer: "Message envoyé depuis l'administration de la plateforme." }),
    });
    await supabase.from("email_logs").insert({ ...log, status: "sent", sent_at: new Date().toISOString() });
    await recordTest(true, null);
    return { success: `Email envoyé à ${address.data}. Vérifiez la boîte de réception et les indésirables.` };
  } catch (cause) {
    const message = explainSmtpError(cause);
    await supabase.from("email_logs").insert({ ...log, status: "failed", error: message });
    await recordTest(false, message);
    return { error: message };
  }
}

/**
 * Transmet le serveur SMTP et les modèles à Supabase, qui envoie les emails
 * d'inscription et de mot de passe. Le jeton sert une fois et n'est jamais enregistré.
 */
export async function applyToSupabase(token: string): Promise<EmailResult> {
  await requireRole("admin");
  const accessToken = token.trim() || process.env.SUPABASE_ACCESS_TOKEN;
  if (!accessToken) return { error: "Collez votre jeton personnel Supabase." };
  const ref = process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  if (!ref) return { error: "L'adresse du projet Supabase n'est pas reconnue." };
  const { config, error } = await loadConfig();
  if (!config) return { error };

  const body: Record<string, string | boolean> = {
    external_email_enabled: true,
    smtp_admin_email: config.senderEmail,
    smtp_host: config.host,
    smtp_port: String(config.port),
    smtp_user: config.username,
    smtp_pass: config.password ?? "",
    smtp_sender_name: config.senderName,
  };
  for (const mail of MAILS) {
    body[`mailer_subjects_${mail.key}`] = mail.subject;
    body[`mailer_templates_${mail.key}_content`] = renderMail(mail);
  }

  try {
    const response = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 401 || response.status === 403) return { error: "Supabase a refusé ce jeton. Vérifiez qu'il est complet et qu'il donne accès au projet." };
    if (!response.ok) return { error: `Supabase a refusé la mise à jour (code ${response.status}).` };
  } catch {
    return { error: "Supabase n'a pas pu être joint. Réessayez dans un instant." };
  }
  await (await createClient()).from("email_settings").update({ auth_applied_at: new Date().toISOString() }).eq("id", true);
  refresh();
  return { success: "C'est fait : les emails d'inscription et de mot de passe passent par votre serveur, avec les modèles de la plateforme." };
}

/* Campagnes */

async function audiencePeople(key: AudienceKey) {
  const supabase = await createClient();
  const [{ data: people }, overview] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, is_active, email_optout"),
    supabase.rpc("student_overview"),
  ]);
  const { students } = unwrap(overview) as StudentOverview;
  return pickAudience(key, (people ?? []) as Person[], students);
}

const campaignSchema = z.object({
  subject: z.string().trim().min(3, "L'objet est trop court.").max(200),
  body: z.string().trim().min(3, "Le message est trop court.").max(20_000),
  audience: z.string().max(80),
});

/** Prépare l'envoi : chaque destinataire devient une ligne à traiter dans le journal. */
export async function createCampaign(input: z.infer<typeof campaignSchema>): Promise<EmailResult & { id?: string; total?: number }> {
  const admin = await requireRole("admin");
  const parsed = campaignSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error: configError } = await loadConfig();
  if (configError) return { error: configError };

  const supabase = await createClient();
  let recipients: Pick<Person, "id" | "email" | "full_name">[];
  const single = parsed.data.audience.startsWith("user:") ? parsed.data.audience.slice(5) : null;
  if (single) {
    if (!uuid.safeParse(single).success) return { error: "Requête invalide." };
    const { data } = await supabase.from("profiles").select("id, email, full_name").eq("id", single).maybeSingle();
    recipients = data ? [data] : [];
  } else {
    if (!(parsed.data.audience in AUDIENCES)) return { error: "Requête invalide." };
    recipients = await audiencePeople(parsed.data.audience as AudienceKey);
  }
  if (recipients.length === 0) return { error: "Aucun destinataire pour ce choix." };

  const { data: campaign, error } = await supabase
    .from("email_campaigns")
    .insert({ ...parsed.data, created_by: admin.id })
    .select("id")
    .single();
  if (error || !campaign) return { error: "La préparation de l'envoi a échoué." };

  const { error: queueError } = await supabase.from("email_logs").insert(
    recipients.map((person) => ({
      campaign_id: campaign.id,
      kind: "campaign",
      recipient: person.email,
      recipient_id: person.id,
      recipient_name: person.full_name,
      subject: parsed.data.subject,
    })),
  );
  if (queueError) return { error: "La préparation de l'envoi a échoué." };
  return { id: campaign.id as string, total: recipients.length };
}

/** Envoie par petits lots : une campagne ne dépasse jamais le temps d'exécution du serveur. */
export async function sendCampaignBatch(id: string): Promise<EmailResult & { sent?: number; failed?: number; remaining?: number }> {
  await requireRole("admin");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { config, error } = await loadConfig();
  if (!config) return { error };

  const supabase = await createClient();
  const [{ data: campaign }, { data: batch }] = await Promise.all([
    supabase.from("email_campaigns").select("subject, body").eq("id", id).maybeSingle(),
    supabase.from("email_logs").select("id, recipient, recipient_name").eq("campaign_id", id).eq("status", "pending").limit(BATCH),
  ]);
  if (!campaign) return { error: "Envoi introuvable." };

  const transport = createTransport(config);
  let sent = 0;
  let failed = 0;
  for (const row of batch ?? []) {
    const person = { name: row.recipient_name as string, email: row.recipient as string };
    const subject = personalize(campaign.subject, person);
    const body = personalize(campaign.body, person);
    try {
      await transport.sendMail({
        from: senderOf(config),
        to: person.email,
        replyTo: config.replyTo || undefined,
        subject,
        text: body,
        html: renderEmail({ subject, body }),
      });
      await supabase.from("email_logs").update({ status: "sent", sent_at: new Date().toISOString(), error: null }).eq("id", row.id);
      sent += 1;
    } catch (cause) {
      await supabase.from("email_logs").update({ status: "failed", error: explainSmtpError(cause) }).eq("id", row.id);
      failed += 1;
    }
  }
  transport.close();

  const { count } = await supabase.from("email_logs").select("id", { count: "exact", head: true }).eq("campaign_id", id).eq("status", "pending");
  const remaining = count ?? 0;
  if (remaining === 0) {
    await supabase.from("email_campaigns").update({ finished_at: new Date().toISOString() }).eq("id", id);
    refresh();
  }
  return { sent, failed, remaining };
}

/** Remet en file les envois échoués d'une campagne. */
export async function retryCampaign(id: string): Promise<EmailResult & { total?: number }> {
  await requireRole("admin");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { data, error } = await (await createClient())
    .from("email_logs")
    .update({ status: "pending", error: null })
    .eq("campaign_id", id)
    .eq("status", "failed")
    .select("id");
  if (error) return { error: "L'opération a échoué." };
  return { total: data?.length ?? 0 };
}

/* Rapports */

export async function sendActivityReport(days: number, to: string): Promise<EmailResult> {
  await requireRole("admin");
  const address = email.safeParse(to);
  const period = z.number().int().min(1).max(365).safeParse(days);
  if (!address.success) return { error: address.error.issues[0].message };
  if (!period.success) return { error: "Requête invalide." };
  const { config, error } = await loadConfig();
  if (!config) return { error };

  const supabase = await createClient();
  const report = unwrap(await supabase.rpc("admin_activity_report", { p_days: period.data })) as ActivityReport;
  const subject = `Rapport d'activité des ${report.days} derniers jours`;
  const log = { kind: "report", recipient: address.data, subject };
  try {
    await createTransport(config).sendMail({
      from: senderOf(config),
      to: address.data,
      subject,
      text: "Votre rapport d'activité est disponible dans cet email, au format HTML.",
      html: renderEmail({ subject, html: reportEmailHtml(report), footer: "Rapport envoyé depuis l'administration de la plateforme." }),
    });
    await supabase.from("email_logs").insert({ ...log, status: "sent", sent_at: new Date().toISOString() });
    return { success: `Rapport envoyé à ${address.data}.` };
  } catch (cause) {
    const message = explainSmtpError(cause);
    await supabase.from("email_logs").insert({ ...log, status: "failed", error: message });
    return { error: message };
  }
}
