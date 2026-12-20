"use client";

import { Bell, CheckCircle2, Clock, Pause, Play, Smartphone, TrendingUp, Wallet } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * « Une journée avec GNOSIS » : un petit film de démonstration joué par le
 * navigateur (aucune vidéo à télécharger, net à toutes les tailles, disponible
 * hors connexion). Chaque scène rejoue ses animations CSS à son tour ; le film
 * se met en pause hors de l'écran et ne démarre pas seul si l'appareil demande
 * moins d'animations.
 */
const DURATION = 6500;

const SCENES = [
  { id: "appel", time: "07:45", title: "L’appel en classe", text: "L’enseignant fait l’appel sur son téléphone ; les parents des absents sont prévenus aussitôt." },
  { id: "caisse", time: "10:30", title: "Encaissement Mobile Money", text: "La caisse enregistre le paiement, imprime un reçu numéroté et met le solde à jour." },
  { id: "notes", time: "14:00", title: "Notes et moyennes", text: "Les notes saisies donnent les moyennes et les rangs, sans aucune ressaisie." },
  { id: "bulletin", time: "17:00", title: "Bulletin publié", text: "Le bulletin arrive sur le téléphone des parents, avec la moyenne et le rang." },
  { id: "pilotage", time: "18:00", title: "Le point de la direction", text: "La direction voit la présence, les encaissements et les alertes du jour." },
] as const;

const d = (ms: number) => ({ animationDelay: `${ms}ms` }) as React.CSSProperties;

function SceneAppel() {
  const pupils = [
    ["Abla K.", "p"], ["Kossi A.", "a"], ["Mawuli D.", "p"], ["Esi T.", "r"], ["Yao K.", "p"], ["Ama D.", "p"],
  ] as const;
  const tone = { p: ["Présent", "bg-success/15 text-success"], a: ["Absent", "bg-destructive/15 text-destructive"], r: ["Retard", "bg-warning/15 text-warning"] } as const;
  return (
    <div className="grid h-full items-center gap-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
      <Phone>
        <p className="film-in text-[11px] font-bold uppercase tracking-wider text-primary" style={d(100)}>4e B · Mathématiques</p>
        <p className="film-in font-display text-sm font-bold" style={d(180)}>Feuille d’appel</p>
        <ul className="mt-2 space-y-1.5">
          {pupils.map(([name, s], i) => (
            <li key={name} className="film-in flex items-center justify-between rounded-md border bg-background px-2 py-1.5 text-[11px]" style={d(300 + i * 90)}>
              <span className="font-semibold">{name}</span>
              <span className={cn("film-pop rounded-full px-1.5 py-0.5 text-[10px] font-bold", tone[s][1])} style={d(1000 + i * 420)}>{tone[s][0]}</span>
            </li>
          ))}
        </ul>
      </Phone>
      <div className="hidden space-y-3 sm:block">
        <Toast delay={3700} icon={<Smartphone className="h-4 w-4" />} title="SMS envoyé" text="Aux parents de Kossi A. : absence en mathématiques, 07:45." />
        <div className="film-in rounded-xl border bg-card p-4" style={d(4400)}>
          <p className="text-xs text-muted-foreground">Présence de la classe</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">27 / 28</p>
          <Bar value={96} delay={4600} />
        </div>
      </div>
    </div>
  );
}

function SceneCaisse() {
  return (
    <div className="grid h-full items-center gap-5 sm:grid-cols-2">
      <div className="film-in relative mx-auto w-full max-w-[17rem] rounded-xl border bg-card p-4 shadow-lift" style={d(150)}>
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-bold">Reçu n° 2026-00418</p>
          <Wallet aria-hidden className="h-4 w-4 text-primary" />
        </div>
        <dl className="mt-3 space-y-1.5 text-xs">
          <Row k="Élève" v="Ama Dzifa · 6e A" delay={400} />
          <Row k="Tranche" v="2e tranche" delay={550} />
          <Row k="Mode" v="TMoney" delay={700} />
        </dl>
        <p className="film-in mt-3 border-t pt-3 font-display text-3xl font-extrabold tabular-nums text-primary" style={d(1000)}>45 000 F</p>
        <span className="film-stamp absolute bottom-5 right-4 rotate-[-12deg] rounded-md border-2 border-success px-2 py-0.5 font-display text-sm font-extrabold uppercase tracking-widest text-success" style={d(2200)}>Payé</span>
      </div>
      <div className="space-y-3">
        <div className="film-in rounded-xl border bg-card p-4" style={d(2700)}>
          <p className="text-xs text-muted-foreground">Solde de la famille</p>
          <p className="font-display text-xl font-extrabold tabular-nums">15 000 F <span className="text-sm font-semibold text-muted-foreground">restants</span></p>
          <Bar value={75} delay={2900} tone="bg-success" />
        </div>
        <Toast delay={3800} icon={<CheckCircle2 className="h-4 w-4" />} title="Écriture comptable créée" text="Journal de caisse · 411 Élèves / 571 Caisse" />
      </div>
    </div>
  );
}

function SceneNotes() {
  const rows = [["Abla K.", "15,5", "14"], ["Kossi A.", "9", "11,5"], ["Mawuli D.", "17", "16,5"], ["Esi T.", "12,5", "13"]];
  const bars = [62, 48, 84, 57, 71, 66];
  return (
    <div className="grid h-full items-center gap-5 sm:grid-cols-2">
      <div className="film-in overflow-hidden rounded-xl border bg-card text-xs" style={d(100)}>
        <div className="grid grid-cols-[1.4fr_1fr_1fr] border-b bg-muted/60 px-3 py-2 font-bold text-muted-foreground"><span>Élève</span><span>Devoir</span><span>Compo.</span></div>
        {rows.map(([n, a, b], i) => (
          <div key={n} className="grid grid-cols-[1.4fr_1fr_1fr] border-b px-3 py-2 last:border-0">
            <span className="font-semibold">{n}</span>
            <span className="film-pop tabular-nums" style={d(500 + i * 320)}>{a}</span>
            <span className="film-pop tabular-nums" style={d(700 + i * 320)}>{b}</span>
          </div>
        ))}
      </div>
      <div className="film-in rounded-xl border bg-card p-4" style={d(2300)}>
        <p className="text-xs text-muted-foreground">Moyenne par matière · 4e B</p>
        <div className="mt-3 flex h-28 items-end gap-2">
          {bars.map((h, i) => (
            <span key={i} className="film-grow-y flex-1 rounded-t-md bg-primary/80" style={{ height: `${h}%`, ...d(2500 + i * 120) }} />
          ))}
        </div>
        <p className="film-in mt-2 text-xs font-semibold" style={d(3500)}>Moyenne de classe : <span className="text-primary">12,8 / 20</span></p>
      </div>
    </div>
  );
}

function SceneBulletin() {
  return (
    <div className="grid h-full items-center gap-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
      <Phone>
        <p className="film-in text-center font-display text-3xl font-extrabold tabular-nums" style={d(100)}>17:02</p>
        <p className="film-in text-center text-[10px] text-muted-foreground" style={d(150)}>vendredi 19 décembre</p>
        <div className="film-drop mt-4 rounded-xl border bg-background p-2.5 shadow-lift" style={d(900)}>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-primary"><Bell aria-hidden className="h-3 w-3" /> GNOSIS · maintenant</p>
          <p className="mt-1 text-[12px] font-bold">Bulletin du 1er trimestre</p>
          <p className="text-[11px] text-muted-foreground">Ama Dzifa · moyenne 14,6 · 3e sur 41</p>
        </div>
        <div className="film-drop mt-2 rounded-xl border bg-background p-2.5" style={d(1900)}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Rappel</p>
          <p className="text-[11px]">Réunion parents-professeurs lundi 16:00</p>
        </div>
      </Phone>
      <div className="hidden sm:block">
        <div className="film-in rounded-xl border bg-card p-4" style={d(2600)}>
          <p className="text-xs text-muted-foreground">Appréciation du conseil</p>
          <p className="mt-1 font-display text-lg font-bold">« Très bon trimestre, travail régulier. »</p>
          <p className="film-pop mt-3 inline-flex rounded-full bg-highlight/20 px-3 py-1 text-xs font-bold" style={d(3300)}>Tableau d’honneur</p>
        </div>
      </div>
    </div>
  );
}

function ScenePilotage() {
  const kpis = [["Présence", "94,2 %"], ["Encaissé", "28,4 M F"], ["Alertes", "3"]];
  return (
    <div className="flex h-full flex-col justify-center gap-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {kpis.map(([k, v], i) => (
          <div key={k} className="film-in rounded-xl border bg-card p-3 sm:p-4" style={d(150 + i * 160)}>
            <p className="text-[11px] text-muted-foreground sm:text-xs">{k}</p>
            <p className="whitespace-nowrap font-display text-base font-extrabold tabular-nums min-[400px]:text-lg sm:text-2xl">{v}</p>
          </div>
        ))}
      </div>
      <div className="film-in rounded-xl border bg-card p-4" style={d(700)}>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><TrendingUp aria-hidden className="h-3.5 w-3.5 text-success" /> Présence des 20 derniers jours</p>
        <svg viewBox="0 0 300 80" className="mt-2 h-24 w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
          <path className="film-draw" style={d(900)} d="M0 52 L25 46 L50 50 L75 38 L100 42 L125 30 L150 34 L175 26 L200 30 L225 20 L250 24 L275 14 L300 16" fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
        </svg>
      </div>
    </div>
  );
}

const RENDER = { appel: SceneAppel, caisse: SceneCaisse, notes: SceneNotes, bulletin: SceneBulletin, pilotage: ScenePilotage };

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="film-in mx-auto w-full max-w-[15.5rem] rounded-[1.9rem] border-[6px] border-ink bg-card p-3 pt-5 shadow-lift dark:border-ink-soft" style={d(0)}>
      <span aria-hidden className="mx-auto -mt-3 mb-2 block h-1.5 w-14 rounded-full bg-muted" />
      {children}
    </div>
  );
}

function Toast({ delay, icon, title, text }: { delay: number; icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="film-drop flex items-start gap-3 rounded-xl border bg-card p-3 shadow-lift" style={d(delay)}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">{icon}</span>
      <span className="min-w-0"><span className="block text-sm font-bold">{title}</span><span className="block text-xs text-muted-foreground">{text}</span></span>
    </div>
  );
}

function Row({ k, v, delay }: { k: string; v: string; delay: number }) {
  return (
    <div className="film-in flex justify-between gap-2" style={d(delay)}>
      <dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd>
    </div>
  );
}

function Bar({ value, delay, tone = "bg-primary" }: { value: number; delay: number; tone?: string }) {
  return (
    <span className="mt-2 block h-2 overflow-hidden rounded-full bg-muted">
      <span className={cn("film-grow-x block h-full rounded-full", tone)} style={{ width: `${value}%`, ...d(delay) }} />
    </span>
  );
}

export function DemoFilm() {
  const [scene, setScene] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const started = useRef(0);
  const elapsed = useRef(0);
  const userPaused = useRef(false);

  // Lecture automatique à l'écran, sauf si l'appareil demande moins d'animations.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting && !calm && !userPaused.current) setPlaying(true);
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = useCallback((i: number) => {
    setScene((i + SCENES.length) % SCENES.length);
    setCycle((c) => c + 1);
    elapsed.current = 0;
    started.current = performance.now();
    setProgress(0);
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    started.current = performance.now() - elapsed.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = now - started.current;
      elapsed.current = t;
      if (t >= DURATION) go(scene + 1);
      else {
        setProgress(t / DURATION);
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView, scene, go]);

  const current = SCENES[scene];
  const Scene = RENDER[current.id];
  const running = playing && inView;

  return (
    <div ref={root} className="overflow-hidden rounded-2xl border bg-card shadow-lift">
      {/* Barre de fenêtre */}
      <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5">
        <span aria-hidden className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-destructive/70" /><i className="h-2.5 w-2.5 rounded-full bg-highlight/80" /><i className="h-2.5 w-2.5 rounded-full bg-success/70" /></span>
        <span className="mx-auto truncate rounded-md bg-background px-3 py-0.5 font-mono text-[11px] text-muted-foreground">gnosis · {current.title.toLowerCase()}</span>
        <button
          type="button"
          onClick={() => { userPaused.current = playing; setPlaying((p) => !p); }}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105"
          aria-label={playing ? "Mettre le film en pause" : "Lire le film"}
        >
          {playing ? <Pause aria-hidden className="h-4 w-4" /> : <Play aria-hidden className="h-4 w-4 translate-x-px fill-current" />}
        </button>
      </div>

      {/* Écran */}
      <div data-paused={!running} className="film relative bg-background/60 soft-texture">
        <div key={`${current.id}-${cycle}`} className="h-[30rem] p-4 pb-28 sm:h-[25rem] sm:p-6 sm:pb-24 lg:h-[27rem] lg:p-8 lg:pb-24">
          <Scene />
        </div>
        {/* Sous-titre */}
        <div key={`cap-${current.id}-${cycle}`} className="film-in pointer-events-none absolute inset-x-3 bottom-3 rounded-xl border border-white/10 bg-ink/85 px-4 py-2.5 text-ink-foreground backdrop-blur-md sm:inset-x-6" style={d(200)}>
          <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-highlight"><Clock aria-hidden className="h-3 w-3" /> {current.time} · {current.title}</p>
          <p className="mt-0.5 text-xs text-ink-foreground/85 sm:text-sm">{current.text}</p>
        </div>
      </div>

      {/* Chapitres */}
      <ol className="grid grid-cols-5 border-t">
        {SCENES.map((s, i) => (
          <li key={s.id} className="border-l first:border-l-0">
            <button type="button" onClick={() => go(i)} aria-current={i === scene ? "step" : undefined} className={cn("relative block w-full px-1.5 py-2.5 text-center transition-colors hover:bg-muted/60 sm:px-3 sm:text-left", i === scene ? "text-foreground" : "text-muted-foreground")}>
              <span className="block font-mono text-[10px] font-bold sm:text-[11px]">{s.time}</span>
              <span className="hidden truncate text-xs font-semibold sm:block">{s.title}</span>
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-muted">
                <span className="block h-full origin-left bg-highlight" style={{ transform: `scaleX(${i < scene ? 1 : i === scene ? progress : 0})` }} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
