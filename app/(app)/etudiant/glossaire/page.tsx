import { BookA, Layers } from "lucide-react";
import type { Metadata } from "next";
import { GlossaryBrowser } from "@/components/student/glossary-browser";
import { PageBanner } from "@/components/student/page-banner";
import { requireUser } from "@/lib/auth";
import { plural } from "@/lib/format";
import { getGlossary } from "@/lib/glossary";

export const metadata: Metadata = { title: "Glossaire" };

export default async function GlossaryPage() {
  await requireUser();
  const { entries, moduleCount } = await getGlossary();
  const sorted = [...entries].sort((a, b) => a.term.localeCompare(b.term, "fr"));

  return (
    <>
      <PageBanner
        eyebrow="Apprendre"
        title="Le glossaire"
        description="Tous les mots de l'informatique rencontrés dans la formation, expliqués simplement."
        photo="bureau-livres"
        stats={[
          { icon: BookA, label: "définis", value: plural(entries.length, "mot") },
          { icon: Layers, label: "couverts", value: plural(moduleCount, "module") },
        ]}
      />
      <GlossaryBrowser entries={sorted} />
    </>
  );
}
