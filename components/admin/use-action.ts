"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

/** Lance une action serveur, affiche son résultat et rafraîchit la page. */
export function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<{ error?: string; success?: string }>, after?: () => void) =>
    start(async () => {
      const { error, success } = await action();
      if (error) {
        toast.error(error);
      } else {
        if (success) toast.success(success);
        after?.();
      }
      router.refresh();
    });
  return { pending, run };
}
