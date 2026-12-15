'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F6F5F1',
          color: '#14161C',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '420px',
            width: '100%',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E7E5DE',
            borderRadius: '14px',
            padding: '28px',
            textAlign: 'center',
          }}
        >
          <h1 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 700 }}>
            Incident technique temporaire
          </h1>
          <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#555B66', lineHeight: 1.5 }}>
            PulseAdmin a intercepté une erreur critique. Cliquez ci-dessous pour recharger
            l&apos;application.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              height: '40px',
              padding: '0 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#2547D0',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Recharger PulseAdmin
          </button>
        </div>
      </body>
    </html>
  );
}
