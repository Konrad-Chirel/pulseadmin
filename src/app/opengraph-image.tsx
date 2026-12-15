import { ImageResponse } from 'next/og';

export const alt = 'PulseAdmin — Back-office administrateur SaaS';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#16286B',
          backgroundImage:
            'radial-gradient(circle at 88% 12%, rgba(59, 130, 246, 0.34), transparent 45%), radial-gradient(circle at 12% 88%, rgba(37, 71, 208, 0.45), transparent 50%)',
          padding: '64px 72px',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                backgroundColor: '#2547D0',
                border: '1px solid rgba(255,255,255,0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '30px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                PulseAdmin
              </span>
              <span style={{ fontSize: '15px', color: '#C7D4FA' }}>
                Back-office Administrateur SaaS
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '8px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(255, 255, 255, 0.10)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              color: '#E0E7FF',
              fontSize: '15px',
              fontWeight: 700,
            }}
          >
            Next.js 15 • RBAC • Supabase RLS • OAuth 2.0
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '940px' }}>
          <div
            style={{
              fontSize: '58px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
            }}
          >
            Pilotez votre SaaS en toute clarté.
          </div>
          <div
            style={{
              fontSize: '23px',
              lineHeight: 1.45,
              color: '#C7D4FA',
              maxWidth: '840px',
            }}
          >
            Gestion des comptes en 1 clic, matrice de rôles et permissions temps réel, journal d&apos;activité filtrable par calendrier et invitations par e-mail.
          </div>
        </div>

        {/* Bottom KPI Strip */}
        <div style={{ display: 'flex', gap: '22px' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 26px',
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              color: '#14161C',
              minWidth: '240px',
            }}
          >
            <span style={{ fontSize: '13px', color: '#555B66', textTransform: 'uppercase', fontWeight: 700 }}>
              Utilisateurs actifs
            </span>
            <span style={{ fontSize: '30px', fontWeight: 800, color: '#2547D0', marginTop: '4px' }}>
              1 248 (+6,8 %)
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 26px',
              borderRadius: '16px',
              backgroundColor: 'rgba(255,255,255,0.10)',
              border: '1px solid rgba(255,255,255,0.18)',
              minWidth: '240px',
            }}
          >
            <span style={{ fontSize: '13px', color: '#C7D4FA', textTransform: 'uppercase', fontWeight: 700 }}>
              Contrôle d&apos;accès
            </span>
            <span style={{ fontSize: '28px', fontWeight: 800, color: '#FFFFFF', marginTop: '4px' }}>
              RBAC &amp; Audit Live
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '20px 26px',
              borderRadius: '16px',
              backgroundColor: 'rgba(255,255,255,0.10)',
              border: '1px solid rgba(255,255,255,0.18)',
              minWidth: '260px',
            }}
          >
            <span style={{ fontSize: '13px', color: '#C7D4FA', textTransform: 'uppercase', fontWeight: 700 }}>
              Sécurité
            </span>
            <span style={{ fontSize: '28px', fontWeight: 800, color: '#FFFFFF', marginTop: '4px' }}>
              scrypt • CSP • RLS
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
