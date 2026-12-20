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
  updated_at?: string;
} & Partial<SiteContent>;

/** Contenu éditorial du site public (migration 022). Vide = texte d'origine conservé. */
export type SiteContent = {
  hero_eyebrow: string;
  hero_title: string;
  hero_text: string;
  hero_cta: string;
  banner_active: boolean;
  banner_text: string;
  banner_link: string;
  banner_tone: "info" | "success" | "warning" | "highlight";
  seo_description: string;
  social_facebook: string;
  social_linkedin: string;
  social_whatsapp: string;
};

export const EMPTY_CONTENT: SiteContent = {
  hero_eyebrow: "", hero_title: "", hero_text: "", hero_cta: "", banner_active: false, banner_text: "", banner_link: "",
  banner_tone: "info", seo_description: "", social_facebook: "", social_linkedin: "", social_whatsapp: "",
};

export function contentOf(settings: SiteSettings): SiteContent {
  return Object.fromEntries(Object.entries(EMPTY_CONTENT).map(([k, v]) => [k, (settings as Record<string, unknown>)[k] ?? v])) as SiteContent;
}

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
