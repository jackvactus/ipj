import { cookies } from "next/headers";
import { AppShell, type NavGroup, type StudentShell } from "@/components/app/app-shell";
import type { SearchEntry } from "@/components/student/command-palette";
import { ADMIN_FEATURES } from "@/lib/admin-features";
import { hasPermission, homeFor, requireUser } from "@/lib/auth";
import { avatarUrl } from "@/lib/avatar";
import { getOutline } from "@/lib/course";
import { plural, ROLE_LABELS } from "@/lib/format";
import { staffNav } from "@/lib/navigation";
import { getSiteSettings } from "@/lib/settings";
import { CLOSED_ANNOUNCEMENTS_COOKIE } from "@/lib/site";
import { getStudentSummary, type StudentNotice, type StudentSummary } from "@/lib/student";
import { STUDENT_SECTIONS } from "@/lib/student-nav";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

function studentNav(summary: StudentSummary | null, unread: number): NavGroup[] {
  const badges: Record<string, number | undefined> = { "/etudiant/evaluations": summary?.openAssessments.length, "/messagerie": unread };
  return STUDENT_SECTIONS.map((section) => ({
    title: section.title,
    items: section.pages.map(({ hint: _hint, ...page }) => ({ ...page, badge: badges[page.href] })),
  }));
}

function studentSearch(summary: StudentSummary): SearchEntry[] {
  const pages = STUDENT_SECTIONS.flatMap((s) => s.pages).map((p): SearchEntry => ({ label: p.label, hint: p.hint, href: p.href, kind: "page" }));
  const modules = summary.outline.modules.map((m, i): SearchEntry => ({
    label: m.title, hint: `Module ${i + 1}`, href: `/etudiant/cours#${m.slug}`, kind: "module",
  }));
  const lessons = summary.outline.modules.flatMap((m, i) =>
    m.chapters.flatMap((c) => c.lessons.map((l): SearchEntry => ({
      label: l.title, hint: `Module ${i + 1} · ${m.title}`, href: `/apprendre/${l.slug}`, kind: "lesson",
    }))),
  );
  return [...pages, ...modules, ...lessons];
}

/** La recherche de l'équipe couvre ses pages, ses fonctions et, si elle les gère, les leçons. */
async function staffSearch(profile: Profile, groups: NavGroup[]): Promise<SearchEntry[]> {
  const pages = groups.flatMap((g) => g.items.map((item): SearchEntry => ({ label: item.label, hint: g.title ?? "Page", href: item.href, kind: "page" })));
  const allowed = new Set(pages.map((p) => p.href));
  const features = ADMIN_FEATURES.flatMap((g) => g.features)
    .filter((f) => allowed.has(f.href))
    .map((f): SearchEntry => ({ label: f.label, hint: f.text, href: f.href, kind: "page" }));
  if (!hasPermission(profile, "content.manage")) return [...pages, ...features];

  const outline = await getOutline(true).catch(() => null);
  const lessons = (outline?.modules ?? []).flatMap((m, i) =>
    m.chapters.flatMap((c) => c.lessons.map((l): SearchEntry => ({
      label: l.title, hint: `Module ${i + 1} · ${m.title}`, href: `/admin/contenus/lecon/${l.id}`, kind: "lesson",
    }))),
  );
  return [...pages, ...features, ...lessons];
}

/** Uniquement ce dont la barre latérale a besoin : tout ceci est envoyé au navigateur. */
function studentShell(summary: StudentSummary): StudentShell {
  return {
    percent: summary.percent,
    completed: summary.completedLessons,
    total: summary.lessons.length,
    level: summary.level,
    streak: { current: summary.streak.current, activeToday: summary.streak.activeToday },
    earned: summary.badges.filter((b) => b.earned).map((b) => ({ id: b.id, title: b.title })),
    resume: summary.resume ? { title: summary.resume.title, href: `/apprendre/${summary.resume.slug}` } : null,
  };
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser();
  const supabase = await createClient();

  // Tout part en même temps : la page attend la requête la plus lente, pas leur somme.
  const [settings, directCount, contactCount, announcementRows, summary, avatar, cookieStore] = await Promise.all([
    getSiteSettings(),
    supabase.from("direct_messages").select("id", { count: "exact", head: true }).eq("recipient_id", profile.id).is("read_at", null),
    hasPermission(profile, "messages.manage")
      ? supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false)
      : Promise.resolve({ count: 0 }),
    supabase
      .from("announcements")
      .select("id, title, body, pinned, starts_at, ends_at")
      .eq("is_published", true)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(10),
    // Une panne de ces indicateurs ne doit jamais empêcher d'accéder aux cours.
    profile.role === "student" ? getStudentSummary(profile.id).catch(() => null) : null,
    avatarUrl(profile.avatar_path),
    cookies(),
  ]);
  const direct = directCount.count ?? 0;
  const contact = contactCount.count ?? 0;

  // Un gestionnaire lit toutes les annonces : seules celles en cours s'affichent ici.
  const now = Date.now();
  const announcements = (announcementRows.data ?? [])
    .filter((a) => (!a.starts_at || new Date(a.starts_at).getTime() <= now) && (!a.ends_at || new Date(a.ends_at).getTime() > now))
    .map(({ id, title, body, pinned }) => ({ id, title, body, pinned }));

  const collapsed = cookieStore.get("ic3-sidebar")?.value === "collapsed";
  const closedAnnouncements = cookieStore.get(CLOSED_ANNOUNCEMENTS_COOKIE)?.value.split(".").filter(Boolean) ?? [];

  const groups = profile.role === "student" ? studentNav(summary, direct) : staffNav(profile, { contact, direct });
  const search = profile.role === "student"
    ? (summary ? studentSearch(summary) : [])
    : await staffSearch(profile, groups);

  const notices: StudentNotice[] = [...(summary?.notices ?? [])];
  if (direct > 0) {
    notices.unshift({
      id: `messagerie-${direct}`,
      title: plural(direct, "nouveau message", "nouveaux messages"),
      text: "Ouvrez votre messagerie pour les lire.",
      href: "/messagerie",
      tone: "mail",
    });
  }
  if (contact > 0) {
    notices.unshift({
      id: `contact-${contact}`,
      title: plural(contact, "message de contact à traiter", "messages de contact à traiter"),
      text: "Reçus par le formulaire du site.",
      href: "/admin/messages",
      tone: "mail",
    });
  }
  for (const announcement of announcements) {
    notices.push({ id: `annonce-${announcement.id}`, title: announcement.title, text: announcement.body.slice(0, 90), href: "/annonces", tone: "megaphone" });
  }

  return (
    <AppShell
      name={profile.full_name}
      email={profile.email}
      roleLabel={`Espace ${ROLE_LABELS[profile.role].toLowerCase()}`}
      home={homeFor(profile.role)}
      avatar={avatar}
      groups={groups}
      student={summary ? studentShell(summary) : null}
      search={search}
      notices={notices}
      announcements={announcements}
      closedAnnouncements={closedAnnouncements}
      siteNotice={settings.notice}
      initialCollapsed={collapsed}
    >
      {children}
    </AppShell>
  );
}
