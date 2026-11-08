import nodemailer from "nodemailer";
import type { SmtpSecurity } from "@/lib/email-providers";

export type SmtpConfig = {
  host: string;
  port: number;
  security: SmtpSecurity;
  username: string;
  password: string | null;
  senderName: string;
  senderEmail: string;
  replyTo: string;
};

export function createTransport(config: SmtpConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.security === "tls",
    requireTLS: config.security === "starttls",
    ignoreTLS: config.security === "none",
    auth: config.username && config.password ? { user: config.username, pass: config.password } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

export const senderOf = (config: SmtpConfig) => (config.senderName ? { name: config.senderName, address: config.senderEmail } : config.senderEmail);

/** Traduit une erreur SMTP en conseil compréhensible. */
export function explainSmtpError(error: unknown) {
  const { code, responseCode, message } = (error ?? {}) as { code?: string; responseCode?: number; message?: string };
  const text = String(message ?? "");
  if (code === "EAUTH" || responseCode === 535 || responseCode === 534) return "Identifiant ou mot de passe refusé par le serveur. Vérifiez-les, et utilisez une clé SMTP ou un mot de passe d'application si votre service l'exige.";
  if (code === "EDNS" || /ENOTFOUND|EAI_AGAIN/.test(text)) return "Ce serveur est introuvable. Vérifiez l'adresse du serveur SMTP.";
  if (code === "ETIMEDOUT" || /timeout/i.test(text)) return "Le serveur ne répond pas. Vérifiez l'adresse et le port.";
  if (code === "ECONNECTION" || code === "ESOCKET" || /ECONNREFUSED|ECONNRESET/.test(text)) return "Connexion impossible. Vérifiez le port et le type de sécurité : 587 avec STARTTLS, ou 465 avec TLS direct.";
  if (code === "ETLS" || /certificate|SSL|TLS/i.test(text)) return "La connexion sécurisée a échoué. Vérifiez le port et le type de sécurité.";
  if (code === "EENVELOPE" || responseCode === 550 || responseCode === 553) return "Adresse refusée par le serveur. Vérifiez que l'adresse d'expédition est autorisée par votre service.";
  return "L'envoi a échoué. Vérifiez vos réglages, ou contactez votre service d'envoi.";
}
