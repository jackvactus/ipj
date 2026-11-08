"use client";

import { Download, NotebookPen, Pin, PinOff, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

type Note = { id: string; title: string; body: string; pinned: boolean; updatedAt: string };

const isNote = (value: unknown): value is Note => {
  const note = value as Note;
  return !!note && typeof note.id === "string" && typeof note.title === "string" && typeof note.body === "string";
};

function load(key: string): Note[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter(isNote) : [];
  } catch {
    return [];
  }
}

/**
 * Notes personnelles. Elles restent dans ce navigateur, séparées par compte :
 * rien n'est envoyé au serveur, d'où l'export pour les conserver ailleurs.
 */
export function Notebook({ userId }: { userId: string }) {
  const storageKey = `ic3-notes-${userId}`;
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => setNotes(load(storageKey)), [storageKey]);

  useEffect(() => {
    if (notes === null) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(notes));
    } catch {
      toast.error("Impossible d'enregistrer vos notes sur cet appareil.");
    }
  }, [notes, storageKey]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (notes ?? [])
      .filter((n) => !needle || `${n.title} ${n.body}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, query]);

  const reset = () => {
    setTitle("");
    setBody("");
    setEditing(null);
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() && !body.trim()) return;
    const updatedAt = new Date().toISOString();
    setNotes((current) => {
      const list = current ?? [];
      if (editing) return list.map((n) => (n.id === editing ? { ...n, title: title.trim(), body, updatedAt } : n));
      return [{ id: crypto.randomUUID(), title: title.trim(), body, pinned: false, updatedAt }, ...list];
    });
    toast.success(editing ? "Note mise à jour" : "Note ajoutée");
    reset();
  };

  const edit = (note: Note) => {
    setEditing(note.id);
    setTitle(note.title);
    setBody(note.body);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = (note: Note) => {
    setNotes((current) => (current ?? []).filter((n) => n.id !== note.id));
    if (editing === note.id) reset();
    toast("Note supprimée", {
      action: { label: "Annuler", onClick: () => setNotes((current) => [note, ...(current ?? [])]) },
    });
  };

  const togglePin = (id: string) =>
    setNotes((current) => (current ?? []).map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));

  const exportNotes = () => {
    const text = (notes ?? []).map((n) => `${n.title || "Sans titre"}\n${"-".repeat(24)}\n${n.body}\n`).join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "mon-carnet-de-notes.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <form onSubmit={save} className="surface h-fit space-y-3 p-5 lg:sticky lg:top-24">
        <h2 className="text-xl font-bold">{editing ? "Modifier la note" : "Nouvelle note"}</h2>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Titre" aria-label="Titre de la note" maxLength={120} />
        <Textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="Une astuce, un raccourci, une question pour votre formateur…" aria-label="Contenu de la note" rows={7} />
        <div className="flex gap-2">
          <Button type="submit" className="flex-1"><Plus aria-hidden className="mr-2 h-4 w-4" /> {editing ? "Enregistrer" : "Ajouter"}</Button>
          {editing && <Button type="button" variant="outline" onClick={reset}>Annuler</Button>}
        </div>
        <p className="text-sm text-muted-foreground">Vos notes restent sur cet appareil. Pensez à les exporter pour les garder.</p>
      </form>

      <div>
        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Chercher dans mes notes" aria-label="Chercher dans mes notes" className="pl-9" />
          </div>
          <Button type="button" variant="outline" onClick={exportNotes} disabled={!notes?.length}><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter</Button>
        </div>

        {notes !== null && shown.length === 0 ? (
          <EmptyState icon={NotebookPen} title={notes.length ? "Aucune note trouvée" : "Votre carnet est vide"}>
            {notes.length ? "Essayez un autre mot." : "Notez ici ce que vous voulez retenir."}
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {shown.map((note, index) => (
              <li key={note.id} className={cn("stagger lift-card p-4", note.pinned && "border-highlight/50")} style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
                <div className="flex items-start justify-between gap-2">
                  <button type="button" onClick={() => edit(note)} className="min-w-0 flex-1 text-left">
                    <span className="block font-bold hover:underline">{note.title || "Sans titre"}</span>
                    <span className="block text-sm text-muted-foreground">Modifiée {formatRelative(note.updatedAt)}</span>
                  </button>
                  <div className="flex shrink-0">
                    <Button type="button" variant="ghost" size="icon" onClick={() => togglePin(note.id)} aria-label={note.pinned ? "Détacher la note" : "Épingler la note"}>
                      {note.pinned ? <PinOff aria-hidden className="h-4 w-4 text-highlight" /> : <Pin aria-hidden className="h-4 w-4" />}
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(note)} aria-label="Supprimer la note">
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {note.body && <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{note.body}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
