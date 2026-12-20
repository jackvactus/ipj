"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Recharge la page demandée ; se déclenche aussi seul au retour du réseau. */
export function RetryButton() {
  useEffect(() => {
    const back = () => window.location.reload();
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, []);
  return (
    <Button size="lg" variant="warm" className="mt-8" onClick={() => window.location.reload()}>
      <RotateCw aria-hidden className="mr-2 h-5 w-5" /> Réessayer
    </Button>
  );
}
