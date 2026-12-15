'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Analytics } from '@vercel/analytics/react';
import { Cookie, X } from 'lucide-react';

const CONSENT_KEY = 'pulseadmin_cookie_consent';
type ConsentState = 'all' | 'essential' | null;

export function openCookieSettings() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pulseadmin:open-cookie-settings'));
  }
}

export function CookieConsent() {
  const [consent, setConsent] = useState<ConsentState>(null);
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (saved === 'all' || saved === 'essential') {
        setConsent(saved);
        setBannerOpen(false);
      } else {
        setBannerOpen(true);
      }
    } catch {
      setBannerOpen(true);
    }

    const handleReopen = () => setBannerOpen(true);
    window.addEventListener('pulseadmin:open-cookie-settings', handleReopen);
    return () => window.removeEventListener('pulseadmin:open-cookie-settings', handleReopen);
  }, []);

  const choose = (choice: 'all' | 'essential') => {
    setConsent(choice);
    setBannerOpen(false);
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  return (
    <>
      {consent === 'all' && <Analytics />}

      {bannerOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="Gestion des cookies"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-[420px] z-[70] rounded-card bg-surface border border-border-hairline shadow-[0_20px_50px_-15px_rgba(20,22,28,0.24)] p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
              <span className="w-7 h-7 rounded-badge bg-primary-wash text-primary flex items-center justify-center shrink-0">
                <Cookie className="w-4 h-4" strokeWidth={1.8} />
              </span>
              <span>Respect de votre vie privée</span>
            </div>
            <button
              type="button"
              onClick={() => choose(consent || 'essential')}
              aria-label="Fermer et conserver uniquement les cookies essentiels"
              className="w-7 h-7 rounded-control flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-surface-subtle transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-2.5 text-[12.5px] text-ink-secondary leading-relaxed">
            PulseAdmin utilise un cookie de session strictement nécessaire à l&apos;authentification
            sécurisée (<code className="font-mono text-[11px]">HttpOnly</code>) et, avec votre
            accord, une mesure d&apos;audience anonyme (Vercel Analytics) sans publicité.{' '}
            <Link href="/confidentialite" className="font-semibold text-primary hover:underline">
              Politique de confidentialité
            </Link>
            .
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => choose('essential')}
              className="h-9 px-3 rounded-control bg-surface-subtle hover:bg-surface-muted border border-border-hairline text-[12.5px] font-semibold text-ink transition-colors"
            >
              Essentiels uniquement
            </button>
            <button
              type="button"
              onClick={() => choose('all')}
              className="h-9 px-3 rounded-control bg-primary hover:bg-primary-hover text-on-primary text-[12.5px] font-semibold transition-colors"
            >
              Tout accepter
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
