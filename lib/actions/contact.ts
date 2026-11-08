"use server";

import { z } from "zod";
import type { FormState } from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom.").max(120),
  email: z.string().trim().email("Adresse email invalide.").max(200),
  subject: z.string().trim().min(2, "Indiquez un objet.").max(200),
  message: z.string().trim().min(10, "Votre message est trop court.").max(5000),
});

export async function sendContactMessage(_: FormState, formData: FormData): Promise<FormState> {
  // Champ invisible : seul un robot le remplit. On répond comme si tout allait bien.
  if (formData.get("website")) return { success: "Votre message a bien été envoyé." };

  const entries = Object.fromEntries(formData);
  const values = {
    name: String(entries.name ?? ""),
    email: String(entries.email ?? ""),
    subject: String(entries.subject ?? ""),
    message: String(entries.message ?? ""),
  };
  const parsed = schema.safeParse(entries);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const { error } = await (await createClient()).from("contact_messages").insert(parsed.data);
  if (error) return { error: "Votre message n'a pas pu être envoyé. Veuillez réessayer.", values };
  return { success: "Votre message a bien été envoyé. Nous vous répondrons dès que possible." };
}
