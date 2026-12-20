import { LogoMark } from "@/components/erp/logo";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Emblème GNOSIS animé, affiché pendant le chargement d'une page. */
export function BrandLoader({ className }: { className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("grid min-h-[55vh] place-items-center", className)}>
      <div className="loader-in flex flex-col items-center gap-4">
        <span className="relative grid h-24 w-24 place-items-center">
          <span aria-hidden className="loader-ring absolute inset-0 rounded-full border-[3px] border-primary/15 border-t-primary" />
          <LogoMark className="loader-pulse h-12 w-auto" />
        </span>
        <span className="font-display font-bold text-muted-foreground">{SITE.name}</span>
        <span className="sr-only">Chargement de la page…</span>
      </div>
    </div>
  );
}
