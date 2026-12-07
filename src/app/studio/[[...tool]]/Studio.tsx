'use client';

import { NextStudio } from 'next-sanity/studio';
import config from '../../../../sanity.config';
import { isSanityConfigured } from '@/sanity/env';

export function Studio() {
  if (!isSanityConfigured) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '1.5rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          backgroundColor: '#f8fafc',
          color: '#0f172a',
        }}
      >
        <div
          style={{
            maxWidth: '32rem',
            width: '100%',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '1rem',
            padding: '1.75rem',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
          }}
        >
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.75rem' }}>
            Configuration Sanity requise
          </h1>
          <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, margin: '0 0 1rem', color: '#475569' }}>
            Définis les variables d&apos;environnement Sanity dans <code>.env.local</code> pour
            activer le Studio embarqué EDPD :
          </p>
          <pre
            style={{
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              padding: '0.875rem 1rem',
              borderRadius: '0.5rem',
              fontSize: '0.8125rem',
              overflowX: 'auto',
              margin: 0,
            }}
          >
            {`NEXT_PUBLIC_SANITY_PROJECT_ID="votre-project-id"\nNEXT_PUBLIC_SANITY_DATASET="production"`}
          </pre>
        </div>
      </main>
    );
  }

  return <NextStudio config={config} />;
}
