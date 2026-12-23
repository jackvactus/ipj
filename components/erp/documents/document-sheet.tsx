import { amountInWords, type Letterhead } from "@/lib/erp/documents";
import { cn } from "@/lib/utils";

/**
 * Feuille A4 des documents financiers (facture, avoir, devis, reçu, relevé,
 * pièce comptable). Toujours claire, même en thème sombre : c'est ce qui sort
 * à l'impression. En-tête de l'école, destinataire, corps, mentions légales.
 */

export type MetaItem = { label: string; value: React.ReactNode };

function initials(name: string) {
  const words = name.replace(/[^\p{L}\s'-]/gu, " ").split(/\s+/).filter((w) => w.length > 2 || /^[A-Z]/.test(w));
  return (words.slice(0, 3).map((w) => w[0]).join("") || name.slice(0, 2)).toUpperCase();
}

export function SchoolBadge({ head, className }: { head: Letterhead; className?: string }) {
  if (head.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={head.logoUrl} alt={`Logo ${head.name}`} className={cn("h-16 w-auto max-w-[9rem] object-contain", className)} />;
  }
  return (
    <span className={cn("grid h-16 w-16 shrink-0 place-items-center rounded-2xl font-display text-xl font-black text-white", className)} style={{ background: "var(--doc)" }} aria-hidden>
      {initials(head.name)}
    </span>
  );
}

function Contact({ head }: { head: Letterhead }) {
  const place = [head.address, [head.city, head.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
  const reach = [head.phone && `Tél. ${head.phone}`, head.email, head.website?.replace(/^https?:\/\//, "")].filter(Boolean).join(" · ");
  const legal = [head.legalId && `NIF ${head.legalId}`, head.registrationId].filter(Boolean).join(" · ");
  return (
    <div className="space-y-0.5 text-[11px] leading-snug text-slate-600">
      {place && <p>{place}</p>}
      {reach && <p>{reach}</p>}
      {legal && <p>{legal}</p>}
    </div>
  );
}

export function DocumentSheet({
  head, title, number, meta, recipient, stamp, children, signature = true, notes, className,
}: {
  head: Letterhead;
  title: string;
  number?: string | null;
  meta?: MetaItem[];
  recipient?: { label: string; name: string; lines?: (string | null | undefined)[] };
  stamp?: { label: string; tone: "good" | "bad" | "warn" | "info" } | null;
  children: React.ReactNode;
  signature?: boolean | string;
  notes?: React.ReactNode;
  className?: string;
}) {
  const style = head.style;
  const stampTone = stamp && { good: "border-emerald-600 text-emerald-700", bad: "border-red-600 text-red-700", warn: "border-amber-600 text-amber-700", info: "border-sky-600 text-sky-700" }[stamp.tone];
  return (
    <div className="doc-print">
      <article
        className={cn("doc-sheet relative mx-auto w-full max-w-[52rem] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-lift", className)}
        style={{ ["--doc" as string]: head.brandColor }}
        aria-label={`${title}${number ? ` ${number}` : ""}`}
      >
        {style === "classique" && <div className="h-2" style={{ background: "linear-gradient(90deg, var(--doc), color-mix(in srgb, var(--doc) 45%, #f6bf4c))" }} />}

        {/* En-tête */}
        <header className={cn("flex flex-wrap items-start justify-between gap-6 px-6 pb-5 pt-6 sm:px-10 sm:pt-8", style === "moderne" && "text-white")}
          style={style === "moderne" ? { background: "linear-gradient(135deg, var(--doc), color-mix(in srgb, var(--doc) 70%, #000))" } : undefined}>
          <div className="flex min-w-0 items-start gap-4">
            <SchoolBadge head={head} className={style === "moderne" && head.logoUrl ? "rounded-lg bg-white p-1.5" : undefined} />
            <div className="min-w-0">
              <p className={cn("font-display text-lg font-extrabold leading-tight sm:text-xl", style !== "moderne" && "text-slate-900")} style={style === "classique" ? { color: "var(--doc)" } : undefined}>{head.name}</p>
              {head.motto && <p className={cn("mt-0.5 text-xs italic", style === "moderne" ? "text-white/80" : "text-slate-500")}>{head.motto}</p>}
              <div className={cn("mt-2", style === "moderne" && "[&_p]:text-white/85")}><Contact head={head} /></div>
            </div>
          </div>
          <div className="text-right">
            <p className={cn("font-display text-2xl font-black uppercase tracking-wide sm:text-3xl", style === "sobre" && "text-slate-800")} style={style === "classique" ? { color: "var(--doc)" } : undefined}>{title}</p>
            {number && <p className={cn("mt-1 font-mono text-sm font-bold", style === "moderne" ? "text-white/90" : "text-slate-700")}>N° {number}</p>}
          </div>
        </header>
        {style === "sobre" && <div className="mx-6 h-px bg-slate-300 sm:mx-10" />}

        {/* Références et destinataire */}
        {(meta?.length || recipient || stamp) && (
          <section className="grid gap-4 px-6 pt-5 sm:grid-cols-2 sm:px-10">
            <div className="self-start">
              {meta && meta.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {meta.map((m) => (
                    <div key={m.label} className="contents"><dt className="text-slate-500">{m.label}</dt><dd className="font-semibold text-slate-900">{m.value}</dd></div>
                  ))}
                </dl>
              )}
              {stamp && (
                <span className={cn("mt-4 inline-block -rotate-6 rounded-md border-[3px] px-3 py-1 font-display text-lg font-black uppercase tracking-widest opacity-85", stampTone)}>
                  {stamp.label}
                </span>
              )}
            </div>
            {recipient && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 sm:justify-self-end sm:min-w-[16rem]" style={{ borderLeft: "4px solid var(--doc)" }}>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">{recipient.label}</p>
                <p className="mt-1 font-bold text-slate-900">{recipient.name}</p>
                {recipient.lines?.filter(Boolean).map((l) => <p key={l} className="text-xs text-slate-600">{l}</p>)}
              </div>
            )}
          </section>
        )}


        <div className="px-6 py-6 sm:px-10">{children}</div>

        {notes && <div className="px-6 pb-4 text-xs leading-relaxed text-slate-600 sm:px-10">{notes}</div>}

        {signature && (
          <div className="flex justify-end px-6 pb-8 sm:px-10">
            <div className="w-60 text-center text-sm">
              <p className="text-slate-600">{typeof signature === "string" ? signature : `${head.city ?? "Fait"}, le ${new Date().toLocaleDateString("fr-FR")}`}</p>
              <p className="mt-1 font-bold">{head.headTitle}</p>
              <div className="mt-2 h-16 rounded-md border border-dashed border-slate-300" aria-hidden />
              {head.headName && <p className="mt-1 text-xs text-slate-600">{head.headName}</p>}
            </div>
          </div>
        )}

        <footer className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-center text-[10px] leading-relaxed text-slate-500 sm:px-10">
          {head.footer ?? `${head.name}${head.legalId ? ` · NIF ${head.legalId}` : ""}${head.registrationId ? ` · ${head.registrationId}` : ""}`}
          <span className="ml-1 text-slate-400">· Document généré par la plateforme IPJ</span>
        </footer>
      </article>
    </div>
  );
}

export type DocColumn = { label: string; align?: "left" | "right" | "center"; className?: string };

export function DocTable({ columns, rows, empty = "Aucune ligne." }: { columns: DocColumn[]; rows: React.ReactNode[][]; empty?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr style={{ background: "color-mix(in srgb, var(--doc) 10%, white)" }}>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={cn("border-b-2 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-700", c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left", c.className)} style={{ borderColor: "var(--doc)" }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="px-3 py-6 text-center text-slate-500">{empty}</td></tr>
          ) : rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-200 even:bg-slate-50/60">
              {row.map((cell, j) => (
                <td key={j} className={cn("px-3 py-2 align-top", columns[j]?.align === "right" ? "text-right tabular-nums" : columns[j]?.align === "center" ? "text-center" : "text-left")}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DocTotals({ rows, currency, words }: { rows: { label: string; value: string; strong?: boolean }[]; currency?: string; words?: number }) {
  return (
    <div className="mt-5 flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
      {words != null ? (
        <p className="max-w-sm text-xs leading-relaxed text-slate-600">
          Arrêté le présent document à la somme de <strong className="text-slate-900">{amountInWords(words, currency)}</strong>.
        </p>
      ) : <span />}
      <dl className="w-full max-w-xs text-sm sm:ml-auto">
        {rows.map((r) => (
          <div key={r.label} className={cn("flex items-center justify-between gap-4 px-3 py-1.5", r.strong && "mt-1 rounded-md font-black text-white")} style={r.strong ? { background: "var(--doc)" } : undefined}>
            <dt className={r.strong ? "" : "text-slate-600"}>{r.label}</dt>
            <dd className="tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Modalités de paiement : banque, Mobile Money, conditions. */
export function PaymentInfo({ head, show = true }: { head: Letterhead; show?: boolean }) {
  if (!show || !(head.bankDetails || head.mobileMoney || head.paymentTerms)) return null;
  return (
    <div className="mt-6 grid gap-3 rounded-lg border border-slate-200 p-4 text-xs sm:grid-cols-2">
      {head.paymentTerms && <div className="sm:col-span-2"><p className="font-bold uppercase tracking-wider text-slate-500">Conditions de paiement</p><p className="mt-1 whitespace-pre-line text-slate-700">{head.paymentTerms}</p></div>}
      {head.bankDetails && <div><p className="font-bold uppercase tracking-wider text-slate-500">Virement bancaire</p><p className="mt-1 whitespace-pre-line font-mono text-slate-700">{head.bankDetails}</p></div>}
      {head.mobileMoney && <div><p className="font-bold uppercase tracking-wider text-slate-500">Mobile Money</p><p className="mt-1 whitespace-pre-line text-slate-700">{head.mobileMoney}</p></div>}
    </div>
  );
}
