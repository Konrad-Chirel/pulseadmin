import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Connexion & Inscription',
  description:
    'Connectez-vous ou créez votre compte PulseAdmin par e-mail, mot de passe sécurisé ou Google OAuth 2.0.',
};

export default function ConnexionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
