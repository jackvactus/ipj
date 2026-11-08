"use client";

import Link from "next/link";
import { useAction } from "@/components/admin/use-action";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { setPermission } from "@/lib/actions/admin";
import { setAllPermissions } from "@/lib/actions/administration";
import { PERMISSION_LABELS } from "@/lib/format";
import type { Permission } from "@/lib/types";

export type MatrixTeacher = { id: string; name: string; permissions: Permission[] };

const CODES = Object.keys(PERMISSION_LABELS) as Permission[];

/** Une ligne par enseignant, une colonne par droit. */
export function PermissionMatrix({ teachers }: { teachers: MatrixTeacher[] }) {
  const { pending, run } = useAction();
  return (
    <div className="surface overflow-x-auto">
      <table className="w-full min-w-[56rem] text-sm">
        <thead>
          <tr className="border-b text-left">
            <th scope="col" className="p-3 font-bold">Enseignant</th>
            {CODES.map((code) => <th key={code} scope="col" className="w-24 p-3 text-center align-bottom font-bold leading-tight">{PERMISSION_LABELS[code].label}</th>)}
            <th scope="col" className="p-3 font-bold"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {teachers.map((teacher) => (
            <tr key={teacher.id} className="transition-colors hover:bg-accent/30">
              <th scope="row" className="p-3 text-left font-bold"><Link href={`/admin/utilisateurs/${teacher.id}`} className="hover:underline">{teacher.name}</Link></th>
              {CODES.map((code) => (
                <td key={code} className="p-3 text-center">
                  <Switch
                    checked={teacher.permissions.includes(code)}
                    disabled={pending}
                    aria-label={`${PERMISSION_LABELS[code].label} pour ${teacher.name}`}
                    onCheckedChange={(value) => run(() => setPermission(teacher.id, code, value))}
                  />
                </td>
              ))}
              <td className="whitespace-nowrap p-3 text-right">
                <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setAllPermissions(teacher.id, true))}>Tout</Button>
                <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setAllPermissions(teacher.id, false))}>Aucun</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
