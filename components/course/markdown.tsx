import { AlertTriangle, BadgeCheck, BookPlus, Info, Lightbulb, RefreshCw, type LucideIcon } from "lucide-react";
import { Fragment } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/course/code-block";
import { Illustration } from "@/components/course/illustrations";
import { Widget } from "@/components/course/practice/widget";
import { Photo } from "@/components/ui/photo";
import { FIGURES, isFigureKey } from "@/lib/content/figures";
import { PHOTOS, resolvePhotoKey } from "@/lib/content/photos";
import { cn } from "@/lib/utils";

const CALLOUTS: Record<string, { label: string; icon: LucideIcon; box: string; tone: string }> = {
  attention: { label: "Attention", icon: AlertTriangle, box: "border-warning/60 bg-warning/10", tone: "text-warning" },
  info: { label: "Bon à savoir", icon: Info, box: "border-primary/40 bg-accent/60", tone: "text-primary" },
  astuce: { label: "Astuce", icon: Lightbulb, box: "border-success/50 bg-success/10", tone: "text-success" },
  miseajour: {
    label: "Actualisation 2026 · ajout au support d'origine",
    icon: RefreshCw,
    box: "border-highlight/50 bg-highlight/10",
    tone: "text-highlight",
  },
  complement: {
    label: "Complément pédagogique · ajout au support d'origine",
    icon: BookPlus,
    box: "border-highlight/50 bg-highlight/10",
    tone: "text-highlight",
  },
  correction: {
    label: "Correction · une erreur du support d'origine est rectifiée ici",
    icon: BadgeCheck,
    box: "border-success/50 bg-success/10",
    tone: "text-success",
  },
};

/** Seules les images déposées dans le stockage des leçons sont affichées. */
const LESSON_MEDIA = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/lesson-media/`;

type Block = { kind: string | null; text: string };

/** Découpe le Markdown autour des encadrés :::type … ::: */
export function splitBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let buffer: string[] = [];
  let kind: string | null = null;
  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text) blocks.push({ kind, text });
    buffer = [];
  };
  for (const line of source.split(/\r?\n/)) {
    const open = line.match(/^:::([a-z]+)\s*$/);
    if (open && kind === null) {
      flush();
      kind = open[1];
    } else if (/^:::\s*$/.test(line) && kind !== null) {
      flush();
      kind = null;
    } else {
      buffer.push(line);
    }
  }
  flush();
  return blocks;
}

/** Marque invisible qui distingue une touche [[Texte]] du code en ligne `texte`. */
const KEY_MARK = "⁣";

/** [[Touche]] devient du code en ligne marqué, affiché comme une touche de clavier. */
const withKeys = (text: string) => text.replace(/\[\[([^\]\n]+)\]\]/g, (_, key: string) => `\`${KEY_MARK}${key}\``);

/** Texte brut d'un nœud HAST (contenu d'un bloc de code). */
function textOf(node: unknown): string {
  const n = node as { type?: string; value?: string; children?: unknown[] } | undefined;
  if (!n) return "";
  if (n.type === "text") return n.value ?? "";
  return (n.children ?? []).map(textOf).join("");
}

const keepUrl = (url: string) =>
  /^(illus|photo|widget|figure):/.test(url) ? url : defaultUrlTransform(url);

/** Figure reprise d'un support de cours : affichée entière, avec sa provenance. */
function CourseFigure({ name, caption }: { name: string; caption?: string }) {
  if (!isFigureKey(name)) return null;
  const figure = FIGURES[name];
  return (
    <figure className="not-prose my-7 rounded-xl border bg-card p-3 sm:p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={figure.file}
        alt={caption || figure.alt}
        width={figure.width}
        height={figure.height}
        loading="lazy"
        className="mx-auto h-auto max-h-[30rem] w-auto max-w-full rounded-lg bg-white"
      />
      <figcaption className="mt-2 text-center text-sm text-muted-foreground">
        {caption && <span className="block">{caption}</span>}
        <span className="text-xs">Source : {figure.source}</span>
      </figcaption>
    </figure>
  );
}

function LessonPhoto({ name, caption }: { name: string; caption?: string }) {
  const key = resolvePhotoKey(name);
  if (!key) return null;
  // La légende d'une photo retirée décrit l'ancienne image : on prend celle du registre.
  const text = key === name ? caption : PHOTOS[key].alt;
  return (
    <figure className="not-prose my-7">
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-muted shadow-soft">
        <Photo name={key} alt={text || PHOTOS[key].alt} sizes="(min-width: 1024px) 720px, 100vw" />
      </div>
      {text && <figcaption className="mt-2 text-center text-sm text-muted-foreground">{text}</figcaption>}
    </figure>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      urlTransform={keepUrl}
      components={{
        // Une image seule dans un paragraphe : <figure> ne peut pas être dans <p>.
        p({ node, children, ...props }) {
          const first = node?.children[0];
          if (node?.children.length === 1 && first?.type === "element" && first.tagName === "img") {
            return <>{children}</>;
          }
          return <p {...props}>{children}</p>;
        },
        img({ src, alt }) {
          if (typeof src !== "string") return null;
          if (src.startsWith("illus:")) return <Illustration name={src.slice(6)} caption={alt} />;
          if (src.startsWith("photo:")) return <LessonPhoto name={src.slice(6)} caption={alt} />;
          if (src.startsWith("figure:")) return <CourseFigure name={src.slice(7)} caption={alt} />;
          if (src.startsWith("widget:")) return <Widget name={src.slice(7)} />;
          if (src.startsWith(LESSON_MEDIA)) {
            return (
              <figure className="not-prose my-7">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={alt ?? ""} loading="lazy" className="mx-auto max-h-[28rem] rounded-2xl shadow-soft" />
                {alt && <figcaption className="mt-2 text-center text-sm text-muted-foreground">{alt}</figcaption>}
              </figure>
            );
          }
          return null;
        },
        // Bloc de code : coloration, copie et, pour le SQL, exécution sur la base du cours.
        pre({ node }) {
          const code = node?.children.find((c) => c.type === "element" && c.tagName === "code") as
            | { properties?: { className?: unknown } }
            | undefined;
          const classes = code?.properties?.className;
          const className = Array.isArray(classes) ? classes.join(" ") : typeof classes === "string" ? classes : undefined;
          return <CodeBlock code={textOf(code)} className={className} />;
        },
        code({ children }) {
          const text = String(children ?? "");
          if (text.startsWith(KEY_MARK)) return <kbd className="key-chip">{text.slice(KEY_MARK.length)}</kbd>;
          return <code className="code-chip">{children}</code>;
        },
        table({ children }) {
          return (
            <div className="table-scroll">
              <table>{children}</table>
            </div>
          );
        },
        a({ href, children }) {
          const external = href?.startsWith("http");
          return (
            <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {children}
            </a>
          );
        },
      }}
    >
      {withKeys(text)}
    </ReactMarkdown>
  );
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn("lesson-prose", className)}>
      {splitBlocks(source).map((block, index) => {
        const callout = block.kind ? CALLOUTS[block.kind] : null;
        if (!callout) return <Fragment key={index}><Prose text={block.text} /></Fragment>;
        const Icon = callout.icon;
        return (
          <aside key={index} className={cn("not-prose my-6 rounded-xl border-l-4 p-4 sm:p-5", callout.box)}>
            <p className={cn("mb-2 flex items-start gap-2 text-sm font-bold", callout.tone)}>
              <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              {callout.label}
            </p>
            <div className="lesson-prose [&_p]:my-2">
              <Prose text={block.text} />
            </div>
          </aside>
        );
      })}
    </div>
  );
}
