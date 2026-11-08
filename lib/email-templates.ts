/**
 * Modèles des emails envoyés par Supabase : confirmation, mot de passe, invitation.
 * Ils sont générés par `npm run emails:build` et appliqués depuis l'administration.
 */

const NAME = "Algorithmique et bases de données";

const COLORS = {
  page: "#f1f5f9",
  ink: "#0a2536",
  teal: "#085e90",
  coral: "#e4572e",
  text: "#1c2d35",
  muted: "#5b6b73",
  line: "#dde6ee",
  soft: "#e3f0f8",
};

const FONT = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export type Mail = {
  /** Nom du modèle chez Supabase. */
  key: "confirmation" | "recovery" | "magic_link" | "email_change" | "invite";
  subject: string;
  preheader: string;
  title: string;
  paragraphs: string[];
  button: string;
  steps?: string[];
  note: string;
};

export const MAILS: Mail[] = [
  {
    key: "confirmation",
    subject: `Bienvenue ! Confirmez votre adresse email`,
    preheader: "Un clic suffit pour activer votre compte et commencer votre première leçon.",
    title: "Bienvenue parmi nous !",
    paragraphs: [
      "Vous venez de créer votre compte sur la plateforme <strong>Algorithmique et bases de données</strong>. Il ne reste qu'une étape : confirmer votre adresse email.",
    ],
    button: "Confirmer mon adresse email",
    steps: [
      "Cliquez sur le bouton ci-dessus.",
      "Connectez-vous avec votre adresse email et votre mot de passe.",
      "Commencez votre première leçon, à votre rythme.",
    ],
    note: "Vous n'êtes pas à l'origine de cette inscription ? Ignorez simplement cet email : aucun compte ne sera activé.",
  },
  {
    key: "recovery",
    subject: "Choisissez un nouveau mot de passe",
    preheader: "Cliquez sur le lien pour choisir un nouveau mot de passe.",
    title: "Mot de passe oublié ?",
    paragraphs: [
      "Cela arrive à tout le monde. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.",
      "Votre progression et vos résultats restent bien sûr enregistrés.",
    ],
    button: "Choisir un nouveau mot de passe",
    note: "Vous n'avez rien demandé ? Ignorez cet email : votre mot de passe actuel reste valable.",
  },
  {
    key: "magic_link",
    subject: "Votre lien de connexion",
    preheader: "Connectez-vous en un clic.",
    title: "Votre lien de connexion",
    paragraphs: ["Cliquez sur le bouton ci-dessous pour vous connecter. Ce lien ne fonctionne qu'une seule fois."],
    button: "Me connecter",
    note: "Vous n'avez rien demandé ? Ignorez simplement cet email.",
  },
  {
    key: "email_change",
    subject: "Confirmez votre nouvelle adresse email",
    preheader: "Confirmez le changement de votre adresse email.",
    title: "Changement d'adresse email",
    paragraphs: [
      "Vous avez demandé à remplacer l'adresse <strong>{{ .Email }}</strong> par <strong>{{ .NewEmail }}</strong>. Cliquez sur le bouton pour confirmer.",
    ],
    button: "Confirmer ma nouvelle adresse",
    note: "Vous n'êtes pas à l'origine de cette demande ? Ignorez cet email et changez votre mot de passe par précaution.",
  },
  {
    key: "invite",
    subject: "Vous êtes invité à rejoindre la formation",
    preheader: "Votre compte vous attend : il ne reste qu'à l'activer.",
    title: "Vous êtes invité !",
    paragraphs: [
      "Un compte vient d'être préparé pour vous sur la plateforme <strong>Algorithmique et bases de données</strong>. Cliquez sur le bouton pour l'activer.",
    ],
    button: "Activer mon compte",
    note: "Vous ne vous attendiez pas à cette invitation ? Ignorez simplement cet email.",
  },
];

function stepsBlock(steps: string[]) {
  const rows = steps
    .map(
      (step, index) => `
                <tr>
                  <td width="36" valign="top" style="padding:0 0 10px 0;">
                    <div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:${COLORS.teal};color:#ffffff;font-size:14px;font-weight:700;text-align:center;">${index + 1}</div>
                  </td>
                  <td valign="top" style="padding:2px 0 10px 0;font-size:15px;line-height:22px;color:${COLORS.text};">${step}</td>
                </tr>`,
    )
    .join("");
  return `
            <tr>
              <td style="padding:0 36px 8px 36px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.soft};border-radius:12px;">
                  <tr>
                    <td style="padding:18px 20px 8px 20px;">
                      <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:${COLORS.teal};">Et ensuite ?</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
}

export function renderMail(mail: Mail) {
  const paragraphs = mail.paragraphs
    .map((p) => `<p style="margin:0 0 16px 0;font-size:16px;line-height:26px;color:${COLORS.text};">${p}</p>`)
    .join("\n                ");

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${mail.subject}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.page};font-family:${FONT};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${mail.preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
          <tr>
            <td style="background:${COLORS.ink};border-radius:18px 18px 0 0;padding:26px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="44" height="44" align="center" valign="middle" style="width:44px;height:44px;background:${COLORS.teal};border-radius:12px;color:#ffffff;font-size:24px;font-weight:700;line-height:44px;">i</td>
                  <td style="padding-left:14px;color:#ffffff;font-size:18px;font-weight:700;line-height:24px;">${NAME}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:${COLORS.coral};height:4px;line-height:4px;font-size:4px;">&nbsp;</td>
          </tr>
          <tr>
            <td style="background:#ffffff;border-radius:0 0 18px 18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:36px 36px 8px 36px;">
                    <h1 style="margin:0 0 16px 0;font-size:26px;line-height:32px;font-weight:800;color:${COLORS.ink};">${mail.title}</h1>
                    ${paragraphs}
                  </td>
                </tr>
                <tr>
                  <td align="left" style="padding:4px 36px 26px 36px;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="background:${COLORS.coral};border-radius:12px;">
                          <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:12px;">${mail.button}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>${mail.steps ? stepsBlock(mail.steps) : ""}
                <tr>
                  <td style="padding:18px 36px 32px 36px;">
                    <p style="margin:0 0 12px 0;font-size:14px;line-height:21px;color:${COLORS.muted};">Le bouton ne fonctionne pas ? Copiez ce lien dans la barre d'adresse de votre navigateur :</p>
                    <p style="margin:0 0 18px 0;font-size:13px;line-height:19px;word-break:break-all;"><a href="{{ .ConfirmationURL }}" style="color:${COLORS.teal};">{{ .ConfirmationURL }}</a></p>
                    <p style="margin:0;padding-top:16px;border-top:1px solid ${COLORS.line};font-size:14px;line-height:21px;color:${COLORS.muted};">${mail.note}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 12px 0 12px;font-size:13px;line-height:20px;color:${COLORS.muted};">
              ${NAME} · Algorithmique, langage C et SQL<br>
              Cet email a été envoyé automatiquement : merci de ne pas y répondre.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}
