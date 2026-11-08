"use client";

import { Ban, ExternalLink, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { setCertificateRevoked } from "@/lib/actions/administration";
import { formatDate, formatScore } from "@/lib/format";
import { fold } from "@/lib/utils";

export type CertificateRow = {
  id: string;
  code: string;
  score: number;
  issued_at: string;
  revoked_at: string | null;
  revoked_reason: string | null;
  full_name: string;
  email: string;
  formation: string;
};

export function CertificateTable({ certificates }: { certificates: CertificateRow[] }) {
  const [target, setTarget] = useState<CertificateRow | null>(null);
  const [reason, setReason] = useState("");
  const [query, setQuery] = useState("");
  const { pending, run } = useAction();

  const needle = fold(query.trim());
  const shown = certificates.filter((c) => !needle || fold(`${c.full_name} ${c.email} ${c.code}`).includes(needle));

  return (
    <>
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un nom ou un code" aria-label="Rechercher une attestation" className="mb-3 max-w-sm" />
      <div className="surface overflow-x-auto">
        <Table className="min-w-[48rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Étudiant</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Note</TableHead>
              <TableHead>Délivrée le</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((c) => (
              <TableRow key={c.id}>
                <TableCell><span className="block font-bold">{c.full_name || c.email}</span><span className="text-sm text-muted-foreground">{c.formation}</span></TableCell>
                <TableCell className="whitespace-nowrap font-mono text-sm">{c.code}</TableCell>
                <TableCell>{formatScore(c.score)}</TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(c.issued_at)}</TableCell>
                <TableCell>
                  {c.revoked_at ? <Badge variant="destructive" title={c.revoked_reason ?? undefined}>Révoquée</Badge> : <Badge className="bg-success text-success-foreground hover:bg-success">Valide</Badge>}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  <Button asChild variant="ghost" size="icon" aria-label={`Vérifier ${c.code}`} title="Vérifier"><Link href={`/verification?code=${c.code}`} target="_blank"><ExternalLink className="h-4 w-4" /></Link></Button>
                  {c.revoked_at ? (
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setCertificateRevoked(c.id, false))}><RotateCcw aria-hidden className="mr-1.5 h-4 w-4" /> Rétablir</Button>
                  ) : (
                    <Button variant="ghost" size="sm" disabled={pending} onClick={() => setTarget(c)}><Ban aria-hidden className="mr-1.5 h-4 w-4" /> Révoquer</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Aucune attestation trouvée.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Révoquer {target?.code} ?</DialogTitle>
            <DialogDescription>Elle ne sera plus reconnue en ligne, et disparaîtra de l&apos;espace de l&apos;étudiant. Vous pourrez la rétablir.</DialogDescription>
          </DialogHeader>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motif (facultatif)" aria-label="Motif de la révocation" maxLength={300} />
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => {
              const id = target?.id;
              if (id) run(() => setCertificateRevoked(id, true, reason), () => { setTarget(null); setReason(""); });
            }}
          >
            Révoquer
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
