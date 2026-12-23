"use client";

import { Download, MoreVertical, PlusSquare, Share } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    __gnosisInstall?: InstallEvent | null;
  }
}

const subscribe = (cb: () => void) => {
  window.addEventListener("gnosis-install", cb);
  const mq = window.matchMedia?.("(display-mode: standalone)");
  if (mq?.addEventListener) mq.addEventListener("change", cb);
  else mq?.addListener?.(cb);
  return () => {
    window.removeEventListener("gnosis-install", cb);
    if (mq?.removeEventListener) mq.removeEventListener("change", cb);
    else mq?.removeListener?.(cb);
  };
};

const standalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** « installed » : déjà ouvert comme application ; « prompt » : le navigateur peut l'installer d'un clic ; « manual » : il faut passer par son menu. */
function useInstallState() {
  return useSyncExternalStore(
    subscribe,
    () => (standalone() ? "installed" : window.__gnosisInstall ? "prompt" : "manual"),
    () => "unknown" as const,
  );
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Enregistre le service worker (en production seulement : en développement il gênerait le rechargement à chaud). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => undefined);
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}

/**
 * Bouton « Installer l'application ». Avec Chrome, Edge ou Android, il ouvre
 * l'invitation du navigateur ; sur iPhone et ailleurs, il explique la marche à suivre.
 * Il disparaît quand l’IPJ est déjà ouvert comme application.
 */
export function InstallButton({ variant = "button", className, onDone }: { variant?: "button" | "icon" | "item" | "light"; className?: string; onDone?: () => void }) {
  const state = useInstallState();
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => setIos(isIos()), []);
  if (state === "installed" || state === "unknown") return null;

  const install = async () => {
    const event = window.__gnosisInstall;
    if (event) {
      try {
        await event.prompt();
        const choice = await event.userChoice;
        if (choice.outcome === "accepted") onDone?.();
      } catch {
        setHelp(true);
      } finally {
        window.__gnosisInstall = null;
        window.dispatchEvent(new Event("gnosis-install"));
      }
    } else setHelp(true);
  };

  const label = "Installer l’application";
  return (
    <>
      {variant === "icon" ? (
        <Button variant="ghost" size="icon" onClick={install} aria-label={label} title={label} className={className}>
          <Download className="h-[18px] w-[18px]" />
        </Button>
      ) : variant === "item" ? (
        <button type="button" onClick={install} className={cn("flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground", className)}>
          <Download aria-hidden className="h-4 w-4" /> {label}
        </button>
      ) : (
        <Button variant={variant === "light" ? "outline-light" : "outline"} onClick={install} className={className}>
          <Download aria-hidden className="mr-2 h-4 w-4" /> {label}
        </Button>
      )}
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Installer l’application IPJ</DialogTitle>
            <DialogDescription>
              L’application IPJ s’ouvre alors, en plein écran, depuis l’écran d’accueil ou le menu Démarrer.
            </DialogDescription>
          </DialogHeader>
          {ios ? (
            <ol className="space-y-3 text-sm">
              <li className="flex items-start gap-3"><Step n={1} /> <span>Ouvrez ce site dans <b>Safari</b>.</span></li>
              <li className="flex items-start gap-3"><Step n={2} /> <span>Touchez <Share aria-label="Partager" className="mx-0.5 inline h-4 w-4 align-[-3px] text-primary" /> <b>Partager</b>, en bas de l’écran.</span></li>
              <li className="flex items-start gap-3"><Step n={3} /> <span>Choisissez <PlusSquare aria-hidden className="mx-0.5 inline h-4 w-4 align-[-3px] text-primary" /> <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</span></li>
            </ol>
          ) : (
            <ol className="space-y-3 text-sm">
              <li className="flex items-start gap-3"><Step n={1} /> <span>Ouvrez le menu du navigateur <MoreVertical aria-label="(trois points)" className="mx-0.5 inline h-4 w-4 align-[-3px] text-primary" />.</span></li>
              <li className="flex items-start gap-3"><Step n={2} /> <span>Choisissez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</span></li>
              <li className="flex items-start gap-3"><Step n={3} /> <span>Confirmez : l’icône IPJ apparaît avec vos autres applications.</span></li>
            </ol>
          )}
          <p className="text-xs text-muted-foreground">Chrome, Edge, Samsung Internet et Safari (iPhone, iPad, Mac) savent installer l’application IPJ.</p>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Step({ n }: { n: number }) {
  return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{n}</span>;
}
