import "server-only";
import { cache } from "react";
import { ONLINE_COURSES, type OnlineCourse } from "@/lib/ipj";
import { siteLogoUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type SitePhoto = { id: string; slot: string; url: string; alt: string; caption: string };

/**
 * Photos déposées depuis la plateforme, rangées par emplacement.
 * En cas d'erreur (base injoignable, migration pas encore passée), le site garde ses visuels d'origine.
 */
export const getSitePhotos = cache(async (): Promise<Record<string, SitePhoto[]>> => {
  try {
    const { data } = await (await createClient())
      .from("site_photos")
      .select("id, slot, path, alt, caption")
      .eq("active", true)
      .order("slot")
      .order("sort")
      .order("created_at");
    const bySlot: Record<string, SitePhoto[]> = {};
    for (const row of (data ?? []) as { id: string; slot: string; path: string; alt: string; caption: string }[]) {
      const url = siteLogoUrl(row.path);
      if (!url) continue;
      (bySlot[row.slot] ??= []).push({ id: row.id, slot: row.slot, url, alt: row.alt, caption: row.caption });
    }
    return bySlot;
  } catch {
    return {};
  }
});

/** Cours en ligne publiés ; la liste du code prend le relais si la base ne répond pas. */
export const getOnlineCourses = cache(async (): Promise<OnlineCourse[]> => {
  try {
    const { data, error } = await (await createClient())
      .from("online_courses")
      .select("slug, code, title, url, summary, level, audience, lessons, modules, topics")
      .eq("published", true)
      .order("sort")
      .order("title");
    if (error || !data) return ONLINE_COURSES;
    return data as OnlineCourse[];
  } catch {
    return ONLINE_COURSES;
  }
});
