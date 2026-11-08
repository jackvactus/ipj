import { BadgeCheck, CircleX } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate, formatScore } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vérifier une attestation" };

type Certificate = { code: string; full_name: string; formation: string; score: number; issued_at: string; revoked?: boolean };

export default async function VerifyPage(props: { searchParams: Promise<{ code?: string }> }) {
  const searchParams = await props.searchParams;
  const code = searchParams.code?.trim().slice(0, 40);
  const certificate = code
    ? ((await (await createClient()).rpc("verify_certificate", { p_code: code })).data as Certificate | null)
    : null;

  return (
    <div className="container max-w-xl py-12">
      <h1 className="text-4xl font-extrabold">Vérifier une attestation</h1>
      <p className="mt-3 text-muted-foreground">Saisissez le code inscrit sur l&apos;attestation.</p>
      <form className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="code">Code de l&apos;attestation</Label>
          <Input id="code" name="code" defaultValue={code} required placeholder="II-2026-XXXXXXXX" className="h-11" />
        </div>
        <Button type="submit" size="lg">Vérifier</Button>
      </form>
      {code && certificate?.revoked && (
        <p className="mt-6 flex items-center gap-2 rounded-xl border border-destructive/50 bg-destructive/10 p-5 font-bold text-destructive">
          <CircleX aria-hidden className="h-5 w-5" /> Cette attestation a été révoquée : elle n&apos;est plus valable.
        </p>
      )}
      {code && certificate && !certificate.revoked && (
        <div className="mt-6 rounded-xl border border-success/50 bg-success/10 p-5">
          <p className="flex items-center gap-2 font-bold text-success">
            <BadgeCheck aria-hidden className="h-5 w-5" /> Attestation authentique
          </p>
          <p className="mt-2">
            <strong>{certificate.full_name}</strong> a réussi la formation « {certificate.formation} » avec{" "}
            {formatScore(certificate.score)}, le {formatDate(certificate.issued_at)}.
          </p>
        </div>
      )}
      {code && !certificate && (
        <p className="mt-6 flex items-center gap-2 rounded-xl border border-destructive/50 bg-destructive/10 p-5 font-bold text-destructive">
          <CircleX aria-hidden className="h-5 w-5" /> Aucune attestation ne correspond à ce code.
        </p>
      )}
    </div>
  );
}
