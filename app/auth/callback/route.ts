import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/origin";

/**
 * Point de retour des liens envoyés par email (confirmation, mot de passe oublié).
 * L'adresse de retour vient des en-têtes transmis par l'hébergeur : derrière un
 * proxy, `request.nextUrl.origin` peut désigner l'adresse interne (localhost).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = await requestOrigin();
  const rawNext = searchParams.get("next") ?? "/tableau-de-bord";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/tableau-de-bord";
  const supabase = await createClient();

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("Lien incomplet") };

  if (error) return NextResponse.redirect(new URL("/connexion?erreur=lien", origin));
  return NextResponse.redirect(new URL(next, origin));
}
