import { cn } from "@/lib/utils";

/** Photo de profil, ou initiale si l'utilisateur n'en a pas déposé. */
export function UserAvatar({
  name, url, className,
}: { name: string; url?: string | null; className?: string }) {
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <span className={cn("relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-bold text-primary-foreground", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden>{initial}</span>
      )}
    </span>
  );
}
