"use client";

import { Search, Users } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { assignStudents } from "@/lib/actions/administration";
import { fold } from "@/lib/utils";

type Student = { id: string; email: string; full_name: string };

/** Choix des étudiants suivis par un enseignant. Un étudiant n'a qu'un enseignant à la fois. */
export function TeacherStudents({
  teacher, students, assigned, owners,
}: { teacher: { id: string; name: string }; students: Student[]; assigned: string[]; owners: Record<string, string> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set(assigned));
  const [pending, start] = useTransition();

  const shown = useMemo(() => {
    const needle = fold(query.trim());
    return students.filter((s) => !needle || fold(`${s.full_name} ${s.email}`).includes(needle));
  }, [query, students]);

  const save = () =>
    start(async () => {
      const added = [...selected].filter((id) => !assigned.includes(id));
      const removed = assigned.filter((id) => !selected.has(id));
      for (const [list, target] of [[added, teacher.id], [removed, null]] as const) {
        if (list.length === 0) continue;
        const { error } = await assignStudents([...list], target);
        if (error) {
          toast.error(error);
          return;
        }
      }
      toast.success("Attributions enregistrées.");
      setOpen(false);
      router.refresh();
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (value) setSelected(new Set(assigned));
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Users aria-hidden className="mr-1.5 h-4 w-4" /> Attribuer des étudiants</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Étudiants de {teacher.name}</DialogTitle>
          <DialogDescription>Cochez les étudiants à suivre. Un étudiant déjà suivi par un collègue lui sera retiré.</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher" aria-label="Rechercher un étudiant" className="pl-9" />
        </div>
        <ul className="no-scrollbar max-h-72 space-y-1 overflow-y-auto">
          {shown.map((student) => (
            <li key={student.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-accent/50">
                <Checkbox
                  checked={selected.has(student.id)}
                  onCheckedChange={(value) => {
                    const next = new Set(selected);
                    if (value) next.add(student.id);
                    else next.delete(student.id);
                    setSelected(next);
                  }}
                />
                <span className="min-w-0 flex-1 truncate">{student.full_name || student.email}</span>
                {owners[student.id] && owners[student.id] !== teacher.id && <span className="text-xs text-muted-foreground">déjà suivi</span>}
              </label>
            </li>
          ))}
          {shown.length === 0 && <li className="py-6 text-center text-muted-foreground">Aucun étudiant trouvé.</li>}
        </ul>
        <Button disabled={pending} onClick={save}>Enregistrer ({selected.size})</Button>
      </DialogContent>
    </Dialog>
  );
}
