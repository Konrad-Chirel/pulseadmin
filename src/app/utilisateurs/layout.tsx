import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Utilisateurs',
  description: 'Gestion complète des comptes, statuts, invitations e-mail et forfaits utilisateurs.',
  robots: { index: false, follow: false },
};

export default function UtilisateursLayout({ children }: { children: React.ReactNode }) {
  return children;
}
