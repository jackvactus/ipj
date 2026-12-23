"use client";

import {
  AlertCircle, ArrowLeft, ArrowRight, AtSign, Check, ExternalLink, Eye, EyeOff, GraduationCap, KeyRound,
  Loader2, LockKeyhole, ShieldCheck, Sparkles, UserRound, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Kente } from "@/components/erp/kente";
import { LogoMark } from "@/components/erp/logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Photo } from "@/components/ui/photo";
import { signUp } from "@/lib/actions/auth";
import { cleanName, emailProblem, nameProblem, passwordChecks, passwordProblem, strengthOf } from "@/lib/inscription";
import { FILIERE_GROUPS, FILIERE_OPTIONS, type FiliereOption } from "@/lib/ipj";
import { cn } from "@/lib/utils";

type Values = { lastName: string; firstName: string; filiere: string; email: string; password: string; consent: boolean };
type Field = keyof Values;
type Errors = Partial<Record<Field, string>>;

const STEPS: { label: string; icon: LucideIcon; title: string; text: string; fields: Field[] }[] = [
  {
    label: "Identité",
    icon: UserRound,
    title: "Comment vous appelez-vous ?",
    text: "Tel qu’écrit sur votre pièce d’identité ou votre dernier diplôme.",
    fields: ["lastName", "firstName"],
  },
  {
    label: "Filière",
    icon: GraduationCap,
    title: "Quelle formation vous attire ?",
    text: "Licence, BTS ou formation courte : touchez une carte pour la choisir.",
    fields: ["filiere"],
  },
  {
    label: "Accès",
    icon: KeyRound,
    title: "Vos identifiants de connexion",
    text: "Le lien d’activation de votre compte arrivera à cette adresse.",
    fields: ["email", "password", "consent"],
  },
];
const LAST = STEPS.length - 1;
const FIELDS = STEPS.flatMap((s) => s.fields);
const stepOf = (field: string) => STEPS.findIndex((s) => s.fields.includes(field as Field));

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "false";

function check(v: Values, fields: Field[]): Errors {
  const errors: Errors = {};
  for (const field of fields) {
    const problem =
      field === "lastName" ? nameProblem(v.lastName, "nom")
      : field === "firstName" ? nameProblem(v.firstName, "prénom")
      : field === "filiere" ? (FILIERE_OPTIONS.some((o) => o.value === v.filiere) ? null : "Choisissez votre filière.")
      : field === "email" ? emailProblem(v.email)
      : field === "password" ? passwordProblem(v.password)
      : v.consent ? null : "Cochez cette case pour créer votre compte.";
    if (problem) errors[field] = problem;
  }
  return errors;
}

/** Ce que contient vraiment le formulaire, remplissage automatique du navigateur compris. */
function read(form: HTMLFormElement): Values {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "");
  return {
    lastName: text("lastName"),
    firstName: text("firstName"),
    filiere: text("filiere"),
    email: text("email"),
    password: text("password"),
    consent: data.get("consent") === "on",
  };
}

function focusField(form: HTMLFormElement | null, field: Field) {
  const target =
    field === "filiere"
      ? form?.querySelector<HTMLInputElement>('input[name="filiere-carte"]:checked') ?? form?.querySelector<HTMLInputElement>('input[name="filiere-carte"]')
      : form?.querySelector<HTMLElement>(`#${field}`);
  target?.focus();
}

/**
 * Inscription en trois étapes : identité, filière, identifiants. Une carte étudiant se remplit
 * pendant la saisie. Les champs restent non contrôlés (React 19 vide le formulaire après l'envoi) :
 * leur valeur par défaut suit la saisie, si bien qu'un refus du serveur ne fait rien perdre.
 */
export function RegisterForm({ defaultFiliere = "", year }: { defaultFiliere?: string; year: string }) {
  const [state, action] = useActionState(signUp, {});
  const formRef = useRef<HTMLFormElement>(null);
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);
  const moved = useRef(false);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"right" | "left">("right");
  const [reached, setReached] = useState(0);
  const [shake, setShake] = useState(false);
  const [tab, setTab] = useState(() => Math.max(0, FILIERE_GROUPS.findIndex((g) => g.options.some((o) => o.value === defaultFiliere))));
  const [values, setValues] = useState<Values>({ lastName: "", firstName: "", filiere: defaultFiliere, email: "", password: "", consent: false });
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends Field>(field: K, value: Values[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    // Une erreur affichée disparaît dès que la saisie redevient correcte.
    if (errors[field]) setErrors((e) => ({ ...e, [field]: check(next, [field])[field] }));
  };

  const show = (target: number) => {
    moved.current = true;
    setDirection(target >= step ? "right" : "left");
    setStep(target);
  };

  const wobble = () => {
    setShake(false);
    requestAnimationFrame(() => setShake(true));
  };

  const refuse = (found: Errors) => {
    setErrors((e) => ({ ...e, ...found }));
    wobble();
    const target = STEPS.findIndex((s) => s.fields.some((f) => found[f]));
    if (target !== step) show(target);
    else focusField(formRef.current, STEPS[target].fields.find((f) => found[f])!);
  };

  const advance = (target: number) => {
    if (!formRef.current) return;
    const fields = STEPS.slice(step, target).flatMap((s) => s.fields);
    const found = check(read(formRef.current), fields);
    if (Object.keys(found).length) return refuse(found);
    setReached((r) => Math.max(r, target));
    show(target);
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    // Entrée ou « Continuer » avant la dernière étape : on avance, rien n'est envoyé.
    if (step < LAST) {
      event.preventDefault();
      advance(step + 1);
      return;
    }
    const found = check(read(event.currentTarget), FIELDS);
    if (Object.keys(found).length) {
      event.preventDefault();
      refuse(found);
    }
  };

  // Le titre de la nouvelle étape reçoit le focus : il est annoncé, et ramené à l'écran sur téléphone.
  useEffect(() => {
    if (moved.current) headings.current[step]?.focus();
  }, [step]);

  // Refus du serveur : le mot de passe est à ressaisir, le champ en cause est désigné.
  useEffect(() => {
    if (!state.error) return;
    setValues((v) => ({ ...v, password: "" }));
    const target = state.field ? stepOf(state.field) : -1;
    if (target < 0) return;
    setErrors({ [state.field as Field]: state.error });
    setShake(true);
    if (target === LAST) {
      focusField(formRef.current, state.field as Field);
    } else {
      moved.current = true;
      setDirection("left");
      setStep(target);
    }
  }, [state]);

  if (state.success) return <Welcome values={values} email={state.values?.email ?? values.email} year={year} />;

  const panels = [
    <div key="identite" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="lastName" label="Nom" icon={UserRound} value={values.lastName} error={errors.lastName}
          ok={!nameProblem(values.lastName, "nom")} onValue={(v) => set("lastName", v)}
          autoComplete="family-name" autoCapitalize="characters" maxLength={60} placeholder="Ex. : AMEGAH"
        />
        <TextField
          id="firstName" label="Prénom(s)" icon={UserRound} value={values.firstName} error={errors.firstName}
          ok={!nameProblem(values.firstName, "prénom")} onValue={(v) => set("firstName", v)}
          autoComplete="given-name" autoCapitalize="words" maxLength={60} placeholder="Ex. : Kossi Jean"
        />
      </div>
      {!nameProblem(values.firstName, "prénom") && (
        <p className="flex animate-fade-up items-center gap-2.5 rounded-xl bg-highlight/10 px-3.5 py-2.5 text-sm">
          <Sparkles aria-hidden className="h-4 w-4 shrink-0 text-highlight" />
          <span>
            Enchanté, <b>{cleanName(values.firstName).split(" ")[0]}</b> ! Votre carte prend forme juste au-dessus.
          </span>
        </p>
      )}
    </div>,
    <FiliereChooser
      key="filiere" value={values.filiere} error={errors.filiere} tab={tab} onTab={setTab}
      onChange={(v) => set("filiere", v)}
    />,
    <div key="acces" className="space-y-5">
      <TextField
        id="email" label="Adresse email" icon={AtSign} value={values.email} error={errors.email}
        ok={!emailProblem(values.email)} onValue={(v) => set("email", v)}
        type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={200}
        placeholder="prenom.nom@exemple.com"
      />
      <PasswordInput value={values.password} error={errors.password} onValue={(v) => set("password", v)} />
      <Consent checked={values.consent} error={errors.consent} onChange={(v) => set("consent", v)} />
    </div>,
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Inscription · Espace étudiant</p>
        <h1 className="mt-2 font-display text-[1.75rem] font-extrabold leading-tight [font-stretch:105%] sm:text-[2.1rem]">
          Créez votre compte étudiant
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">Trois étapes, deux minutes. Votre carte se remplit au fil de la saisie.</p>
      </header>

      <StudentCard values={values} year={year} />

      <form ref={formRef} action={action} onSubmit={onSubmit} noValidate className="space-y-6">
        <Stepper step={step} reached={reached} onSelect={(i) => (i < step ? show(i) : advance(i))} />
        <input type="hidden" name="filiere" value={values.filiere} />

        {STEPS.map((s, i) => (
          <section
            key={s.label}
            hidden={i !== step}
            aria-labelledby={`etape-${i}`}
            className={direction === "right" ? "animate-step-in-right" : "animate-step-in-left"}
          >
            <div
              className={cn(i === step && shake && "animate-shake")}
              onAnimationEnd={(e) => e.target === e.currentTarget && setShake(false)}
            >
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Étape {i + 1} sur {STEPS.length}
              </p>
              <h2
                id={`etape-${i}`}
                ref={(el) => {
                  headings.current[i] = el;
                }}
                tabIndex={-1}
                className="mt-1 scroll-mt-24 font-display text-xl font-extrabold outline-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-[1.35rem]"
              >
                {s.title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              <div className="mt-5">{panels[i]}</div>
            </div>
          </section>
        ))}

        {state.error && !state.field && (
          <Alert variant="destructive" role="alert" className="animate-fade-in">
            <AlertCircle aria-hidden className="h-4 w-4" />
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" onClick={() => show(step - 1)} className="h-12 gap-2 rounded-xl px-4">
              <ArrowLeft aria-hidden className="h-4 w-4" />
              Retour
            </Button>
          )}
          <NextButton last={step === LAST} />
        </div>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5 shrink-0 text-success" />
          Vos informations servent uniquement au suivi de votre formation.
        </p>
      </form>
    </div>
  );
}

function NextButton({ last }: { last: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="group h-12 flex-1 gap-2 rounded-xl text-[0.95rem]">
      {pending ? (
        <>
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
          Création du compte…
        </>
      ) : (
        <>
          {last ? "Créer mon compte" : "Continuer"}
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </>
      )}
    </Button>
  );
}

function Stepper({ step, reached, onSelect }: { step: number; reached: number; onSelect: (step: number) => void }) {
  return (
    <ol aria-label="Étapes de l’inscription" className="relative grid grid-cols-3">
      <span aria-hidden className="absolute left-[16.67%] right-[16.67%] top-[1.125rem] h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-border">
        <span
          className="block h-full origin-left rounded-full bg-primary transition-transform duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `scaleX(${step / LAST})` }}
        />
      </span>
      {STEPS.map((s, i) => {
        const done = i < step;
        const current = i === step;
        const open = i <= reached;
        const Icon = done ? Check : s.icon;
        return (
          <li key={s.label} className="relative flex justify-center">
            <button
              type="button"
              onClick={() => onSelect(i)}
              disabled={!open || current}
              aria-current={current ? "step" : undefined}
              className="flex flex-col items-center gap-1.5 rounded-lg px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
            >
              <span
                className={cn(
                  "relative grid h-9 w-9 place-items-center rounded-full border-2 bg-card transition-all duration-500",
                  done && "border-primary bg-primary text-primary-foreground",
                  current && "border-primary text-primary ring-4 ring-primary/15",
                  !done && !current && (open ? "border-primary/50 text-primary hover:border-primary" : "border-border text-muted-foreground"),
                )}
              >
                {current && <span aria-hidden className="absolute -inset-0.5 animate-pulse-ring rounded-full border-2 border-primary/60" />}
                <Icon aria-hidden className={cn("h-4 w-4", done && "animate-scale-in")} strokeWidth={done ? 3 : 2} />
              </span>
              <span className={cn("text-xs font-bold transition-colors", done || current ? "text-foreground" : "text-muted-foreground")}>
                {s.label}
                <span className="sr-only">{done ? " (terminée)" : current ? " (en cours)" : ""}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error)
    return (
      <p id={`${id}-erreur`} role="alert" className="flex animate-fade-in items-start gap-1.5 text-xs font-semibold text-destructive">
        <AlertCircle aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
        {error}
      </p>
    );
  if (hint) return <p id={`${id}-aide`} className="text-xs text-muted-foreground">{hint}</p>;
  return null;
}

function TextField({
  id, label, icon: Icon, value, error, ok, hint, onValue, className, ...props
}: {
  id: Field;
  label: string;
  icon: LucideIcon;
  value: string;
  error?: string;
  ok?: boolean;
  hint?: string;
  onValue: (value: string) => void;
} & Omit<React.ComponentProps<typeof Input>, "id" | "name" | "value" | "defaultValue" | "onChange">) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="group relative">
        <Icon
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
            error ? "text-destructive" : "text-muted-foreground group-focus-within:text-primary",
          )}
        />
        <Input
          id={id}
          name={id}
          defaultValue={value}
          onChange={(e) => onValue(e.target.value)}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-erreur` : hint ? `${id}-aide` : undefined}
          className={cn(
            "h-12 rounded-xl pl-10 pr-10 text-[0.95rem] shadow-sm transition-[box-shadow,border-color] focus-visible:border-primary/50",
            error && "border-destructive focus-visible:ring-destructive",
            className,
          )}
          {...props}
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className={cn(
            "pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-success transition-all duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)]",
            ok && !error ? "scale-100 opacity-100" : "scale-50 opacity-0",
          )}
        />
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

function FiliereChooser({
  value, error, tab, onTab, onChange,
}: { value: string; error?: string; tab: number; onTab: (tab: number) => void; onChange: (value: string) => void }) {
  const group = FILIERE_GROUPS[tab];
  const info = FILIERE_OPTIONS.find((o) => o.value === value);
  const odd = group.options.length % 2 === 1;

  const keys = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (tab + (event.key === "ArrowRight" ? 1 : -1) + FILIERE_GROUPS.length) % FILIERE_GROUPS.length;
    onTab(next);
    document.getElementById(`onglet-${FILIERE_GROUPS[next].id}`)?.focus();
  };

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Familles de formations" onKeyDown={keys} className="relative grid grid-cols-3 rounded-xl bg-muted p-1">
        <span
          aria-hidden
          className="absolute bottom-1 left-1 top-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-card shadow-soft transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(${tab * 100}%)` }}
        />
        {FILIERE_GROUPS.map((g, i) => {
          const active = i === tab;
          const holds = g.options.some((o) => o.value === value);
          return (
            <button
              key={g.id}
              id={`onglet-${g.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="filieres-cartes"
              tabIndex={active ? 0 : -1}
              onClick={() => onTab(i)}
              className={cn(
                "relative z-10 rounded-lg px-1 py-1.5 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="flex items-center justify-center gap-1.5 text-[13px] font-bold sm:text-sm">
                <span className="sm:hidden">{g.tabShort}</span>
                <span className="hidden sm:inline">{g.tab}</span>
                {holds && (
                  <span className="h-1.5 w-1.5 animate-scale-in rounded-full bg-primary">
                    <span className="sr-only">(votre choix)</span>
                  </span>
                )}
              </span>
              <span className="block text-[10.5px] font-medium opacity-80">{g.hint}</span>
            </button>
          );
        })}
      </div>

      <div key={group.id} id="filieres-cartes" role="tabpanel" aria-labelledby={`onglet-${group.id}`}>
        <div role="radiogroup" aria-label={group.label} aria-describedby={error ? "filiere-erreur" : undefined} className="grid grid-cols-2 gap-3">
          {group.options.map((o, i) => (
            <FiliereCard
              key={o.slug}
              option={o}
              index={i}
              wide={odd && i === group.options.length - 1}
              selected={o.value === value}
              onSelect={onChange}
            />
          ))}
        </div>
      </div>

      <div
        aria-live="polite"
        className={cn(
          "flex min-h-[3.4rem] items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-300",
          info ? "border-primary/30 bg-primary/5" : "border-dashed",
        )}
      >
        {info ? (
          <>
            <GraduationCap aria-hidden className="h-5 w-5 shrink-0 text-primary" />
            <span key={info.slug} className="min-w-0 flex-1 animate-fade-in">
              <span className="block truncate text-sm font-bold">{info.value}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {info.level} · {info.duration}
              </span>
            </span>
            <Link
              href={`/formations/${info.slug}`}
              target="_blank"
              className="inline-flex shrink-0 items-center gap-1 rounded text-xs font-bold text-primary underline-offset-4 hover:underline"
            >
              Programme
              <ExternalLink aria-hidden className="h-3 w-3" />
              <span className="sr-only"> (nouvel onglet)</span>
            </Link>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">Aucune filière choisie pour l’instant.</span>
        )}
      </div>
      <FieldMessage id="filiere" error={error} />
    </div>
  );
}

function FiliereCard({
  option, index, wide, selected, onSelect,
}: { option: FiliereOption; index: number; wide: boolean; selected: boolean; onSelect: (value: string) => void }) {
  return (
    <label className={cn("group relative block animate-fade-up cursor-pointer", wide && "col-span-2")} style={{ animationDelay: `${index * 60}ms` }}>
      <input
        type="radio"
        name="filiere-carte"
        value={option.value}
        defaultChecked={selected}
        onChange={() => onSelect(option.value)}
        className="peer sr-only"
      />
      <span
        className={cn(
          "relative block overflow-hidden rounded-xl ring-offset-2 ring-offset-background transition-all duration-300",
          wide ? "aspect-[32/11]" : "aspect-[16/11]",
          selected ? "shadow-lift ring-[3px] ring-primary" : "shadow-soft hover:-translate-y-1 hover:shadow-lift",
          "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring",
        )}
      >
        <Photo
          name={option.photo}
          alt=""
          sizes={wide ? "(min-width: 640px) 420px, 92vw" : "(min-width: 640px) 210px, 46vw"}
          className={cn("transition-transform duration-700 ease-out", selected ? "scale-110" : "group-hover:scale-105")}
        />
        <span className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/40 to-ink/5" />
        <span
          className={cn(
            "absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/35 to-transparent transition-opacity duration-300",
            selected ? "opacity-100" : "opacity-0",
          )}
        />
        <span
          className={cn(
            "absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-highlight text-highlight-foreground shadow-md transition-all duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)]",
            selected ? "scale-100 opacity-100" : "scale-0 opacity-0",
          )}
        >
          <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={3.5} />
        </span>
        <span className="absolute inset-x-3 bottom-2.5 text-left">
          <span className="block font-display text-[0.92rem] font-extrabold leading-tight text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.35)]">
            {option.short}
          </span>
          {wide && (
            <span className="mt-0.5 block text-[11px] font-medium text-white/80">
              {option.level} · {option.duration}
            </span>
          )}
        </span>
      </span>
    </label>
  );
}

const METER = [
  { label: "Trop court", tone: "bg-destructive", text: "text-destructive" },
  { label: "Faible", tone: "bg-destructive", text: "text-destructive" },
  { label: "Correct", tone: "bg-warning", text: "text-warning" },
  { label: "Bon", tone: "bg-success/80", text: "text-success" },
  { label: "Excellent", tone: "bg-success", text: "text-success" },
];

function PasswordInput({ value, error, onValue }: { value: string; error?: string; onValue: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const score = strengthOf(value);
  const meter = METER[score];
  return (
    <div className="space-y-2">
      <Label htmlFor="password">Mot de passe</Label>
      <div className="group relative">
        <LockKeyhole
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
            error ? "text-destructive" : "text-muted-foreground group-focus-within:text-primary",
          )}
        />
        <Input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          defaultValue=""
          required
          minLength={8}
          maxLength={72}
          onChange={(e) => onValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "password-erreur password-solidite" : "password-solidite"}
          className={cn(
            "h-12 rounded-xl pl-10 pr-12 text-[0.95rem] shadow-sm transition-[box-shadow,border-color] focus-visible:border-primary/50",
            error && "border-destructive focus-visible:ring-destructive",
          )}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? <EyeOff aria-hidden className="h-4 w-4" /> : <Eye aria-hidden className="h-4 w-4" />}
        </button>
      </div>
      <FieldMessage id="password" error={error} />
      <div id="password-solidite" className="space-y-2.5 pt-0.5">
        <div className="flex items-center gap-3">
          <div aria-hidden className="grid flex-1 grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className="h-1.5 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn(
                    "block h-full origin-left rounded-full transition-[transform,background-color] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
                    meter.tone,
                    value && score >= n ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </span>
            ))}
          </div>
          <span aria-live="polite" className={cn("min-w-[4.5rem] text-right text-xs font-bold", meter.text)}>
            {value ? meter.label : ""}
          </span>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {passwordChecks(value).map((c) => (
            <li
              key={c.label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors duration-300",
                c.ok ? "border-success/40 bg-success/10 text-success" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid h-3.5 w-3.5 place-items-center rounded-full transition-colors duration-300",
                  c.ok ? "bg-success text-success-foreground" : "border border-current",
                )}
              >
                {c.ok && <Check aria-hidden className="h-2.5 w-2.5 animate-scale-in" strokeWidth={4} />}
              </span>
              {c.label}
              <span className="sr-only">{c.ok ? " : respecté" : " : pas encore"}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Consent({ checked, error, onChange }: { checked: boolean; error?: string; onChange: (checked: boolean) => void }) {
  return (
    <div className="space-y-1.5">
      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors duration-300",
          checked ? "border-primary/40 bg-primary/5" : "bg-card hover:border-primary/30",
          error && "border-destructive",
        )}
      >
        <input
          id="consent"
          type="checkbox"
          name="consent"
          defaultChecked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "consent-erreur" : undefined}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            "mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors duration-200",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
            checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
          )}
        >
          <Check
            className={cn("h-3.5 w-3.5 transition-transform duration-200 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)]", checked ? "scale-100" : "scale-0")}
            strokeWidth={3.5}
          />
        </span>
        <span className="text-muted-foreground">
          J’ai lu la{" "}
          <Link href="/confidentialite" target="_blank" className="font-semibold text-primary underline underline-offset-4">
            politique de confidentialité
          </Link>{" "}
          et j’accepte le traitement de mes données pour le suivi de ma formation.
        </span>
      </label>
      <FieldMessage id="consent" error={error} />
    </div>
  );
}

/** Aperçu de la carte étudiant, rempli pendant la saisie ; il s'incline sous la souris. */
function StudentCard({ values, year, done = false }: { values: Values; year: string; done?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const info = FILIERE_OPTIONS.find((o) => o.value === values.filiere);
  const first = cleanName(values.firstName);
  const last = cleanName(values.lastName).toLocaleUpperCase("fr-FR");
  const name = [first, last].filter(Boolean).join(" ");
  const initials = `${first.charAt(0)}${last.charAt(0)}`.toLocaleUpperCase("fr-FR");
  const email = values.email.trim();

  const tilt = (event: React.PointerEvent<HTMLDivElement>) => {
    const card = ref.current;
    if (!card || event.pointerType !== "mouse" || still()) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(2)}deg`);
    card.style.setProperty("--rx", `${((0.5 - y) * 8).toFixed(2)}deg`);
    card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  };
  const rest = () => {
    for (const p of ["--rx", "--ry", "--gx", "--gy"]) ref.current?.style.removeProperty(p);
  };

  return (
    <div aria-hidden onPointerMove={tilt} onPointerLeave={rest}>
      <div ref={ref} className="student-card ink-texture relative isolate overflow-hidden rounded-2xl bg-ink text-white shadow-lift ring-1 ring-white/10">
        {info ? (
          // La photo de la filière se fond dans la carte par un masque : aucune ligne de raccord.
          <div
            key={info.slug}
            className="absolute inset-y-0 right-0 w-[64%] animate-fade-in [mask-image:linear-gradient(to_right,transparent,black_75%)]"
          >
            <Photo name={info.photo} alt="" sizes="300px" />
            <span className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/45 to-ink/35" />
          </div>
        ) : (
          <LogoMark tone="clair" className="absolute -right-8 top-1/2 h-[150%] w-auto -translate-y-1/2 opacity-[0.07]" />
        )}

        <div className="relative z-[2] flex flex-col gap-4 p-4 pb-5 sm:p-5 sm:pb-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <LogoMark tone="clair" className="h-8 w-auto shrink-0" />
              <div className="min-w-0 leading-tight">
                <p className="text-balance font-display text-[0.76rem] font-extrabold leading-[1.15] tracking-wide sm:text-[0.8rem]">Institut Polytechnique Jameson</p>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-white/60">Carte étudiant</p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold backdrop-blur-sm">
              {year}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <span
              className={cn(
                "grid h-14 w-14 shrink-0 place-items-center rounded-xl font-display text-xl font-extrabold shadow-md transition-colors duration-500",
                initials ? "bg-highlight text-highlight-foreground" : "bg-white/10 text-white/50",
              )}
            >
              {initials || <UserRound className="h-6 w-6" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("line-clamp-2 break-words font-display text-lg font-extrabold leading-tight sm:text-xl", !name && "text-white/35")}>
                {name || "Prénom NOM"}
              </p>
              <p key={info?.slug ?? "aucune"} className={cn("mt-1 truncate text-sm font-semibold", info ? "animate-fade-up text-highlight" : "text-white/35")}>
                {info?.value ?? "Filière à choisir"}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2.5 font-mono text-[10.5px] text-white/60">
            <span className={cn("truncate", !email && "text-white/35")}>{email || "votre.adresse@email.com"}</span>
            {done ? (
              <span className="inline-flex shrink-0 items-center gap-1 font-bold text-highlight">
                <Check className="h-3 w-3" strokeWidth={3.5} />
                Compte créé
              </span>
            ) : (
              <span className="shrink-0">Lomé · Togo</span>
            )}
          </div>
        </div>
        <Kente seed="carte-etudiant" height={5} className="absolute inset-x-0 bottom-0 z-[2]" />
      </div>
    </div>
  );
}

const BURST = ["hsl(var(--primary))", "hsl(var(--highlight))", "hsl(var(--success))"];
const AFTER = [
  "Ouvrez l’email d’activation et cliquez sur le lien.",
  "Connectez-vous avec votre adresse email et votre mot de passe.",
  "Retrouvez vos cours en ligne, votre emploi du temps et vos notes.",
];

function Welcome({ values, email, year }: { values: Values; email: string; year: string }) {
  const first = cleanName(values.firstName).split(" ")[0];
  return (
    <div role="status" className="space-y-6">
      <div className="text-center">
        <div className="relative mx-auto grid h-20 w-20 place-items-center">
          <span aria-hidden className="success-burst absolute inset-0">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ "--a": `${i * 30}deg`, background: BURST[i % BURST.length] } as React.CSSProperties} />
            ))}
          </span>
          <span aria-hidden className="absolute inset-0 animate-scale-in rounded-full bg-success/15" />
          <span aria-hidden className="absolute inset-2.5 animate-scale-in rounded-full bg-success/20 [animation-delay:120ms]" />
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="success-check relative h-10 w-10 text-success"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
          </svg>
        </div>
        <h1 className="mt-5 font-display text-[1.75rem] font-extrabold leading-tight sm:text-3xl">
          {first ? `Bienvenue à l’IPJ, ${first} !` : "Bienvenue à l’IPJ !"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Votre compte est créé. Un lien d’activation vient d’être envoyé à <b className="break-all text-foreground">{email}</b>.
        </p>
      </div>

      <div className="animate-fade-up [animation-delay:200ms]">
        <StudentCard values={values} year={year} done />
      </div>

      <ol className="space-y-3 rounded-2xl border bg-card p-4 text-sm shadow-soft sm:p-5">
        {AFTER.map((text, i) => (
          <li key={text} className="flex animate-fade-up items-start gap-3" style={{ animationDelay: `${400 + i * 120}ms` }}>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">{i + 1}</span>
            <span className="pt-0.5">{text}</span>
          </li>
        ))}
      </ol>

      <Button asChild size="lg" className="group h-12 w-full gap-2 rounded-xl">
        <Link href="/connexion">
          Aller à la connexion
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </Button>
      <p className="text-center text-xs text-muted-foreground">Rien reçu après quelques minutes ? Regardez dans les courriers indésirables.</p>
    </div>
  );
}
