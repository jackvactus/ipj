import { Bookmark, Layers } from "lucide-react";
import type { Metadata } from "next";
import { Section } from "@/components/app/page-header";
import { Bookmarks, Flashcards } from "@/components/student/flashcards";
import { PageBanner } from "@/components/student/page-banner";
import { requireUser } from "@/lib/auth";
import { plural } from "@/lib/format";
import { getGlossary } from "@/lib/glossary";

export const metadata: Metadata = { title: "Révisions" };

export default async function RevisionsPage() {
  const profile = await requireUser();
  const { entries } = await getGlossary();

  return (
    <>
      <PageBanner
        eyebrow="Apprendre"
        title="Mes révisions"
        description="Testez votre mémoire carte après carte : celles que vous oubliez reviennent plus souvent."
        photo="vagues-numeriques"
        stats={[{ icon: Layers, label: "à réviser", value: plural(entries.length, "carte") }]}
      />
      <Flashcards userId={profile.id} cards={entries} />
      <Section title="Leçons à revoir" description="Celles que vous avez mises de côté. Elles restent sur cet appareil." className="mt-8">
        <Bookmarks userId={profile.id} />
      </Section>
      <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Bookmark aria-hidden className="h-4 w-4" /> Vos cartes et vos leçons à revoir sont enregistrées dans ce navigateur, pas sur le serveur.</p>
    </>
  );
}
