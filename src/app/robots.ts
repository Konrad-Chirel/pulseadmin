import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://pulseadmin-iota.vercel.app';
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/connexion', '/confidentialite', '/cgu'],
      disallow: [
        '/api/',
        '/dashboard',
        '/utilisateurs',
        '/journal',
        '/roles',
        '/parametres',
        '/espace-membre',
        '/invitation',
        '/reinitialiser',
      ],
    },
    sitemap: `${baseUrl.replace(/\/+$/, '')}/sitemap.xml`,
  };
}
