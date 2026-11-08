import Image from "next/image";
import { SITE } from "@/lib/site";

/**
 * Écran d'ouverture, une seule fois par session. Il s'efface seul par CSS en
 * moins d'une seconde, et ne capte aucun clic : il n'empêche jamais
 * d'utiliser la page, même si JavaScript est désactivé.
 */
export function Splash() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.classList.add('js');try{if(sessionStorage.getItem('splash')){document.documentElement.dataset.splash='off'}else{sessionStorage.setItem('splash','1')}}catch(e){}`,
        }}
      />
      <div className="splash" aria-hidden="true">
        <div className="splash-mark flex flex-col items-center gap-4 text-center">
          <span className="relative grid h-40 w-40 place-items-center">
            <span className="loader-ring absolute inset-0 rounded-full border-[3px] border-ink-foreground/15 border-t-highlight" />
            <Image src="/ipj/logo-blanc.png" alt="" width={132} height={123} priority className="h-auto w-24" />
          </span>
          <span className="font-display text-xl font-bold">{SITE.name}</span>
          <span className="-mt-3 text-sm text-ink-foreground/70">{SITE.organization}</span>
          <span className="h-1 w-40 overflow-hidden rounded-full bg-ink-foreground/15">
            <span className="splash-bar block h-full rounded-full bg-highlight" />
          </span>
        </div>
      </div>
    </>
  );
}
