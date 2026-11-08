import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Logo de l'Institut et nom de la plateforme. */
export function Brand({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-3 font-display font-bold", className)}>
      <Image
        src="/ipj/icone.png"
        alt=""
        width={40}
        height={40}
        priority
        className="h-10 w-10 shrink-0 rounded-xl shadow-soft transition-transform duration-300 group-hover:scale-105"
      />
      <span className="min-w-0 leading-tight">
        <span className="block truncate">{SITE.name}</span>
        <span className="block truncate font-sans text-xs font-normal opacity-70">{SITE.organization}</span>
      </span>
    </Link>
  );
}
