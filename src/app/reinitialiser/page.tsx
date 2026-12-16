'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldAlert } from 'lucide-react';

function ResetContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Lien de réinitialisation manquant.');
      setLoading(false);
      return;
    }
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.valid) {
          setError(data.error || 'Ce lien est expiré ou invalide.');
        } else {
          setEmail(data.email || '');
        }
      })
      .catch(() => setError('Impossible de vérifier ce lien.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Impossible de réinitialiser le mot de passe.');
      } else {
        setDone(true);
      }
    } catch {
      setError('Erreur réseau. Réessayez.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background text-ink flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[440px] bg-surface border border-border-hairline rounded-card p-6 sm:p-8 shadow-card flex flex-col gap-5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-badge bg-primary flex items-center justify-center shrink-0">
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
          <span className="text-[16px] font-bold text-ink">PulseAdmin</span>
        </div>

        {loading ? (
          <div className="flex flex-col gap-4 py-2" aria-busy="true" aria-label="Vérification du lien sécurisé">
            <div className="flex flex-col gap-2">
              <div className="h-6 w-44 animate-pulse rounded-control bg-surface-muted" />
              <div className="h-4 w-3/4 animate-pulse rounded-control bg-surface-muted" />
            </div>
            <div className="h-10 w-full animate-pulse rounded-control bg-surface-muted" />
            <div className="h-10 w-full animate-pulse rounded-control bg-surface-muted" />
            <div className="h-10 w-full animate-pulse rounded-control bg-surface-muted" />
          </div>
        ) : done ? (
          <div className="flex flex-col items-center text-center gap-3 py-2">
            <span className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </span>
            <h1 className="text-[20px] font-bold text-ink">Mot de passe mis à jour</h1>
            <p className="text-[13px] text-ink-secondary">
              Votre nouveau mot de passe pour <strong>{email}</strong> est enregistré.
            </p>
            <Link
              href="/connexion"
              className="mt-2 w-full h-10 rounded-control bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Se connecter</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : !email ? (
          <div className="flex flex-col items-center text-center gap-3 py-2">
            <span className="w-12 h-12 rounded-full bg-danger-container text-danger flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </span>
            <h1 className="text-[19px] font-bold text-ink">Lien expiré</h1>
            <p className="text-[13px] text-ink-secondary">{error}</p>
            <Link
              href="/connexion"
              className="mt-2 h-10 px-4 rounded-control border border-border-strong text-[13px] font-semibold text-ink hover:bg-surface-subtle inline-flex items-center justify-center"
            >
              Retour à la connexion
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="text-[22px] font-bold text-ink tracking-[-0.02em]">
                Nouveau mot de passe
              </h1>
              <p className="text-[13px] text-ink-secondary">
                Définissez un nouveau mot de passe pour <strong>{email}</strong>.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reset-pwd" className="text-[12px] font-semibold text-ink">
                  Nouveau mot de passe
                </label>
                <div className="relative flex items-center">
                  <input
                    id="reset-pwd"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="8 caractères minimum"
                    required
                    className="w-full h-10 pl-3 pr-10 rounded-control bg-surface border border-border-strong text-[14px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label="Afficher ou masquer"
                    className="absolute right-2 w-8 h-8 inline-flex items-center justify-center text-ink-secondary hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="reset-confirm" className="text-[12px] font-semibold text-ink">
                  Confirmer le mot de passe
                </label>
                <input
                  id="reset-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value);
                    setError('');
                  }}
                  required
                  className="w-full h-10 px-3 rounded-control bg-surface border border-border-strong text-[14px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {error && (
                <p className="text-[13px] font-medium text-danger bg-danger-container px-3 py-2 rounded-control">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-control bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                <span>{submitting ? 'Enregistrement…' : 'Mettre à jour le mot de passe'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <ResetContent />
    </Suspense>
  );
}
