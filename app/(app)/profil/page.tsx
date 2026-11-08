import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/app/page-header";
import { AvatarForm, ChangePasswordForm, EmailPreference, ProfileFiliereForm, ProfileNameForm } from "@/components/app/profile-forms";
import { requireUser } from "@/lib/auth";
import { avatarUrl } from "@/lib/avatar";
import { filiereOf } from "@/lib/filiere";
import { formatDate, ROLE_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mon profil" };

/** Lue auprès du serveur d'authentification : le jeton de session peut dater d'avant un changement. */
async function currentFiliere() {
  const { data } = await (await createClient()).auth.getUser();
  return filiereOf(data.user?.user_metadata);
}

export default async function ProfilePage() {
  const profile = await requireUser();
  const supabase = await createClient();
  const [{ data: preference }, avatar, filiere] = await Promise.all([
    supabase.from("profiles").select("email_optout").eq("id", profile.id).maybeSingle(),
    avatarUrl(profile.avatar_path),
    currentFiliere(),
  ]);
  return (
    <div className="max-w-2xl">
      <PageHeader title="Mon profil" />
      <div className="space-y-6">
        <Section title="Ma photo">
          <AvatarForm userId={profile.id} name={profile.full_name || profile.email} url={avatar} />
        </Section>
        <dl className="surface grid gap-3 p-5 sm:grid-cols-3">
          <div className="min-w-0"><dt className="text-sm text-muted-foreground">Adresse email</dt><dd className="truncate font-bold">{profile.email}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Rôle</dt><dd className="font-bold">{ROLE_LABELS[profile.role]}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Inscrit depuis le</dt><dd className="font-bold">{formatDate(profile.created_at)}</dd></div>
        </dl>
        <Section title="Mes informations" description="Ce nom figurera sur votre attestation.">
          <ProfileNameForm fullName={profile.full_name} />
        </Section>
        <Section title="Ma filière" description="Elle permet à l'équipe pédagogique de vous retrouver.">
          <ProfileFiliereForm filiere={filiere} />
        </Section>
        <Section title="Mot de passe">
          <ChangePasswordForm />
        </Section>
        <Section title="Emails" description="Les messages groupés de la formation. Les emails de sécurité, comme le mot de passe oublié, restent toujours envoyés.">
          <EmailPreference optedOut={!!preference?.email_optout} />
        </Section>
      </div>
    </div>
  );
}
