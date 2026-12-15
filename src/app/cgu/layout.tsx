import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation (CGU)",
  description: "Conditions d'accès, gestion des rôles RBAC et règles de sécurité de la plateforme PulseAdmin.",
};

export default function CguLayout({ children }: { children: React.ReactNode }) {
  return children;
}
