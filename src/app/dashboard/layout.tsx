import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Vue d'ensemble",
  description: 'Tableau de bord administrateur PulseAdmin : KPIs, revenus, activité et comptes récents.',
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
