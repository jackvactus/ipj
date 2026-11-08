"use client";

import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { deleteAssessment } from "@/lib/actions/content";

export function DeleteAssessment({ id, title }: { id: string; title: string }) {
  return (
    <ConfirmDelete
      label={title}
      warning="L'évaluation, ses questions et tous les résultats associés seront supprimés."
      onConfirm={() => deleteAssessment(id)}
      redirectTo="/admin/evaluations"
    />
  );
}
