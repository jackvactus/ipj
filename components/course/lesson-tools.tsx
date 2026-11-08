"use client";

import { AArrowDown, AArrowUp, Bookmark, Focus, NotebookPen, Pause, Play, Square, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { bookmarksKey, notesKey, readJson, speakableText, toggleBookmark, writeJson, type Bookmark as Saved } from "@/lib/revision";
import { cn } from "@/lib/utils";

const ZOOMS = [1, 1.15, 1.3];
const ZOOM_KEY = "ic3-lesson-zoom";
const SPEED_KEY = "ic3-lesson-speed";
const SPEEDS = [{ label: "Normal", rate: 1 }, { label: "Lent", rate: 0.8 }];

type StoredNote = { id: string; title: string; body: string; pinned: boolean; updatedAt: string };

function ToolButton({
  label, active, onClick, disabled, children,
}: { label: string; active?: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
          className={cn(
            "grid h-10 w-10 place-items-center rounded-full transition-colors disabled:opacity-40",
            active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Lecture à voix haute par le navigateur, bloc après bloc, avec le passage en cours surligné. */
function useReader() {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const [speed, setSpeed] = useState(0);
  const queue = useRef<HTMLElement[]>([]);
  const position = useRef(0);
  const speedRef = useRef(0);
  speedRef.current = speed;

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    setSpeed(Number(readJson(SPEED_KEY, 0)) === 1 ? 1 : 0);
  }, []);

  const clearMark = () => document.querySelectorAll(".reading-now").forEach((el) => el.classList.remove("reading-now"));

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    queue.current = [];
    window.speechSynthesis.cancel();
    clearMark();
    setState("idle");
  }, []);

  const speakNext = useCallback(() => {
    const element = queue.current[position.current];
    clearMark();
    if (!element) {
      setState("idle");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(element.innerText);
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("fr"));
    utterance.lang = "fr-FR";
    if (voice) utterance.voice = voice;
    utterance.rate = SPEEDS[speedRef.current].rate;
    utterance.onstart = () => {
      element.classList.add("reading-now");
      element.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    utterance.onend = () => {
      // Un arrêt vide la file : il ne faut surtout pas enchaîner.
      if (queue.current.length === 0) return;
      position.current += 1;
      speakNext();
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  const start = useCallback(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>("#lecon :is(p, li, h2, h3)")];
    const kept = speakableText(nodes.map((node) => ({
      text: node.innerText,
      hasChildBlock: !!node.querySelector("p, li"),
      decorative: !!node.closest("figure, .not-prose"),
    })));
    const allowed = new Set(kept.map((block) => block.text));
    queue.current = nodes.filter((node) => allowed.has(node.innerText) && !node.querySelector("p, li") && !node.closest("figure, .not-prose"));
    position.current = 0;
    if (queue.current.length === 0) {
      toast.error("Il n'y a pas de texte à lire dans cette leçon.");
      return;
    }
    window.speechSynthesis.cancel();
    setState("playing");
    speakNext();
  }, [speakNext]);

  const toggle = useCallback(() => {
    if (state === "idle") start();
    else if (state === "playing") {
      window.speechSynthesis.pause();
      setState("paused");
    } else {
      window.speechSynthesis.resume();
      setState("playing");
    }
  }, [start, state]);

  useEffect(() => stop, [stop]);

  const changeSpeed = () => {
    const next = speed === 0 ? 1 : 0;
    setSpeed(next);
    writeJson(SPEED_KEY, next);
  };

  return { supported, state, toggle, stop, speed: SPEEDS[speed].label, changeSpeed };
}

/** Outils de lecture d'une leçon : écoute, taille du texte, note, mise de côté, concentration. */
export function LessonTools({ userId, lesson }: { userId: string; lesson: { slug: string; title: string; module: string | null } }) {
  const reader = useReader();
  const [zoom, setZoom] = useState(0);
  const [saved, setSaved] = useState(false);
  const [focus, setFocus] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const noteId = `lecon-${lesson.slug}`;

  useEffect(() => {
    const stored = Number(readJson(ZOOM_KEY, 0));
    setZoom(ZOOMS[stored] ? stored : 0);
    setSaved(readJson<Saved[]>(bookmarksKey(userId), []).some((b) => b.slug === lesson.slug));
    setNote(readJson<StoredNote[]>(notesKey(userId), []).find((n) => n.id === noteId)?.body ?? "");
  }, [lesson.slug, noteId, userId]);

  useEffect(() => {
    document.documentElement.style.setProperty("--lesson-zoom", String(ZOOMS[zoom]));
    writeJson(ZOOM_KEY, zoom);
  }, [zoom]);

  useEffect(() => {
    if (focus) document.documentElement.dataset.focus = "on";
    else delete document.documentElement.dataset.focus;
    return () => {
      delete document.documentElement.dataset.focus;
    };
  }, [focus]);

  const toggleSaved = () => {
    const list = readJson<Saved[]>(bookmarksKey(userId), []);
    const next = toggleBookmark(list, lesson, new Date().toISOString());
    const nowSaved = next.some((b) => b.slug === lesson.slug);
    if (!writeJson(bookmarksKey(userId), next)) {
      toast.error("Impossible d'enregistrer sur cet appareil.");
      return;
    }
    setSaved(nowSaved);
    toast.success(nowSaved ? "Leçon ajoutée à vos révisions." : "Leçon retirée de vos révisions.");
  };

  const saveNote = () => {
    const notes = readJson<StoredNote[]>(notesKey(userId), []).filter((n) => n.id !== noteId);
    const body = note.trim();
    const next = body ? [{ id: noteId, title: `Leçon : ${lesson.title}`, body, pinned: false, updatedAt: new Date().toISOString() }, ...notes] : notes;
    if (!writeJson(notesKey(userId), next)) {
      toast.error("Impossible d'enregistrer sur cet appareil.");
      return;
    }
    setNoteOpen(false);
    toast.success(body ? "Note enregistrée dans votre carnet." : "Note effacée.");
  };

  const playing = reader.state === "playing";

  return (
    <TooltipProvider delayDuration={200}>
      <div className="no-print sticky top-[4.25rem] z-20 mt-5 flex justify-center">
        <div role="toolbar" aria-label="Outils de lecture" className="flex items-center gap-0.5 rounded-full border bg-card/90 p-1 shadow-soft backdrop-blur-lg">
          {reader.supported && (
            <>
              <ToolButton label={reader.state === "idle" ? "Écouter la leçon" : playing ? "Mettre en pause" : "Reprendre l'écoute"} active={reader.state !== "idle"} onClick={reader.toggle}>
                {reader.state === "idle" ? <Volume2 aria-hidden className="h-[18px] w-[18px]" /> : playing ? <Pause aria-hidden className="h-[18px] w-[18px]" /> : <Play aria-hidden className="h-[18px] w-[18px]" />}
              </ToolButton>
              {reader.state !== "idle" && (
                <>
                  <ToolButton label="Arrêter l'écoute" onClick={reader.stop}><Square aria-hidden className="h-4 w-4" /></ToolButton>
                  <button type="button" onClick={reader.changeSpeed} className="rounded-full px-2.5 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" aria-label={`Vitesse de lecture : ${reader.speed}`}>{reader.speed}</button>
                </>
              )}
              <span aria-hidden className="mx-0.5 h-6 w-px bg-border" />
            </>
          )}
          <ToolButton label="Réduire le texte" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}><AArrowDown aria-hidden className="h-[18px] w-[18px]" /></ToolButton>
          <ToolButton label="Agrandir le texte" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}><AArrowUp aria-hidden className="h-[18px] w-[18px]" /></ToolButton>
          <span aria-hidden className="mx-0.5 h-6 w-px bg-border" />
          <ToolButton label={saved ? "Retirer des leçons à revoir" : "Mettre de côté, à revoir"} active={saved} onClick={toggleSaved}><Bookmark aria-hidden className={cn("h-[18px] w-[18px]", saved && "fill-current")} /></ToolButton>
          <ToolButton label="Prendre une note" active={!!note.trim()} onClick={() => setNoteOpen(true)}><NotebookPen aria-hidden className="h-[18px] w-[18px]" /></ToolButton>
          <span className="hidden lg:contents">
            <ToolButton label={focus ? "Afficher le sommaire" : "Mode concentration"} active={focus} onClick={() => setFocus(!focus)}><Focus aria-hidden className="h-[18px] w-[18px]" /></ToolButton>
          </span>
        </div>
      </div>

      <Sheet open={noteOpen} onOpenChange={setNoteOpen}>
        <SheetContent side="right" className="flex w-[26rem] max-w-[92vw] flex-col gap-3">
          <SheetTitle>Ma note</SheetTitle>
          <SheetDescription>{lesson.title}. Cette note rejoint votre carnet et reste sur cet appareil.</SheetDescription>
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={12} maxLength={5000} placeholder="Ce que je veux retenir de cette leçon…" aria-label="Ma note" className="flex-1" />
          <Button onClick={saveNote}>Enregistrer</Button>
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  );
}
