"use client";

import { Check, Copy, KeyRound, Loader2, MessageCircle, Plus, RefreshCw, Search, Ticket, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { fieldClass } from "@/lib/erp/styles";
import { Status } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { dayTime } from "@/lib/erp/format";
import { ROLE_LABELS } from "@/lib/erp/modules";
import { cn } from "@/lib/utils";

export type Account = { person_id: string; name: string; email: string; active: boolean; last_login: string | null; kind: "personnel" | "eleve" | "famille"; roles: { role: string; status: string; extra: string[] }[] };
export type Candidate = { id: string; name: string; kind: "personnel" | "eleve" | "famille"; sub: string; email?: string | null; has: boolean };
export type InvitationRow = { id: string; person_id: string; name: string; role: string | null; code_hint: string; expires_at: string; used_at: string | null; revoked_at: string | null; created_at: string };

const KINDS = { personnel: "Personnel", eleve: "Étudiant", famille: "Famille" } as const;
const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Mot de passe provisoire lisible : sans 0/O, 1/l/I, pour le dicter ou le recopier sans erreur. */
function generatePassword() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  const raw = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}

function Tabs({ value, onChange, items }: { value: string; onChange: (v: string) => void; items: { id: string; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="mb-5 inline-flex rounded-lg border bg-card p-1">
      {items.map((t) => (
        <button key={t.id} role="tab" type="button" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cn("rounded-md px-4 py-1.5 text-sm font-semibold transition-colors", value === t.id ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:text-foreground")}>
          {t.label}{t.count != null && <span className="ml-1.5 tabular-nums opacity-70">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function AccountsManager({ estName, accounts, invitations, candidates, roles, admin, canAddStaff = false }: {
  estId: string; estName: string; accounts: Account[]; invitations: InvitationRow[]; candidates: Candidate[]; roles: { code: string; label: string }[]; admin: boolean; canAddStaff?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState("inviter");
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"tous" | Candidate["kind"]>("tous");
  const [person, setPerson] = useState<Candidate | null>(null);
  const [role, setRole] = useState("teacher");
  const [days, setDays] = useState("30");
  const [issued, setIssued] = useState<{ code: string; name: string; days: string } | null>(null);
  const [mode, setMode] = useState<"compte" | "code">("compte");
  const [email, setEmail] = useState("");
  const [secret, setSecret] = useState("");
  const [created, setCreated] = useState<{ name: string; email: string; password: string; existing: boolean } | null>(null);
  const [password, setPassword] = useState<{ id: string; value: string } | null>(null);
  const [adding, setAdding] = useState<Record<string, string>>({});

  const open = useMemo(() => {
    const words = norm(query).split(/\s+/).filter(Boolean);
    return candidates.filter((c) => !c.has && (kind === "tous" || c.kind === kind) && words.every((w) => norm(`${c.name} ${c.sub}`).includes(w))).slice(0, 60);
  }, [candidates, query, kind]);
  const pendingInvites = invitations.filter((i) => !i.used_at && !i.revoked_at && new Date(i.expires_at) > new Date());
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const credentials = created && (created.existing
    ? `Bonjour ${created.name}, votre accès à l’espace IPJ pour ${estName} est ouvert. Connectez-vous sur ${origin}/connexion avec votre adresse ${created.email} et votre mot de passe habituel.`
    : `Bonjour ${created.name}, votre compte IPJ pour ${estName} est prêt.\nAdresse : ${created.email}\nMot de passe provisoire : ${created.password}\nConnectez-vous sur ${origin}/connexion, puis changez ce mot de passe depuis « Mon profil ».`);
  const choose = (c: Candidate) => { setPerson(c); setIssued(null); setCreated(null); setEmail(c.email ?? ""); setSecret(generatePassword()); };
  const message = issued && `Bonjour ${issued.name}, voici votre code d'accès à l’espace IPJ pour ${estName} : ${issued.code}\nOuvrez ${typeof window !== "undefined" ? window.location.origin : ""}/demarrage, choisissez « Rejoindre » (personnel) ou « Accès parent », puis saisissez ce code. Il est valable ${issued.days} jours et ne sert qu'une fois.`;

  const run = (name: string, args: Record<string, unknown>, ok: string, after?: (data: unknown) => void) => start(async () => {
    const res = await callRpc(name, args, "/erp/parametres");
    if (!res.ok) { toast.error(res.message); return; }
    toast.success(ok);
    after?.(res.data);
    router.refresh();
  });

  return (
    <div>
      <Tabs value={tab} onChange={setTab} items={[{ id: "inviter", label: "Créer ou inviter" }, { id: "invitations", label: "Codes en cours", count: pendingInvites.length }, { id: "comptes", label: "Comptes", count: accounts.length }]} />

      {tab === "inviter" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="rounded-lg border bg-card">
            <div className="flex flex-wrap gap-2 border-b p-3">
              <div className="relative min-w-[200px] flex-1">
                <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom, étudiant, poste…" aria-label="Chercher une personne" className={cn(fieldClass, "pl-9")} />
              </div>
              <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Type de personne" className={cn(fieldClass, "w-auto")}>
                <option value="tous">Tout le monde</option><option value="personnel">Personnel</option><option value="famille">Familles</option><option value="eleve">Étudiants</option>
              </select>
            </div>
            <p className="px-4 pt-3 text-xs text-muted-foreground">Personnes de l’établissement qui n’ont pas encore de compte ({candidates.filter((c) => !c.has).length}).</p>
            <ul className="max-h-[460px] divide-y overflow-y-auto">
              {open.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => choose(c)} aria-pressed={person?.id === c.id}
                    className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors", person?.id === c.id ? "bg-accent" : "hover:bg-muted/60")}>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{c.name}</span><span className="block truncate text-xs text-muted-foreground">{c.sub}</span></span>
                    <Status value={c.kind} label={KINDS[c.kind]} tone={c.kind === "personnel" ? "info" : c.kind === "famille" ? "accent" : "muted"} />
                  </button>
                </li>
              ))}
              {open.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted-foreground">Personne ne correspond. Ajoutez d’abord la personne (fiche personnel, étudiant ou responsable).</li>}
            </ul>
            {canAddStaff && (
              <div className="border-t p-3">
                <Button size="sm" variant="outline" asChild><Link href="/erp/rh/personnel/nouveau"><Plus className="h-4 w-4" /> Nouvelle fiche personnel</Link></Button>
                <span className="ml-2 text-xs text-muted-foreground">La personne apparaîtra ensuite dans cette liste.</span>
              </div>
            )}
          </section>

          <section className="h-fit rounded-lg border bg-card p-5 lg:sticky lg:top-[calc(var(--erp-header,6.5rem)+1rem)]">
            {!person ? (
              <div className="py-8 text-center text-sm text-muted-foreground"><UserPlus className="mx-auto mb-2 h-8 w-8 text-primary/60" />Choisissez une personne pour lui créer un compte ou lui préparer un code d’accès.</div>
            ) : created ? (
              <div>
                <p className="text-sm font-semibold text-success"><Check className="mr-1 inline h-4 w-4" />{created.existing ? `Accès ouvert pour ${created.name}` : `Compte créé pour ${created.name}`}</p>
                {created.existing ? (
                  <p className="mt-3 rounded-md bg-muted px-3 py-2 text-sm">L’adresse <strong>{created.email}</strong> avait déjà un compte IPJ : il a été rattaché à cette fiche. La personne se connecte avec son mot de passe habituel ; le mot de passe saisi n’a pas été appliqué.</p>
                ) : (
                  <dl className="mt-3 space-y-2 rounded-md border-2 border-dashed border-primary/40 bg-primary/5 p-3 text-sm">
                    <div><dt className="text-xs font-semibold text-muted-foreground">Adresse</dt><dd className="select-all break-all font-mono">{created.email}</dd></div>
                    <div><dt className="text-xs font-semibold text-muted-foreground">Mot de passe provisoire</dt><dd className="select-all font-mono text-lg font-bold tracking-wider">{created.password}</dd></div>
                  </dl>
                )}
                {!created.existing && <p className="mt-2 text-xs text-muted-foreground">Notez-le maintenant : il ne pourra plus être réaffiché. Transmettez-le en main propre et demandez à la personne de le changer à sa première connexion.</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(credentials ?? ""); toast.success("Message copié."); }}><Copy className="h-4 w-4" /> Copier le message</Button>
                  <Button size="sm" variant="outline" asChild><a href={`https://wa.me/?text=${encodeURIComponent(credentials ?? "")}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a></Button>
                  <Button size="sm" variant="ghost" onClick={() => { setPerson(null); setCreated(null); }}>Suivant</Button>
                </div>
              </div>
            ) : issued ? (
              <div>
                <p className="text-sm font-semibold text-success"><Check className="mr-1 inline h-4 w-4" />Code créé pour {issued.name}</p>
                <p className="mt-3 select-all rounded-md border-2 border-dashed border-primary/40 bg-primary/5 py-4 text-center font-mono text-2xl font-bold tracking-[0.18em]">{issued.code}</p>
                <p className="mt-2 text-xs text-muted-foreground">Notez-le maintenant : il n’est conservé que sous forme chiffrée et ne pourra plus être réaffiché.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(message ?? issued.code); toast.success("Message copié."); }}><Copy className="h-4 w-4" /> Copier le message</Button>
                  <Button size="sm" variant="outline" asChild><a href={`https://wa.me/?text=${encodeURIComponent(message ?? "")}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a></Button>
                  <Button size="sm" variant="ghost" onClick={() => { setPerson(null); setIssued(null); }}>Suivant</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div><p className="font-bold">{person.name}</p><p className="text-sm text-muted-foreground">{person.sub}</p></div>
                <div role="radiogroup" aria-label="Mode d’accès" className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/40 p-1">
                  {([["compte", "Créer le compte", UserPlus], ["code", "Code d’invitation", Ticket]] as const).map(([id, label, Icon]) => (
                    <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id)}
                      className={cn("inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors", mode === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                      <Icon className="h-3.5 w-3.5" />{label}
                    </button>
                  ))}
                </div>
                {person.kind === "personnel" && (
                  <label className="block text-sm font-semibold">Rôle
                    <select value={role} onChange={(e) => setRole(e.target.value)} className={cn(fieldClass, "mt-1.5")}>
                      {roles.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
                    </select>
                  </label>
                )}
                {person.kind !== "personnel" && <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">{person.kind === "famille" ? "Le compte parent verra uniquement ses enfants : notes publiées, absences, factures, messages." : "Le compte étudiant verra son emploi du temps, ses notes publiées et ses absences."}</p>}
                {mode === "compte" ? (
                  <>
                    <label className="block text-sm font-semibold">Adresse e-mail
                      <input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom.nom@exemple.com" className={cn(fieldClass, "mt-1.5")} />
                    </label>
                    <label className="block text-sm font-semibold">Mot de passe provisoire
                      <span className="mt-1.5 flex gap-1.5">
                        <input type="text" autoComplete="off" spellCheck={false} value={secret} onChange={(e) => setSecret(e.target.value)} className={cn(fieldClass, "font-mono")} />
                        <Button type="button" size="icon" variant="outline" title="Générer un autre mot de passe" aria-label="Générer un autre mot de passe" onClick={() => setSecret(generatePassword())}><RefreshCw className="h-4 w-4" /></Button>
                      </span>
                      <span className="mt-1 block text-xs font-normal text-muted-foreground">10 caractères minimum. L’adresse est considérée comme vérifiée : aucun e-mail n’est envoyé.</span>
                    </label>
                    <Button className="w-full" disabled={pending || !admin || !EMAIL.test(email.trim()) || secret.length < 10 || secret.length > 72}
                      onClick={() => run("create_person_account", { p_person: person.id, p_email: email.trim().toLowerCase(), p_password: secret, p_role: person.kind === "personnel" ? role : null }, "Compte créé.",
                        (data) => { const d = data as { existing?: boolean }; setCreated({ name: person.name, email: email.trim().toLowerCase(), password: secret, existing: !!d?.existing }); })}>
                      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Créer le compte
                    </Button>
                  </>
                ) : (
                <>
                <label className="block text-sm font-semibold">Validité
                  <select value={days} onChange={(e) => setDays(e.target.value)} className={cn(fieldClass, "mt-1.5")}>
                    <option value="7">7 jours</option><option value="30">30 jours</option><option value="60">60 jours</option>
                  </select>
                </label>
                <Button className="w-full" disabled={pending || !admin} onClick={() => run("create_invitation", { p_person: person.id, p_role: person.kind === "personnel" ? role : null, p_days: Number(days) }, "Code d'invitation créé.",
                  (data) => { const d = data as { code: string; name: string }; setIssued({ code: d.code, name: d.name ?? person.name, days }); })}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ticket className="h-4 w-4" />} Générer le code
                </Button>
                </>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "invitations" && (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b bg-muted/50 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-2.5 text-left">Personne</th><th className="px-4 py-2.5 text-left">Rôle</th><th className="px-4 py-2.5 text-left">Code</th><th className="px-4 py-2.5 text-left">Expire</th><th className="px-4 py-2.5 text-left">État</th><th /></tr>
            </thead>
            <tbody className="divide-y">
              {invitations.map((i) => {
                const state = i.revoked_at ? "revoked" : i.used_at ? "used" : new Date(i.expires_at) < new Date() ? "expired" : "pending";
                return (
                  <tr key={i.id}>
                    <td className="px-4 py-2.5 font-semibold">{i.name}</td>
                    <td className="px-4 py-2.5">{i.role ? ROLE_LABELS[i.role] ?? roles.find((r) => r.code === i.role)?.label ?? i.role : "Famille / étudiant"}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{i.code_hint}</td>
                    <td className="px-4 py-2.5 tabular-nums">{dayTime(i.expires_at)}</td>
                    <td className="px-4 py-2.5"><Status value={state} label={{ revoked: "Révoqué", used: "Utilisé", expired: "Expiré", pending: "En attente" }[state]} tone={{ revoked: "muted", used: "good", expired: "warn", pending: "info" }[state] as "info"} /></td>
                    <td className="px-4 py-2.5 text-right">{state === "pending" && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run("revoke_invitation", { p_id: i.id }, "Code révoqué.")}><X className="h-4 w-4" /> Révoquer</Button>}</td>
                  </tr>
                );
              })}
              {invitations.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">Aucun code émis.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "comptes" && (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b bg-muted/50 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-2.5 text-left">Compte</th><th className="px-4 py-2.5 text-left">Type</th><th className="px-4 py-2.5 text-left">Rôles</th><th className="px-4 py-2.5 text-left">Dernière connexion</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y">
              {accounts.map((a) => (
                <tr key={a.person_id} className="align-top">
                  <td className="px-4 py-2.5"><span className="block font-semibold">{a.name}</span><span className="block text-xs text-muted-foreground">{a.email}</span></td>
                  <td className="px-4 py-2.5">{KINDS[a.kind]}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {a.roles.map((r) => (
                        <button key={r.role} type="button" disabled={pending || !admin} title={r.status === "active" ? "Cliquer pour suspendre ce rôle" : "Cliquer pour réactiver"}
                          onClick={() => run("save_membership", { p_person: a.person_id, p_role: r.role, p_active: r.status !== "active", p_extra: r.extra ?? [] }, r.status === "active" ? "Rôle suspendu." : "Rôle réactivé.")}
                          className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset transition-opacity hover:opacity-80", r.status === "active" ? "bg-primary/10 text-primary ring-primary/25" : "bg-muted text-muted-foreground line-through ring-border")}>
                          {ROLE_LABELS[r.role] ?? roles.find((x) => x.code === r.role)?.label ?? r.role}
                        </button>
                      ))}
                      {a.kind === "personnel" && admin && (
                        <span className="inline-flex items-center gap-1">
                          <select aria-label="Ajouter un rôle" value={adding[a.person_id] ?? ""} onChange={(e) => setAdding((x) => ({ ...x, [a.person_id]: e.target.value }))} className="h-6 rounded border bg-background px-1 text-xs">
                            <option value="">+ rôle</option>{roles.filter((r) => !a.roles.some((x) => x.role === r.code)).map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
                          </select>
                          {adding[a.person_id] && <Button size="sm" variant="outline" className="h-6 px-2 text-xs" disabled={pending} onClick={() => run("save_membership", { p_person: a.person_id, p_role: adding[a.person_id], p_active: true, p_extra: [] }, "Rôle ajouté.", () => setAdding((x) => ({ ...x, [a.person_id]: "" })))}>Ajouter</Button>}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums text-muted-foreground">{a.last_login ? dayTime(a.last_login) : "Jamais"}</td>
                  <td className="px-4 py-2.5 text-right">
                    {password?.id === a.person_id ? (
                      <span className="inline-flex items-center gap-1">
                        <input type="text" autoComplete="off" value={password.value} onChange={(e) => setPassword({ id: a.person_id, value: e.target.value })} placeholder="10 caractères min." aria-label="Nouveau mot de passe" className="h-8 w-40 rounded border bg-background px-2 text-xs" />
                        <Button size="sm" className="h-8" disabled={pending || password.value.length < 10} onClick={() => run("reset_person_password", { p_person: a.person_id, p_password: password.value }, "Mot de passe remplacé. Transmettez-le en main propre.", () => setPassword(null))}>OK</Button>
                        <Button size="sm" variant="ghost" className="h-8" onClick={() => setPassword(null)}><X className="h-4 w-4" /></Button>
                      </span>
                    ) : admin && <Button size="sm" variant="ghost" onClick={() => setPassword({ id: a.person_id, value: "" })}><KeyRound className="h-4 w-4" /> Mot de passe</Button>}
                  </td>
                </tr>
              ))}
              {accounts.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Aucun compte pour le moment.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
