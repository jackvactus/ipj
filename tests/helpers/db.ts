import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { formation } from "../../lib/content";
import { buildSeedSql } from "../../lib/content/seed-sql";

/** Reproduit le strict nécessaire de l'environnement Supabase. */
const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create schema storage;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid,
  aud text,
  role text,
  email text,
  encrypted_password text,
  email_confirmed_at timestamptz,
  raw_app_meta_data jsonb default '{}',
  raw_user_meta_data jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  confirmation_token text,
  recovery_token text,
  email_change text,
  email_change_token_new text
);

create table auth.identities (
  provider_id text,
  user_id uuid references auth.users (id) on delete cascade,
  identity_data jsonb,
  provider text,
  last_sign_in_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz
);

create schema extensions;
create function extensions.gen_salt(text) returns text language sql immutable as $$ select 'sel' $$;
create function extensions.crypt(text, text) returns text language sql immutable as $$ select $1 $$;

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table storage.buckets (
  id text primary key, name text, public boolean,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text
);
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
$$;
alter table storage.objects enable row level security;

grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

export type Db = Awaited<ReturnType<typeof createDb>>;

export async function createDb() {
  const pg = new PGlite();
  await pg.exec(SUPABASE_STUB);

  const dir = join(process.cwd(), "supabase", "migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await pg.exec(readFileSync(join(dir, file), "utf8"));
  }

  await pg.exec(`begin;\n${buildSeedSql(formation)}\ncommit;`);

  /** Exécute en superutilisateur (équivalent du back-office SQL). */
  const root = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) =>
    (await pg.query<T>(sql, params)).rows;

  /** Exécute sous l'identité d'un visiteur ou d'un utilisateur connecté. */
  const as = async <T = Record<string, unknown>>(uid: string | null, sql: string, params: unknown[] = []) =>
    pg.transaction(async (tx) => {
      await tx.exec(`set local role ${uid ? "authenticated" : "anon"};`);
      await tx.exec(`set local request.jwt.claim.sub = '${uid ?? ""}';`);
      return (await tx.query<T>(sql, params)).rows;
    });

  const createUser = async (email: string, role: "student" | "teacher" | "admin" = "student") => {
    const [u] = await root<{ id: string }>(
      `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
      [email, JSON.stringify({ full_name: email.split("@")[0] })],
    );
    if (role !== "student") await root(`update public.profiles set role = $1 where id = $2`, [role, u.id]);
    return u.id;
  };

  return { pg, root, as, createUser };
}
