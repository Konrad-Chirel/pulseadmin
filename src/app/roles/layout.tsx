import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Rôles & permissions',
  description: 'Matrice de contrôle d’accès RBAC : Super admin, Admin, Support, Utilisateur et rôles sur mesure.',
  robots: { index: false, follow: false },
};

export default function RolesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
