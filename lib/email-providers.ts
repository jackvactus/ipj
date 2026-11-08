export type SmtpSecurity = "starttls" | "tls" | "none";

export type SmtpProvider = {
  id: string;
  label: string;
  host: string;
  port: number;
  security: SmtpSecurity;
  username: string;
  usernameHint: string;
  passwordHint: string;
  guide: string;
  url?: string;
};

/** Réglages connus des services d'envoi les plus courants. */
export const SMTP_PROVIDERS: SmtpProvider[] = [
  {
    id: "brevo", label: "Brevo", host: "smtp-relay.brevo.com", port: 587, security: "starttls", username: "",
    usernameHint: "L'identifiant SMTP indiqué par Brevo",
    passwordHint: "Une clé SMTP créée dans Brevo",
    guide: "Dans Brevo, ouvrez la page SMTP et API, créez une clé SMTP, puis déclarez votre adresse d'expédition.",
    url: "https://app.brevo.com/settings/keys/smtp",
  },
  {
    id: "resend", label: "Resend", host: "smtp.resend.com", port: 465, security: "tls", username: "resend",
    usernameHint: "Le mot « resend »",
    passwordHint: "Votre clé API Resend",
    guide: "Créez une clé API dans Resend et vérifiez votre domaine : l'adresse d'expédition doit en faire partie.",
    url: "https://resend.com/api-keys",
  },
  {
    id: "gmail", label: "Gmail", host: "smtp.gmail.com", port: 587, security: "starttls", username: "",
    usernameHint: "Votre adresse Gmail complète",
    passwordHint: "Un mot de passe d'application, pas votre mot de passe habituel",
    guide: "Activez la validation en deux étapes de votre compte Google, puis créez un mot de passe d'application.",
    url: "https://myaccount.google.com/apppasswords",
  },
  {
    id: "sendgrid", label: "SendGrid", host: "smtp.sendgrid.net", port: 587, security: "starttls", username: "apikey",
    usernameHint: "Le mot « apikey »",
    passwordHint: "Votre clé API SendGrid",
    guide: "Créez une clé API dans SendGrid et vérifiez votre adresse d'expédition.",
    url: "https://app.sendgrid.com/settings/api_keys",
  },
  {
    id: "mailgun", label: "Mailgun", host: "smtp.mailgun.org", port: 587, security: "starttls", username: "",
    usernameHint: "L'identifiant SMTP de votre domaine Mailgun",
    passwordHint: "Le mot de passe SMTP de ce domaine",
    guide: "Dans Mailgun, ouvrez les réglages de votre domaine pour retrouver ses identifiants SMTP.",
  },
  {
    id: "ovh", label: "OVH", host: "ssl0.ovh.net", port: 465, security: "tls", username: "",
    usernameHint: "Votre adresse email complète",
    passwordHint: "Le mot de passe de cette boîte",
    guide: "Utilisez une boîte email créée chez OVH, avec l'adresse complète comme identifiant.",
  },
  {
    id: "other", label: "Autre", host: "", port: 587, security: "starttls", username: "",
    usernameHint: "Fourni par votre service d'envoi",
    passwordHint: "Fourni par votre service d'envoi",
    guide: "Renseignez les informations données par votre hébergeur ou votre service d'envoi.",
  },
];

export const SECURITY_LABELS: Record<SmtpSecurity, string> = {
  starttls: "STARTTLS (port 587 en général)",
  tls: "TLS direct (port 465 en général)",
  none: "Aucun chiffrement (déconseillé)",
};
