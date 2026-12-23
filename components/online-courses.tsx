import { ArrowUpRight, BookOpenCheck, Cpu, Layers, ListChecks, MonitorSmartphone } from "lucide-react";
import type { OnlineCourse } from "@/lib/ipj";
import { getOnlineCourses } from "@/lib/site-content";
import { cn } from "@/lib/utils";

/** Adresse d'une page d'un cours externe (programme, inscription, connexion). */
export const courseLink = (course: Pick<OnlineCourse, "url">, page = "") =>
  `${course.url.replace(/\/+$/, "")}/${page.replace(/^\/+/, "")}`;

const ICONS = [Cpu, MonitorSmartphone, BookOpenCheck];

/** Carte d'un cours en ligne : lien direct vers la plateforme du cours, dans un nouvel onglet. */
export function OnlineCourseCard({ course, index = 0, compact = false }: { course: OnlineCourse; index?: number; compact?: boolean }) {
  const Icon = ICONS[index % ICONS.length];
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card p-5 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift">
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br from-highlight/25 to-primary/10 blur-2xl transition-opacity duration-500 group-hover:opacity-100 md:opacity-60" />
      <div className="relative flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-soft">
          <Icon aria-hidden className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">{[course.code, course.level].filter(Boolean).join(" · ")}</p>
          <h3 className="text-lg font-extrabold leading-tight">{course.title}</h3>
        </div>
      </div>
      {!compact && <p className="relative mt-3 text-sm text-muted-foreground">{course.summary}</p>}
      <dl className="relative mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <div className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><ListChecks aria-hidden className="h-3.5 w-3.5" /><dt className="sr-only">Leçons</dt><dd>{course.lessons} leçons</dd></div>
        <div className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><Layers aria-hidden className="h-3.5 w-3.5" /><dt className="sr-only">Modules</dt><dd>{course.modules} modules</dd></div>
      </dl>
      {course.audience && <p className="relative mt-3 text-xs text-muted-foreground">{course.audience}</p>}
      <div className="relative mt-auto flex flex-wrap gap-2 pt-5">
        <a
          href={course.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-soft transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Ouvrir le cours <ArrowUpRight aria-hidden className="h-4 w-4" />
          <span className="sr-only">(nouvel onglet)</span>
        </a>
        <a
          href={courseLink(course, "programme")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Programme<span className="sr-only"> du cours {course.title} (nouvel onglet)</span>
        </a>
      </div>
    </article>
  );
}

/**
 * Bloc « Cours en ligne » des tableaux de bord : les cours de l'IPJ, accessibles en un clic.
 * Les cours se gèrent depuis ERP → Site public → Cours en ligne.
 */
export async function OnlineCoursesPanel({ className, title = "Cours en ligne de l'IPJ", description }: { className?: string; title?: string; description?: string }) {
  const courses = await getOnlineCourses();
  if (!courses.length) return null;
  return (
    <section aria-labelledby="cours-en-ligne-titre" className={cn("overflow-hidden rounded-2xl border bg-card shadow-soft", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-r from-primary/10 via-highlight/10 to-transparent px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <h2 id="cours-en-ligne-titre" className="flex items-center gap-2 text-base font-bold [font-stretch:105%]">
            <span aria-hidden className="h-4 w-1 rounded-full bg-gradient-to-b from-primary to-highlight" />
            {title}
          </h2>
          <p className="text-xs text-muted-foreground">
            {description ?? "Les cours du tronc commun, accessibles à tout moment : chaque cours s'ouvre sur sa plateforme, dans un nouvel onglet."}
          </p>
        </div>
      </div>
      <div className={cn("grid gap-4 p-4 sm:p-5", courses.length > 1 && "md:grid-cols-2", courses.length > 2 && "xl:grid-cols-3")}>
        {courses.map((c, i) => <OnlineCourseCard key={c.slug} course={c} index={i} />)}
      </div>
    </section>
  );
}
