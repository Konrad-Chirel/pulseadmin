import React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText, Scale, ShieldAlert, Users } from 'lucide-react';

export default function CguPage() {
  return (
    <div className="min-h-dvh bg-background text-ink flex flex-col">
      <header className="sticky top-0 z-20 bg-surface border-b border-border-hairline pt-[env(safe-area-inset-top)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/connexion" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-badge bg-primary flex items-center justify-center shrink-0">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </span>
            <span className="text-[15px] font-bold tracking-[-0.015em] text-ink">PulseAdmin</span>
          </Link>

          <Link
            href="/connexion"
            className="h-9 px-3.5 rounded-control bg-surface border border-border-hairline text-[13px] font-semibold text-ink hover:bg-surface-subtle transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-[calc(3rem+env(safe-area-inset-bottom))] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-badge bg-primary-wash text-primary text-[12px] font-semibold w-fit">
            <Scale className="w-3.5 h-3.5" />
            Cadre d&apos;utilisation
          </span>
          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-ink">
            Conditions Générales d&apos;Utilisation (CGU)
          </h1>
          <p className="text-[13px] text-ink-secondary">
            Dernière mise à jour : 15 décembre 2026 · Plateforme PulseAdmin
          </p>
        </div>

        <div className="bg-surface border border-border-hairline rounded-card p-5 sm:p-7 shadow-card flex flex-col gap-6 text-[14px] leading-relaxed text-ink-secondary">
          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              1. Objet de la plateforme
            </h2>
            <p>
              PulseAdmin est une application web SaaS d&apos;administration et de pilotage conçue
              pour gérer les comptes utilisateurs, les rôles et permissions (RBAC), le journal
              d&apos;activité et la configuration de la plateforme. L&apos;accès et l&apos;utilisation
              de l&apos;application impliquent l&apos;acceptation sans réserve des présentes CGU.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              2. Comptes, rôles et accès
            </h2>
            <ul className="list-disc pl-5 flex flex-col gap-1.5">
              <li>
                Chaque utilisateur est responsable de la confidentialité de ses identifiants de
                connexion et des actions réalisées depuis sa session.
              </li>
              <li>
                Les droits d&apos;accès dépendent strictement du rôle attribué (
                <strong>Utilisateur</strong>, <strong>Support</strong>, <strong>Admin</strong> ou{' '}
                <strong>Super admin</strong>). Tout nouvel inscrit reçoit par défaut un accès
                membre standard sur <code className="font-mono text-[12px]">/espace-membre</code>.
              </li>
              <li>
                Un administrateur peut suspendre un compte en cas d&apos;usage abusif, de tentative
                d&apos;intrusion ou de non-respect des règles de la plateforme.
              </li>
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-primary" />
              3. Usage loyal &amp; sécurité
            </h2>
            <p>
              Il est strictement interdit de tenter de contourner les contrôles d&apos;accès,
              d&apos;automatiser des requêtes abusives ou de compromettre la disponibilité du
              service. Toutes les opérations sensibles sont journalisées à des fins d&apos;audit et
              de sécurité.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-[16px] font-bold text-ink">
              4. Propriété intellectuelle &amp; disponibilité
            </h2>
            <p>
              L&apos;interface, le code source, l&apos;identité visuelle et les contenus de
              PulseAdmin sont la propriété de Konrad Chirel. Le service est fourni dans le cadre
              d&apos;une démonstration SaaS complète, sans garantie de disponibilité ininterrompue.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-ink-secondary">
          <span>© 2026 PulseAdmin · Projet Portfolio</span>
          <div className="flex items-center gap-4">
            <Link href="/confidentialite" className="hover:text-ink hover:underline">
              Politique de confidentialité
            </Link>
            <Link href="/connexion" className="hover:text-ink hover:underline">
              Connexion
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
