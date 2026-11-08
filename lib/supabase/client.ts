import { createBrowserClient } from "@supabase/ssr";

/** Client Supabase du navigateur : agit sous l'identité de l'utilisateur, limité par RLS. */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
