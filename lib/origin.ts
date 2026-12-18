import "server-only";
import { headers } from "next/headers";
import { SITE } from "@/lib/site";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * Adresse publique de la requête en cours, pour les liens envoyés par e-mail.
 * Ordre : en-tête Origin du navigateur, puis hôte transmis par l'hébergeur
 * (x-forwarded-host), puis l'adresse configurée. Ainsi un lien créé depuis le
 * site en ligne ne renvoie jamais vers localhost.
 */
export async function requestOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin && /^https?:\/\//.test(origin)) return origin.replace(/\/$/, "");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) {
    const proto = h.get("x-forwarded-proto") ?? (LOCAL.test(host) ? "http" : "https");
    return `${proto.split(",")[0]}://${host.split(",")[0].trim()}`;
  }
  return SITE.url;
}
