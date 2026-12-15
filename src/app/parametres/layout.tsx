import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Paramètres',
  description: 'Configuration générale, inscriptions, sécurité des sessions et notifications.',
  robots: { index: false, follow: false },
};

export default function ParametresLayout({ children }: { children: React.ReactNode }) {
  return children;
}
