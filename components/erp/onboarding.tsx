"use client";

import { ArrowLeft, ArrowRight, Building2, Check, HeartHandshake, KeyRound, Loader2, Minus, Plus, School, ShieldCheck, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { fieldClass } from "@/lib/erp/styles";
import { Button } from "@/components/ui/button";
import { acceptCode, createSchool, founderSignUp, previewCode, registerWithCode, type SchoolInput } from "@/lib/actions/onboarding";
import { cn } from "@/lib/utils";

type Choice = "ecole" | "personnel" | "parent";
type Preview = { establishment: string; given_names: string; role: string | null; kind: "staff" | "student" | "parent"; children: string[] };
type Cycle = { key: string; name: string; kind: string; on: boolean; registration: number; tuition: number; levels: { name: string; classes: number }[] };

const CHOICES: { id: Choice; title: string; who: string; text: string; icon: typeof School }[] = [
  { id: "ecole", title: "Créer une école", who: "Fondateur · Direction", text: "Votre établissement est prêt en quelques minutes : classes, matières, frais et année scolaire.", icon: School },
  { id: "personnel", title: "Rejoindre", who: "Personnel", text: "Enseignant, secrétariat, comptabilité… saisissez le code remis par l'administration.", icon: UserRoundCheck },
  { id: "parent", title: "Accès parent", who: "Familles · Étudiants", text: "Suivez notes, absences, factures et messages avec le code donné par l'école.", icon: HeartHandshake },
];

const KINDS = [
  { value: "primaire", label: "École primaire" }, { value: "secondaire", label: "Collège / lycée" }, { value: "groupe", label: "Groupe scolaire (maternelle → lycée)" },
  { value: "maternelle", label: "École maternelle" }, { value: "professionnel", label: "Formation professionnelle" }, { value: "superieur", label: "Enseignement supérieur" },
];

const PRESETS: Omit<Cycle, "on">[] = [
  { key: "maternelle", name: "Maternelle", kind: "preschool", registration: 10000, tuition: 60000, levels: ["Petite section", "Moyenne section", "Grande section"].map((name) => ({ name, classes: 1 })) },
  { key: "primaire", name: "Primaire", kind: "primary", registration: 10000, tuition: 75000, levels: ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"].map((name) => ({ name, classes: 1 })) },
  { key: "college", name: "Collège", kind: "lower_secondary", registration: 15000, tuition: 120000, levels: ["6e", "5e", "4e", "3e"].map((name) => ({ name, classes: 2 })) },
  { key: "lycee", name: "Lycée", kind: "upper_secondary", registration: 20000, tuition: 150000, levels: ["2nde", "1re", "Tle"].map((name) => ({ name, classes: 2 })) },
  { key: "pro", name: "Formation professionnelle", kind: "vocational", registration: 25000, tuition: 250000, levels: ["1re année", "2e année", "3e année"].map((name) => ({ name, classes: 1 })) },
  { key: "sup", name: "Licence", kind: "higher", registration: 50000, tuition: 450000, levels: ["L1", "L2", "L3"].map((name) => ({ name, classes: 1 })) },
];
const BY_KIND: Record<string, string[]> = {
  primaire: ["primaire"], secondaire: ["college", "lycee"], groupe: ["maternelle", "primaire", "college", "lycee"], maternelle: ["maternelle"], professionnel: ["pro"], superieur: ["sup"],
};
const cyclesFor = (kind: string): Cycle[] => PRESETS.map((p) => ({ ...p, levels: p.levels.map((l) => ({ ...l })), on: (BY_KIND[kind] ?? []).includes(p.key) }));
const money = (n: number) => `${n.toLocaleString("fr-FR")} F`;

function Steps({ step, labels }: { step: number; labels: string[] }) {
  return (
    <ol className="mb-6 flex flex-wrap items-center gap-2 text-sm">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2">
          <span className={cn("grid h-7 w-7 place-items-center rounded-full text-xs font-bold", i < step ? "bg-success text-success-foreground" : i === step ? "bg-ink text-ink-foreground" : "bg-muted text-muted-foreground")}>
            {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <span className={cn("font-semibold", i === step ? "text-foreground" : "text-muted-foreground")}>{l}</span>
          {i < labels.length - 1 && <span aria-hidden className="mx-1 h-px w-6 bg-border" />}
        </li>
      ))}
    </ol>
  );
}

function Alert({ tone = "bad", children }: { tone?: "bad" | "good"; children: React.ReactNode }) {
  return <p role={tone === "bad" ? "alert" : "status"} className={cn("rounded-md border px-3 py-2 text-sm", tone === "bad" ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-foreground")}>{children}</p>;
}

function SchoolWizard({ logged, ownsTenant }: { logged: boolean; ownsTenant: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [account, setAccount] = useState({ name: "", email: "", password: "" });
  const [step, setStep] = useState(0);
  const [school, setSchool] = useState({ name: "", code: "", kind: "secondaire", city: "Lomé", phone: "", motto: "" });
  const [cycles, setCycles] = useState<Cycle[]>(() => cyclesFor("secondaire"));
  const classes = cycles.filter((c) => c.on).reduce((n, c) => n + c.levels.reduce((m, l) => m + l.classes, 0), 0);

  if (ownsTenant) {
    return <Alert>Vous avez déjà créé un établissement avec ce compte. Pour en ajouter un autre au même groupe, contactez l’administrateur de la plateforme.</Alert>;
  }

  if (!logged) {
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setError(null); start(async () => {
        const res = await founderSignUp(account);
        if (!res.ok) setError(res.message ?? "Échec.");
        else if (res.next) router.push(res.next);
        else setNotice(res.message ?? null);
      }); }}>
        <p className="text-sm text-muted-foreground">Commencez par votre compte personnel : il deviendra l’administrateur de l’école. Une adresse e-mail confirmée est nécessaire.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">Nom complet<input required autoComplete="name" value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
          <label className="text-sm font-semibold">Adresse e-mail<input required type="email" autoComplete="email" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
          <label className="text-sm font-semibold">Mot de passe<input required type="password" minLength={10} autoComplete="new-password" value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} className={cn(fieldClass, "mt-1.5")} />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">10 caractères au moins.</span></label>
        </div>
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="good">{notice}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Créer mon compte</Button>
          <Link href="/connexion?next=%2Fdemarrage%3Fchoix%3Decole" className="text-sm font-semibold text-primary hover:underline">J’ai déjà un compte</Link>
        </div>
      </form>
    );
  }

  const payload: SchoolInput = {
    ...school,
    structure: cycles.filter((c) => c.on).map((c) => ({ name: c.name, kind: c.kind, registration: c.registration, tuition: c.tuition, levels: c.levels })),
  };
  const submit = () => start(async () => {
    setError(null);
    const res = await createSchool(payload);
    if (!res.ok) { setError(res.message ?? "Création impossible."); return; }
    router.push(res.next ?? "/erp");
    router.refresh();
  });
  const setCycle = (i: number, fn: (c: Cycle) => void) => setCycles((all) => all.map((c, j) => { if (j !== i) return c; const n = { ...c, levels: c.levels.map((l) => ({ ...l })) }; fn(n); return n; }));

  return (
    <div>
      <Steps step={step} labels={["Nouvel établissement", "Classes et frais", "Vérification"]} />
      {step === 0 && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setStep(1); }}>
          <div className="grid gap-4 sm:grid-cols-6">
            <label className="text-sm font-semibold sm:col-span-4">Nom de l’école<input required minLength={3} maxLength={120} placeholder="Collège Les Palmiers" value={school.name} onChange={(e) => setSchool({ ...school, name: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
            <label className="text-sm font-semibold sm:col-span-2">Sigle<input required minLength={2} maxLength={8} placeholder="CLP" value={school.code} onChange={(e) => setSchool({ ...school, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} className={cn(fieldClass, "mt-1.5 font-mono uppercase tracking-wider")} />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">Sur les matricules et les reçus.</span></label>
            <label className="text-sm font-semibold sm:col-span-3">Type d’établissement
              <select value={school.kind} onChange={(e) => { setSchool({ ...school, kind: e.target.value }); setCycles(cyclesFor(e.target.value)); }} className={cn(fieldClass, "mt-1.5")}>
                {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </select></label>
            <label className="text-sm font-semibold sm:col-span-3">Ville<input value={school.city} onChange={(e) => setSchool({ ...school, city: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
            <label className="text-sm font-semibold sm:col-span-3">Téléphone<input type="tel" placeholder="+228 90 00 00 00" value={school.phone} onChange={(e) => setSchool({ ...school, phone: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
            <label className="text-sm font-semibold sm:col-span-3">Devise (facultatif)<input placeholder="Travail · Discipline · Réussite" value={school.motto} onChange={(e) => setSchool({ ...school, motto: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
          </div>
          <div className="flex justify-end border-t pt-4"><Button type="submit">Continuer <ArrowRight className="h-4 w-4" /></Button></div>
        </form>
      )}
      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Cochez les cycles, ajustez le nombre de classes par niveau et les frais annuels. Tout reste modifiable ensuite.</p>
          {cycles.map((c, i) => (
            <div key={c.key} className={cn("rounded-lg border transition-colors", c.on ? "border-primary/40 bg-card" : "bg-muted/30")}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                <input type="checkbox" checked={c.on} onChange={() => setCycle(i, (x) => { x.on = !x.on; })} className="h-4 w-4 accent-[hsl(var(--primary))]" />
                <span className="font-bold">{c.name}</span>
                {c.on && <span className="ml-auto text-xs text-muted-foreground">{c.levels.reduce((n, l) => n + l.classes, 0)} classe(s)</span>}
              </label>
              {c.on && (
                <div className="grid gap-4 border-t px-4 py-3 lg:grid-cols-[minmax(0,1fr)_260px]">
                  <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {c.levels.map((l, j) => (
                      <li key={l.name} className="flex items-center justify-between gap-2 rounded-md border bg-background px-3 py-1.5">
                        <span className="text-sm font-semibold">{l.name}</span>
                        <span className="flex items-center gap-1">
                          <button type="button" aria-label={`Une classe de moins en ${l.name}`} onClick={() => setCycle(i, (x) => { x.levels[j].classes = Math.max(0, x.levels[j].classes - 1); })} className="grid h-6 w-6 place-items-center rounded border hover:bg-muted"><Minus className="h-3 w-3" /></button>
                          <span className="w-5 text-center text-sm font-bold tabular-nums">{l.classes}</span>
                          <button type="button" aria-label={`Une classe de plus en ${l.name}`} onClick={() => setCycle(i, (x) => { x.levels[j].classes = Math.min(12, x.levels[j].classes + 1); })} className="grid h-6 w-6 place-items-center rounded border hover:bg-muted"><Plus className="h-3 w-3" /></button>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
                    <label className="text-xs font-semibold">Inscription (FCFA)<input inputMode="numeric" value={c.registration} onChange={(e) => setCycle(i, (x) => { x.registration = Number(e.target.value.replace(/\D/g, "")) || 0; })} className={cn(fieldClass, "mt-1 h-9 tabular-nums")} /></label>
                    <label className="text-xs font-semibold">Scolarité annuelle (FCFA)<input inputMode="numeric" value={c.tuition} onChange={(e) => setCycle(i, (x) => { x.tuition = Number(e.target.value.replace(/\D/g, "")) || 0; })} className={cn(fieldClass, "mt-1 h-9 tabular-nums")} /></label>
                    <p className="col-span-2 text-xs text-muted-foreground lg:col-span-1">Payable en 3 tranches : octobre, janvier, avril.</p>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div className="flex justify-between border-t pt-4">
            <Button variant="ghost" onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" /> Retour</Button>
            <Button disabled={classes === 0} onClick={() => setStep(2)}>Continuer <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="space-y-5">
          <dl className="grid overflow-hidden rounded-lg border sm:grid-cols-3">
            <div className="border-b px-4 py-3 sm:border-b-0 sm:border-r"><dt className="text-xs font-semibold text-muted-foreground">Établissement</dt><dd className="font-bold">{school.name} <span className="font-mono text-xs text-muted-foreground">{school.code}</span></dd></div>
            <div className="border-b px-4 py-3 sm:border-b-0 sm:border-r"><dt className="text-xs font-semibold text-muted-foreground">Classes</dt><dd className="font-bold tabular-nums">{classes}</dd></div>
            <div className="px-4 py-3"><dt className="text-xs font-semibold text-muted-foreground">Essai gratuit</dt><dd className="font-bold">30 jours</dd></div>
          </dl>
          <ul className="space-y-2 text-sm">
            {cycles.filter((c) => c.on).map((c) => (
              <li key={c.key} className="flex flex-wrap justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                <span><b>{c.name}</b> · {c.levels.filter((l) => l.classes > 0).map((l) => (l.classes > 1 ? `${l.name} ×${l.classes}` : l.name)).join(", ")}</span>
                <span className="tabular-nums text-muted-foreground">{money(c.registration)} + {money(c.tuition)} / an</span>
              </li>
            ))}
          </ul>
          <p className="flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />La plateforme crée aussi l’année scolaire, trois trimestres, les matières usuelles, les créneaux horaires et le plan comptable. Vous devenez administrateur.</p>
          {error && <Alert>{error}</Alert>}
          <div className="flex justify-between border-t pt-4">
            <Button variant="ghost" onClick={() => setStep(1)} disabled={pending}><ArrowLeft className="h-4 w-4" /> Retour</Button>
            <Button onClick={submit} disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Building2 className="h-4 w-4" />} Créer l’établissement</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function CodeFlow({ logged, mode, initialCode }: { logged: boolean; mode: "personnel" | "parent"; initialCode: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [code, setCode] = useState(initialCode);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState({ email: "", password: "", confirm: "" });

  const check = () => start(async () => {
    setError(null);
    const res = await previewCode(code);
    if (!res.ok) { setError(res.message ?? "Code refusé."); setPreview(null); return; }
    setPreview(res.data as Preview);
  });
  const finish = () => start(async () => {
    setError(null);
    if (!logged && account.password !== account.confirm) { setError("Les deux mots de passe diffèrent."); return; }
    const res = logged ? await acceptCode(code) : await registerWithCode({ code, email: account.email, password: account.password });
    if (!res.ok) { setError(res.message ?? "Échec."); return; }
    router.push(res.next ?? "/erp");
    router.refresh();
  });

  if (!preview) {
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); check(); }}>
        <p className="text-sm text-muted-foreground">{mode === "personnel" ? "L'administration de votre établissement vous a remis un code d'invitation." : "L'école vous a remis un code (au secrétariat, par SMS ou WhatsApp)."}</p>
        <label className="block text-sm font-semibold">Code d’invitation
          <input required autoFocus autoComplete="one-time-code" placeholder="GN-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
            className={cn(fieldClass, "mt-1.5 h-12 text-center font-mono text-lg tracking-[0.2em]")} />
        </label>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Vérifier le code</Button>
      </form>
    );
  }
  const who = preview.kind === "staff" ? `comme ${preview.role ?? "membre du personnel"}` : preview.kind === "student" ? "comme étudiant" : preview.children.length ? `comme parent de ${preview.children.join(", ")}` : "comme parent";
  return (
    <div className="space-y-4">
      <div className="rounded-lg border-l-4 border-highlight bg-highlight/10 px-4 py-3">
        <p className="font-bold">Bonjour {preview.given_names},</p>
        <p className="text-sm">{preview.establishment} vous invite {who}.</p>
      </div>
      {logged ? (
        <p className="text-sm text-muted-foreground">Le code sera rattaché au compte avec lequel vous êtes connecté.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">Votre adresse e-mail<input required type="email" autoComplete="email" value={account.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
          <label className="text-sm font-semibold">Choisissez un mot de passe<input required type="password" minLength={10} autoComplete="new-password" value={account.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
          <label className="text-sm font-semibold">Confirmez<input required type="password" minLength={10} autoComplete="new-password" value={account.confirm} onChange={(e) => setAccount({ ...account, confirm: e.target.value })} className={cn(fieldClass, "mt-1.5")} /></label>
          <p className="text-xs text-muted-foreground sm:col-span-2">Déjà un compte ? <Link href={`/connexion?next=${encodeURIComponent(`/demarrage?choix=${mode}&code=${code}`)}`} className="font-semibold text-primary hover:underline">Connectez-vous</Link> puis revenez avec ce code.</p>
        </div>
      )}
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2 border-t pt-4">
        <Button variant="ghost" onClick={() => { setPreview(null); setError(null); }} disabled={pending}><ArrowLeft className="h-4 w-4" /> Autre code</Button>
        <Button onClick={finish} disabled={pending || (!logged && (!account.email || account.password.length < 10))}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {logged ? "Rejoindre l'établissement" : "Créer mon accès"}</Button>
      </div>
    </div>
  );
}

export function Onboarding({ logged, ownsTenant, initial, code }: { logged: boolean; ownsTenant: boolean; initial: Choice | null; code: string }) {
  const [choice, setChoice] = useState<Choice | null>(initial);
  const current = CHOICES.find((c) => c.id === choice);
  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Que souhaitez-vous faire ?">
        {CHOICES.map((c, i) => {
          const on = choice === c.id;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => setChoice(c.id)} style={{ animationDelay: `${i * 70}ms` }}
              className={cn("group relative animate-fade-up overflow-hidden rounded-lg border bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lift",
                on && "border-primary ring-2 ring-primary/20")}>
              {on && <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-highlight" />}
              <span className={cn("grid h-11 w-11 place-items-center rounded-lg transition-colors", on ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary")}><c.icon className="h-5 w-5" /></span>
              <span className="mt-4 block font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{c.who}</span>
              <span className="mt-0.5 block text-lg font-extrabold [font-stretch:108%]">{c.title}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{c.text}</span>
              <span className={cn("absolute right-4 top-4 grid h-5 w-5 place-items-center rounded-full border-2", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{on && <Check className="h-3 w-3" strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
      {current && (
        <section key={current.id} className="animate-fade-up rounded-lg border bg-card p-5 sm:p-7">
          <h2 className="mb-1 text-xl font-extrabold [font-stretch:108%]">{current.id === "ecole" ? "Nouvel établissement" : current.id === "personnel" ? "Rejoindre mon établissement" : "Accès famille"}</h2>
          <div className="mt-4">
            {current.id === "ecole" ? <SchoolWizard logged={logged} ownsTenant={ownsTenant} /> : <CodeFlow key={current.id} logged={logged} mode={current.id} initialCode={code} />}
          </div>
        </section>
      )}
    </div>
  );
}
