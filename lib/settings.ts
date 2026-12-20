import "server-only";
import { cache } from "react";
import { SITE } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type SiteSettings = {
  organization: string;
  address: string;
  contact_email: string;
  director: string;
  phone?: string;
  logo_path: string | null;
  registrations_open: boolean;
  notice: string;
};

/** Valeurs de secours : le site reste utilisable tant que les réglages sont illisibles. */
const FALLBACK: SiteSettings = {
  organization: SITE.organization,
  address: "",
  contact_email: "",
  director: "",
  logo_path: null,
  registrations_open: true,
  notice: "",
};

/** Réglages modifiables depuis l'administration, lus une seule fois par requête. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const { data } = await (await createClient())
    .from("site_settings")
    .select("*")
    .maybeSingle();
  return (data as SiteSettings | null) ?? FALLBACK;
});

/** Les mentions légales obligatoires restent signalées tant qu'elles ne sont pas renseignées. */
export function publisherOf(settings: SiteSettings) {
  return {
    name: settings.organization || SITE.publisher.name,
    address: settings.address || SITE.publisher.address,
    email: settings.contact_email || SITE.publisher.email,
    director: settings.director || SITE.publisher.director,
    phone: settings.phone || SITE.publisher.phone,
  };
}
