"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setContactHandled } from "@/lib/actions/administration";

export function MessageToggle({ id, handled }: { id: string; handled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const { error } = await setContactHandled(id, !handled);
          if (error) toast.error(error);
          router.refresh();
        })
      }
    >
      {handled ? "Marquer comme à traiter" : "Marquer comme traité"}
    </Button>
  );
}
