import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-[420px] w-full bg-surface border border-border-hairline rounded-card p-8 shadow-card text-center flex flex-col items-center gap-4">
        <span className="px-2.5 py-1 rounded-badge bg-primary-wash text-on-primary-wash font-mono text-[12px] font-semibold">
          404
        </span>
        <h1 className="text-[22px] font-bold text-ink tracking-[-0.02em]">Page introuvable</h1>
        <p className="text-[14px] text-ink-secondary">
          La section demandée n&apos;existe pas ou a été déplacée dans PulseAdmin.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex items-center justify-center h-10 px-5 rounded-control bg-primary text-on-primary text-[14px] font-semibold border-b border-primary-hover hover:bg-primary-hover transition-colors"
        >
          Retour à la Vue d&apos;ensemble
        </Link>
      </div>
    </div>
  );
}
