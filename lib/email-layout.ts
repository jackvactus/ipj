import { SCHOOL, schoolAddress } from "@/lib/school";

const COLORS = { page: "#f1f5f9", ink: "#0a2536", blue: "#085e90", text: "#1c2d35", muted: "#5b6b73", line: "#dde6ee" };
const FONT = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export type Recipient = { name: string; email: string };

/** Remplace {{prenom}} et {{nom}}. Sans nom connu, la formule reste naturelle. */
export function personalize(text: string, recipient: Recipient) {
  const name = recipient.name.trim();
  const first = name.split(/\s+/)[0] ?? "";
  return text
    .replace(/\s*\{\{\s*prenom\s*\}\}/gi, first ? ` ${first}` : "")
    .replace(/\s*\{\{\s*nom\s*\}\}/gi, name ? ` ${name}` : "")
    .trim();
}

function paragraphs(text: string) {
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p style="margin:0 0 16px 0;font-size:16px;line-height:25px;color:${COLORS.text};">${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** Habillage des emails envoyés par la plateforme. Le texte est toujours échappé. */
export function renderEmail({ subject, body, html, footer }: { subject: string; body?: string; html?: string; footer?: string }) {
  return `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${COLORS.page};font-family:${FONT};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page};">
    <tr><td align="center" style="padding:28px 14px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
        <tr><td style="background:${COLORS.ink};border-radius:16px 16px 0 0;padding:22px 30px;color:#ffffff;">
          <div style="font-size:18px;font-weight:700;line-height:24px;">${escapeHtml(SCHOOL.name)}</div>
          <div style="font-size:13px;line-height:20px;color:#cfe6f4;">${escapeHtml(SCHOOL.motto)}</div>
        </td></tr>
        <tr><td style="background:#ffffff;padding:30px;">
          <h1 style="margin:0 0 18px 0;font-size:22px;line-height:29px;color:${COLORS.blue};">${escapeHtml(subject)}</h1>
          ${html ?? paragraphs(body ?? "")}
        </td></tr>
        <tr><td style="background:#ffffff;border-top:1px solid ${COLORS.line};border-radius:0 0 16px 16px;padding:18px 30px;font-size:12px;line-height:18px;color:${COLORS.muted};">
          ${escapeHtml(footer ?? "Vous recevez ce message car vous êtes inscrit à la plateforme Algorithmique et bases de données.")}<br>
          ${escapeHtml(schoolAddress())}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
