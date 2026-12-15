import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Traitement des données personnelles, cookies RGPD, sécurité PostgreSQL et vos droits sur PulseAdmin.',
};

export default function ConfidentialiteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
