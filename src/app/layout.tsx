import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { PulseAdminProvider } from '@/context/PulseAdminContext';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PulseAdmin — Back-office administrateur SaaS',
  description:
    'Tableau de bord administrateur pour piloter votre produit digital : gestion des utilisateurs, rôles et permissions, journal d’activité et paramètres plateforme.',
};

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}>
      <body className="bg-background text-ink font-sans antialiased selection:bg-primary-wash selection:text-on-primary-wash">
        <PulseAdminProvider>{children}</PulseAdminProvider>
      </body>
    </html>
  );
}
