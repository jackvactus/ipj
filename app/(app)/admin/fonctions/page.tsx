import { ArrowRight, BarChart3, BookOpen, ClipboardList, MessagesSquare, Settings, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/app/page-header";
import { ADMIN_FEATURE_COUNT, ADMIN_FEATURES } from "@/lib/admin-features";
import { requireRole } from "@/lib/auth";
import type { NavIcon } from "@/lib/student-nav";

export const metadata: Metadata = { title: "Toutes les fonctions" };

const ICONS: Partial<Record<NavIcon, LucideIcon>> = {
  users: Users, shield: ShieldCheck, book: BookOpen, clipboard: ClipboardList, messages: MessagesSquare, chart: BarChart3, settings: Settings,
};

export default async function FeaturesPage() {
  await requireRole("admin");
  return (
    <>
      <PageHeader title="Toutes les fonctions" description={`Les ${ADMIN_FEATURE_COUNT} fonctions d'administration, classées par thème. Chaque ligne ouvre la page concernée.`} />
      <div className="grid gap-5 lg:grid-cols-2">
        {ADMIN_FEATURES.map((group, index) => {
          const Icon = ICONS[group.icon] ?? Settings;
          return (
            <section key={group.title} className="stagger surface p-5" style={{ "--i": index } as React.CSSProperties}>
              <h2 className="flex items-center gap-3 text-xl font-bold">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground"><Icon aria-hidden className="h-5 w-5" /></span>
                {group.title}
                <span className="ml-auto rounded-full bg-muted px-2.5 py-0.5 font-sans text-sm font-bold text-muted-foreground">{group.features.length}</span>
              </h2>
              <ul className="mt-3 divide-y">
                {group.features.map((feature) => (
                  <li key={feature.label}>
                    <Link prefetch={false} href={feature.href} className="group flex items-center gap-3 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold group-hover:text-primary">{feature.label}</span>
                        <span className="block text-sm text-muted-foreground">{feature.text}</span>
                      </span>
                      <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
