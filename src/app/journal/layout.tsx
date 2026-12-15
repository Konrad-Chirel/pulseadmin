import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Journal d'activité",
  description: "Historique d'audit temps réel filtrable par calendrier, catégorie et recherche.",
  robots: { index: false, follow: false },
};

export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
