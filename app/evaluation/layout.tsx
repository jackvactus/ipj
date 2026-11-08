import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { homeFor, requireUser } from "@/lib/auth";

export default async function EvaluationLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser();
  return (
    <div className="min-h-dvh">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4">
          <Brand href={homeFor(profile.role)} className="min-w-0 text-base" />
          <ThemeToggle />
        </div>
      </header>
      <main id="contenu" className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
