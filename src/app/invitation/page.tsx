'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldAlert } from 'lucide-react';

interface InviteInfo {
  name: string;
  email: string;
  roleLabel: string;
  plan: string;
}

function InvitationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [productName, setProductName] = useState('Nova Learn');
  const [alreadyActive, setAlreadyActive] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Lien d'invitation manquant.");
      setLoading(false);
      return;
    }
    fetch(`/api/users/accept-invite?token=${encodeURIComponent(token)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.valid) {
          setError(data.error || "Ce lien d'invitation est expiré ou invalide.");
        } else {
          setInvite(data.invite);
          setProductName(data.productName || 'Nova Learn');
          setAlreadyActive(Boolean(data.alreadyActive));
        }
      })
      .catch(() => setError("Impossible de vérifier l'invitation."))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/users/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible d'activer le compte.");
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
          <span className="text-[16px] font-bold text-ink">PulseAdmin · {productName}</span>
        </div>

        {loading ? (
          <div className="flex flex-col gap-4 py-2" aria-busy="true" aria-label="Vérification de votre invitation">
            <div className="flex flex-col gap-2">
              <div className="h-6 w-48 animate-pulse rounded-control bg-surface-muted" />
              <div className="h-4 w-full animate-pulse rounded-control bg-surface-muted" />
            </div>
            <div className="h-20 w-full animate-pulse rounded-control bg-surface-muted" />
            <div className="h-10 w-full animate-pulse rounded-control bg-surface-muted" />
            <div className="h-10 w-full animate-pulse rounded-control bg-surface-muted" />
          </div>
        ) : done || alreadyActive ? (
          <div className="flex flex-col items-center text-center gap-3 py-2">
            <span className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </span>
            <h1 className="text-[20px] font-bold text-ink">Compte activé avec succès</h1>
            <p className="text-[13px] text-ink-secondary">
              Votre accès à <strong>{productName}</strong> ({invite?.email}) est désormais actif.
              Vous pouvez vous connecter au back-office.
            </p>
            <Link
              href="/connexion"
              className="mt-2 w-full h-10 rounded-control bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover inline-flex items-center justify-center gap-2"
            >
              <span>Accéder à la connexion</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : !invite ? (
          <div className="flex flex-col items-center text-center gap-3 py-2">
            <span className="w-12 h-12 rounded-full bg-danger-container text-danger flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </span>
            <h1 className="text-[19px] font-bold text-ink">Invitation invalide</h1>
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
                Activez votre compte
              </h1>
              <p className="text-[13px] text-ink-secondary">
                Bonjour <strong>{invite.name}</strong>, choisissez un mot de passe pour rejoindre{' '}
                <strong>{productName}</strong>.
              </p>
            </div>

            <div className="rounded-control bg-surface-subtle border border-border-hairline p-3.5 flex flex-col gap-1.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">E-mail</span>
                <span className="font-mono font-medium text-ink">{invite.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">Rôle attribué</span>
                <span className="font-semibold text-primary">{invite.roleLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">Forfait</span>
                <span className="font-semibold text-ink">{invite.plan}</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="invite-password" className="text-[12px] font-semibold text-ink">
                  Choisir un mot de passe
                </label>
                <div className="relative flex items-center">
                  <input
                    id="invite-password"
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
                <span>{submitting ? 'Activation…' : 'Activer mon compte'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function InvitationPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <InvitationContent />
    </Suspense>
  );
}
