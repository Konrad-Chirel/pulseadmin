import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { PulseAdminProvider } from '@/context/PulseAdminContext';
import { CookieConsent } from '@/components/layout/CookieConsent';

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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://pulseadmin-iota.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'PulseAdmin — Back-office administrateur SaaS',
    template: '%s · PulseAdmin',
  },
  description:
    'Back-office SaaS moderne pour piloter votre produit digital : gestion des utilisateurs, contrôle d’accès RBAC, journal d’activité en temps réel, Google OAuth et persistance PostgreSQL.',
  keywords: [
    'PulseAdmin',
    'back-office SaaS',
    'dashboard administrateur',
    'RBAC',
    'Next.js 15',
    'Supabase',
    'gestion utilisateurs',
  ],
  authors: [{ name: 'Konrad Chirel' }],
  creator: 'Konrad Chirel',
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: SITE_URL,
    siteName: 'PulseAdmin',
    title: 'PulseAdmin — Back-office administrateur SaaS',
    description:
      'Pilotez vos utilisateurs, rôles et permissions RBAC, journaux d’activité et sécurité en toute clarté.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PulseAdmin — Back-office administrateur SaaS',
    description:
      'Back-office SaaS complet : RBAC, Google OAuth 2.0, journal d’activité, Supabase PostgreSQL et Resend.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#2547D0',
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
  const themeInitScript = `(function(){try{var t=localStorage.getItem('pulseadmin_theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-background text-ink font-sans antialiased selection:bg-primary-wash selection:text-on-primary-wash">
        <PulseAdminProvider>
          {children}
          <CookieConsent />
        </PulseAdminProvider>
      </body>
    </html>
  );
}
