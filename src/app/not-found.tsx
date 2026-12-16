'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, Home, Sparkles } from 'lucide-react';

export default function NotFoundPage() {
  const mascotRef = useRef<HTMLDivElement>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [pulseBoost, setPulseBoost] = useState(false);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!mascotRef.current) return;
      const rect = mascotRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 5;
      setEyeOffset({
        x: Math.max(-maxOffset, Math.min(maxOffset, (dx / dist) * maxOffset)),
        y: Math.max(-maxOffset, Math.min(maxOffset, (dy / dist) * maxOffset)),
      });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 150);
    }, 3800);
    return () => clearInterval(interval);
  }, []);

  const triggerPing = () => {
    setPulseBoost(true);
    setTimeout(() => setPulseBoost(false), 750);
  };

  return (
    <div className="min-h-dvh bg-background text-ink flex flex-col justify-between px-4 py-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      {/* Top Brand */}
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-badge bg-primary flex items-center justify-center">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          </span>
          <span className="text-[15px] font-bold tracking-[-0.015em] text-ink">PulseAdmin</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-badge bg-surface border border-border-hairline font-mono text-[12px] font-semibold text-ink-secondary">
          ERR_404
        </span>
      </header>

      {/* Center Interactive Mascot Card */}
      <main className="flex-1 flex flex-col items-center justify-center py-8">
        <div className="w-full max-w-[480px] bg-surface border border-border-hairline rounded-card p-6 sm:p-8 shadow-card flex flex-col items-center text-center gap-5">
          {/* Interactive Cobalt Mascot */}
          <div
            ref={mascotRef}
            onClick={triggerPing}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') triggerPing();
            }}
            aria-label="Mascotte PulseAdmin interactive — cliquez pour envoyer un signal"
            className={`relative w-32 h-32 cursor-pointer select-none transition-transform duration-300 ${
              pulseBoost ? 'scale-105' : 'hover:scale-[1.03]'
            }`}
          >
            <div
              className={`absolute inset-2 rounded-[28px] bg-primary/15 blur-xl transition-opacity duration-500 ${
                pulseBoost ? 'opacity-100 scale-110' : 'opacity-60'
              }`}
            />
            <svg
              viewBox="0 0 140 140"
              className="relative w-full h-full drop-shadow-[0_12px_20px_rgba(37,71,208,0.22)]"
              aria-hidden="true"
            >
              {/* Antenna */}
              <line
                x1="70"
                y1="14"
                x2="70"
                y2="28"
                stroke="#2547D0"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle
                cx="70"
                cy="12"
                r={pulseBoost ? '7' : '5'}
                fill={pulseBoost ? '#EA580C' : '#2547D0'}
              />

              {/* Rounded Cobalt Body */}
              <rect
                x="22"
                y="28"
                width="96"
                height="86"
                rx="26"
                fill="#2547D0"
              />
              <rect
                x="32"
                y="38"
                width="76"
                height="46"
                rx="16"
                fill="#16286B"
              />

              {/* Eyes tracking cursor */}
              <g transform={`translate(${eyeOffset.x}, ${eyeOffset.y})`}>
                {blinking ? (
                  <>
                    <line
                      x1="48"
                      y1="61"
                      x2="60"
                      y2="61"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="80"
                      y1="61"
                      x2="92"
                      y2="61"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </>
                ) : (
                  <>
                    <circle cx="54" cy="60" r="7" fill="#FFFFFF" />
                    <circle cx="56" cy="58" r="2.2" fill="#16286B" />
                    <circle cx="86" cy="60" r="7" fill="#FFFFFF" />
                    <circle cx="88" cy="58" r="2.2" fill="#16286B" />
                  </>
                )}
              </g>

              {/* ECG Pulse Smile */}
              <polyline
                points="44,98 56,98 62,90 69,105 76,94 82,98 96,98"
                fill="none"
                stroke={pulseBoost ? '#FDBA74' : '#C7D4FA'}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="flex flex-col gap-2">
            <span className="inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold text-primary">
              <Compass className="w-3.5 h-3.5" />
              <span>Signal introuvable · Erreur 404</span>
            </span>
            <h1 className="text-[24px] sm:text-[28px] leading-tight font-bold tracking-[-0.025em] text-ink">
              Cette page n&apos;existe pas
            </h1>
            <p className="text-[13.5px] text-ink-secondary leading-relaxed">
              L&apos;URL demandée a peut-être été déplacée ou supprimée. Cliquez sur notre mascotte
              pour tester le signal ou revenez en lieu sûr.
            </p>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <Link
              href="/dashboard"
              className="h-10 px-4 rounded-control bg-primary text-on-primary text-[13.5px] font-semibold hover:bg-primary-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Tableau de bord</span>
            </Link>
            <Link
              href="/connexion"
              className="h-10 px-4 rounded-control bg-surface-subtle border border-border-hairline text-[13.5px] font-semibold text-ink hover:bg-surface-muted transition-colors inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Page de connexion</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={triggerPing}
            className="text-[12px] font-medium text-ink-secondary hover:text-primary inline-flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{pulseBoost ? 'Signal détecté · Tout est opérationnel !' : 'Tester le signal PulseAdmin'}</span>
          </button>
        </div>
      </main>

      <footer className="max-w-4xl w-full mx-auto flex flex-wrap items-center justify-center gap-4 text-[12px] text-ink-secondary">
        <Link href="/confidentialite" className="hover:text-ink hover:underline">
          Confidentialité
        </Link>
        <span>·</span>
        <Link href="/cgu" className="hover:text-ink hover:underline">
          CGU
        </Link>
      </footer>
    </div>
  );
}
