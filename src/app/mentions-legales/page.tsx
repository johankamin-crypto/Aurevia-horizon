import type { Metadata } from "next";
import { LegalPage, legalMetadata } from "@/components/legal-page";

// Page publique (accessible sans connexion), contenu dans src/lib/legal/documents.ts.
export async function generateMetadata(): Promise<Metadata> {
  return legalMetadata("mentions");
}

export default function MentionsLegalesPage() {
  return <LegalPage id="mentions" />;
}
