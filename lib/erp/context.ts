import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ErpStudent = { id: string; name: string; self: boolean; class: string | null };
export type ErpEstablishment = {
  id: string; name: string; code: string; kind: string; city: string | null; currency: string; timezone: string; color: string | null; is_demo: boolean;
  roles: string[]; caps: string[]; limits: string[]; modules: string[]; trial_ends_on: string | null;
  year: { id: string; label: string } | null; staff_id: string | null; students: ErpStudent[];
  support: { reason: string; ends_at: string; by: string } | null;
};
export type ErpContext = { platform_admin: boolean; owns_tenant: boolean; suspended: boolean; establishments: ErpEstablishment[] };

export const EST_COOKIE = "gnosis-est";

export const getErpContext = cache(async (): Promise<ErpContext> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("erp_context");
  if (error) throw new Error(`Contexte indisponible : ${error.message}`);
  return data as ErpContext;
});

/** Établissement choisi (cookie), sinon le premier où la personne travaille. */
export async function activeEstablishment(ctx: ErpContext) {
  const chosen = (await cookies()).get(EST_COOKIE)?.value;
  return ctx.establishments.find((e) => e.id === chosen) ?? ctx.establishments.find((e) => e.roles.length > 0) ?? ctx.establishments[0] ?? null;
}

export type Erp = Awaited<ReturnType<typeof requireErp>>;

/** Garde des pages ERP : personne connectée, établissement, droit éventuel. */
export async function requireErp(...caps: string[]) {
  const profile = await requireUser();
  const ctx = await getErpContext();
  const est = await activeEstablishment(ctx);
  if (!est) redirect(ctx.platform_admin ? "/plateforme" : "/demarrage");
  const staff = est.roles.length > 0;
  if (!staff && caps.length) redirect("/erp/famille");
  if (caps.length && !caps.some((c) => est.caps.includes(c))) redirect("/erp?refus=1");
  return {
    profile, ctx, est, staff,
    can: (cap: string) => est.caps.includes(cap),
    canAny: (list: string[]) => list.some((c) => est.caps.includes(c)),
    blocked: (module: string, action: string) => est.limits.includes(`${module}:${action}`),
  };
}

/** Page d'accueil d'une personne connectée, d'après ses établissements. */
export async function erpHome(): Promise<string | null> {
  const ctx = await getErpContext().catch(() => null);
  if (!ctx) return null;
  if (ctx.establishments.some((e) => e.roles.length > 0)) return "/erp";
  if (ctx.establishments.some((e) => e.students.length > 0)) return "/erp/famille";
  if (ctx.platform_admin) return "/plateforme";
  return null;
}
