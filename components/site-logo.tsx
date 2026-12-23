import Image from "next/image";
import { Logo } from "@/components/erp/logo";
import { cn } from "@/lib/utils";
import { siteLogoUrl } from "@/lib/site";

/** Logo global personnalisable du site public, avec repli sur le logo de l’IPJ tant qu’aucun logo n’est déposé. */
export function SiteLogo({ path, name, light = false, className }: { path: string | null; name?: string; light?: boolean; className?: string }) {
  const src = siteLogoUrl(path);
  if (!src) return <Logo tone={light ? "clair" : "couleur"} className={className} />;
  return (
    <span className={cn("inline-flex max-w-full items-center rounded-lg", light && "bg-white px-2.5 py-1.5", className)}>
      <Image src={src} alt={name || "Logo du site"} width={280} height={72} unoptimized className="h-9 w-auto max-w-[190px] object-contain sm:h-10" />
    </span>
  );
}
