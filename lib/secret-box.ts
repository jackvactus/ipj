import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Chiffrement des secrets enregistrés en base (AES-256-GCM). La clé vit dans une
 * variable d'environnement du serveur : la base seule ne permet pas de les relire.
 * À n'importer que depuis du code serveur.
 */
const FORMAT = "v1";

const bytes = (base64: string) => new Uint8Array(Buffer.from(base64, "base64"));
const text = (value: Uint8Array) => Buffer.from(value).toString("base64");

function readKey(value: string | undefined) {
  if (!value) return null;
  const key = bytes(value);
  return key.length === 32 ? key : null;
}

export const hasEmailKey = () => readKey(process.env.EMAIL_ENCRYPTION_KEY) !== null;

export function encryptSecret(secret: string, base64Key = process.env.EMAIL_ENCRYPTION_KEY) {
  const key = readKey(base64Key);
  if (!key) throw new Error("EMAIL_ENCRYPTION_KEY est absente ou invalide.");
  const iv = new Uint8Array(randomBytes(12));
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = cipher.update(secret, "utf8", "base64") + cipher.final("base64");
  return [FORMAT, text(iv), text(new Uint8Array(cipher.getAuthTag())), data].join(".");
}

/** Renvoie null si la clé a changé ou si la valeur a été altérée. */
export function decryptSecret(stored: string | null | undefined, base64Key = process.env.EMAIL_ENCRYPTION_KEY) {
  const key = readKey(base64Key);
  if (!key || !stored) return null;
  const [format, iv, tag, data] = stored.split(".");
  if (format !== FORMAT || !iv || !tag || !data) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, bytes(iv));
    decipher.setAuthTag(bytes(tag));
    return decipher.update(data, "base64", "utf8") + decipher.final("utf8");
  } catch {
    return null;
  }
}
