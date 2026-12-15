import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Espace membre',
  description: 'Consultez votre profil, votre forfait, votre sécurité et votre historique de compte.',
  robots: { index: false, follow: false },
};

export default function EspaceMembreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
