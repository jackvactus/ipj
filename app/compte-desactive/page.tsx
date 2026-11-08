import { UserX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Compte désactivé" };

export default function DisabledAccountPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div className="max-w-md">
        <UserX aria-hidden className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 text-3xl font-bold">Compte désactivé</h1>
        <p className="mt-2 text-muted-foreground">
          Votre compte a été désactivé. Si vous pensez qu&apos;il s&apos;agit d&apos;une erreur, contactez-nous.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild><Link href="/contact">Nous contacter</Link></Button>
          <form action={signOut}><Button type="submit" variant="outline">Se déconnecter</Button></form>
        </div>
      </div>
    </main>
  );
}
