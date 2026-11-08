import { Download, Search, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { UserList } from "@/components/admin/user-list";
import { PageHeader, Pagination } from "@/components/app/page-header";
import { CreateUserDialog } from "@/components/app/user-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireRole } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { getFilieres } from "@/lib/filiere-server";
import { ROLE_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

export const metadata: Metadata = { title: "Utilisateurs" };

const PAGE_SIZE = 30;
const COLUMNS = "id, email, full_name, role, is_active, avatar_path, created_at";
/** Aucun compte n'a cet identifiant : un filtre sans résultat reste une requête valide. */
const NO_ID = "00000000-0000-0000-0000-000000000000";

export default async function UsersPage(props: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; filiere?: string; page?: string }>;
}) {
  const searchParams = await props.searchParams;
  const [admin, supabase, filieres] = await Promise.all([requireRole("admin"), createClient(), getFilieres()]);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const role = (Object.keys(ROLE_LABELS) as Role[]).find((r) => r === searchParams.role);
  const status = searchParams.status === "actifs" || searchParams.status === "desactives" ? searchParams.status : undefined;
  const options = [...new Set(filieres.values())].sort((a, b) => a.localeCompare(b, "fr"));
  const filiere = options.find((f) => f === searchParams.filiere);

  let query = supabase.from("profiles").select(COLUMNS, { count: "exact" }).order("created_at", { ascending: false });
  if (role) query = query.eq("role", role);
  if (status) query = query.eq("is_active", status === "actifs");
  if (filiere) {
    const ids = [...filieres].filter(([, value]) => value === filiere).map(([id]) => id);
    query = query.in("id", ids.length ? ids : [NO_ID]);
  }
  if (q) {
    // Les caractères de syntaxe du filtre PostgREST sont retirés de la recherche.
    const term = q.replace(/[%,()*\\]/g, " ");
    query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
  }
  const from = (page - 1) * PAGE_SIZE;
  const [result, teacherRows] = await Promise.all([
    query.range(from, from + PAGE_SIZE - 1),
    supabase.from("profiles").select("id, full_name, email").eq("role", "teacher").eq("is_active", true).order("full_name"),
  ]);
  const users = rows<Omit<Profile, "permissions">>(result).map((u) => ({ ...u, permissions: [] }) as Profile);
  const count = result.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const filters = { ...(q && { q }), ...(role && { role }), ...(status && { status }), ...(filiere && { filiere }) };
  const pageLink = (p: number) => `/admin/utilisateurs?${new URLSearchParams({ ...filters, page: String(p) })}`;

  return (
    <>
      <PageHeader
        title="Utilisateurs"
        description={`${count} compte${count > 1 ? "s" : ""}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href={`/api/admin/export?${new URLSearchParams({ type: "utilisateurs", ...filters })}`}><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter</a></Button>
            <Button asChild variant="outline"><Link href="/admin/utilisateurs/importer"><Upload aria-hidden className="mr-2 h-4 w-4" /> Importer</Link></Button>
            <CreateUserDialog />
          </div>
        }
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Rechercher un nom ou un email" aria-label="Rechercher" className="pl-9" />
        </div>
        <select name="role" defaultValue={role ?? ""} aria-label="Filtrer par rôle" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Tous les rôles</option>
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
        <select name="status" defaultValue={status ?? ""} aria-label="Filtrer par statut" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Tous les statuts</option>
          <option value="actifs">Actifs</option>
          <option value="desactives">Désactivés</option>
        </select>
        {options.length > 0 && (
          <select name="filiere" defaultValue={filiere ?? ""} aria-label="Filtrer par filière" className="h-10 max-w-[16rem] rounded-lg border bg-card px-3">
            <option value="">Toutes les filières</option>
            {options.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        )}
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>

      <UserList
        users={users}
        teachers={rows<Pick<Profile, "id" | "full_name" | "email">>(teacherRows)}
        currentUserId={admin.id}
        filieres={Object.fromEntries(users.flatMap((u) => (filieres.has(u.id) ? [[u.id, filieres.get(u.id)!]] : [])))}
      />
      <Pagination page={page} pages={pages} href={pageLink} />
    </>
  );
}
