import "server-only";
import { randomBytes } from "node:crypto";

/** Mot de passe provisoire, sans caractères ambigus (0, O, l, 1) pour le recopier sans erreur. */
export function generatePassword() {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const body = Array.from(randomBytes(15), (b) => alphabet[b % alphabet.length]).join("");
  return `${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10)}!`;
}
