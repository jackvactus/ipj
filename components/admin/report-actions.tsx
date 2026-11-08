"use client";

import { Mail, Printer } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { sendActivityReport } from "@/lib/actions/emails";

export function ReportActions({ days, adminEmail }: { days: number; adminEmail: string }) {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(adminEmail);
  const { pending, run } = useAction();
  return (
    <>
      <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden className="mr-2 h-4 w-4" /> Imprimer ou PDF</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button><Mail aria-hidden className="mr-2 h-4 w-4" /> Envoyer par email</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Envoyer le rapport par email</DialogTitle>
            <DialogDescription>Un résumé de cette période, à transmettre à la direction par exemple.</DialogDescription>
          </DialogHeader>
          <Input type="email" value={to} onChange={(event) => setTo(event.target.value)} aria-label="Adresse du destinataire" />
          <Button disabled={pending || !to.trim()} onClick={() => run(() => sendActivityReport(days, to), () => setOpen(false))}>Envoyer</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
