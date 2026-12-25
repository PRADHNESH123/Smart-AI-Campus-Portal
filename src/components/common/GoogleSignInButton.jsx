import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function GoogleSignInButton({ role = 'student', onError }) {
  const { loginWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    if (onError) onError('');

    const res = await loginWithGoogle(role);
    if (!res?.success) {
      setBusy(false);
      if (onError) {
        onError(res?.message || 'Could not start Google Sign-In. Please check Supabase Google Auth configuration.');
      }
    }
  };

  return (
    <div style={{ marginTop: '1rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.9rem',
          color: 'var(--slate-400)',
          fontSize: '0.75rem',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        <div style={{ flex: 1, height: '1px', background: 'var(--slate-200)' }} />
        <span>or</span>
        <div style={{ flex: 1, height: '1px', background: 'var(--slate-200)' }} />
      </div>

      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.65rem',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--radius-lg)',
          background: '#ffffff',
          border: '1.5px solid var(--slate-300)',
          color: 'var(--slate-800)',
          fontSize: '0.9rem',
          fontWeight: 600,
          cursor: busy ? 'wait' : 'pointer',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
          transition: 'all 0.18s ease',
          opacity: busy ? 0.7 : 1
        }}
        onMouseEnter={(e) => {
          if (!busy) {
            e.currentTarget.style.background = 'var(--slate-50)';
            e.currentTarget.style.borderColor = 'var(--slate-400)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = '#ffffff';
          e.currentTarget.style.borderColor = 'var(--slate-300)';
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>{busy ? 'Redirecting to Google...' : 'Sign in with Google'}</span>
      </button>
    </div>
  );
}
