"use client";

import { History, Send, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/emails", label: "Configuration SMTP", icon: Settings2 },
  { href: "/admin/emails/envoyer", label: "Envoyer un email", icon: Send },
  { href: "/admin/emails/historique", label: "Historique et rapport", icon: History },
];

/** Les trois volets du centre d'emails. */
export function EmailTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Centre d'emails" className="mb-6 flex flex-wrap gap-2">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-bold transition-colors",
              active ? "border-primary bg-primary text-primary-foreground shadow-soft" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            <tab.icon aria-hidden className="h-4 w-4" /> {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
