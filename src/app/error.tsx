'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function ErrorBoundaryPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[PulseAdmin ErrorBoundary]', error);
  }, [error]);

  return (
    <div className="min-h-dvh bg-background text-ink flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-[440px] bg-surface border border-border-hairline rounded-card p-6 sm:p-8 shadow-card flex flex-col items-center text-center gap-4">
        <span className="w-12 h-12 rounded-full bg-danger-container text-danger flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" strokeWidth={1.8} />
        </span>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-[20px] font-bold tracking-[-0.015em] text-ink">
            Une erreur inattendue est survenue
          </h1>
          <p className="text-[13.5px] text-ink-secondary leading-relaxed">
            L&apos;interface a rencontré un incident temporaire. Vos données enregistrées dans
            Supabase restent intactes.
          </p>
          {error.digest && (
            <p className="font-mono text-[11px] text-ink-muted mt-1">Réf. : {error.digest}</p>
          )}
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={reset}
            className="h-10 px-4 rounded-control bg-primary text-on-primary text-[13.5px] font-semibold hover:bg-primary-hover transition-colors inline-flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Réessayer</span>
          </button>
          <Link
            href="/"
            className="h-10 px-4 rounded-control bg-surface-subtle border border-border-hairline text-[13.5px] font-semibold text-ink hover:bg-surface-muted transition-colors inline-flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Accueil</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
