import React from 'react';

export default function Spinner({ size = 24, fullScreen = false, text = '' }) {
  const spinner = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        style={{ animation: 'spin 0.8s linear infinite' }}
      >
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <circle cx="12" cy="12" r="10" stroke="#e2e8f0" strokeWidth="3" />
        <path
          d="M12 2a10 10 0 0 1 10 10"
          stroke="#4f46e5"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {text && <span style={{ fontSize: 13, color: '#64748b' }}>{text}</span>}
    </div>
  );

  if (fullScreen) {
    return (
      <div
        style={{
          position: 'fixed', inset: 0, background: '#f8fafc',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
        }}
      >
        {spinner}
      </div>
    );
  }
  return spinner;
}
