import React, { useState, useEffect, useCallback } from 'react';
import PinPad from '../PinPad/PinPad';
import type { AuthLoginResponse, Role, RestaurantSettings } from '../../../../src/shared/ipc';
import { ShieldCheck } from 'lucide-react';

type Props = {
  onUnlocked: (payload: { role: Role; userId: string }) => void;
};

export default function LockScreen({ onUnlocked }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [branding, setBranding] = useState<RestaurantSettings | null>(null);

  const loadBranding = useCallback(async () => {
    const r = await window.posApi.settings.get();
    if (r.ok) setBranding(r.settings);
  }, []);

  useEffect(() => {
    loadBranding();
    window.addEventListener('pos-branding-updated', loadBranding);
    return () => window.removeEventListener('pos-branding-updated', loadBranding);
  }, [loadBranding]);

  async function handleSubmit(pin: string) {
    setSubmitting(true);
    setError('');
    const res = await window.posApi.login({ type: 'pin', pin });
    setSubmitting(false);

    const payload: AuthLoginResponse = res;
    if (!payload.ok) {
      setError(payload.error);
      return;
    }
    onUnlocked({ role: payload.role, userId: payload.userId });
  }

  const bgStyle: React.CSSProperties = branding?.login_bg_data ? {
    backgroundImage: `url(${branding.login_bg_data})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  } : {
    background: 'var(--bg)'
  };

  return (
    <div className="flex h-full w-full align-center justify-center p-4 relative" style={{ ...bgStyle, overflow: 'hidden' }}>
      {/* Background Overlay */}
      {branding?.login_bg_data && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} />
      )}

      <div className="card flex-col align-center" style={{ padding: '64px 40px', textAlign: 'center', width: '100%', maxWidth: 400, position: 'relative', background: 'var(--panel-solid)' }}>
        <div style={{ marginBottom: 24 }}>
          {branding?.login_logo_data ? (
            <img 
              src={branding.login_logo_data} 
              style={{ maxHeight: 80, maxWidth: '80%', objectFit: 'contain' }} 
              alt="Brand Logo" 
            />
          ) : (
            <div className="text-primary"><ShieldCheck size={48} /></div>
          )}
        </div>
        
        <h2 className="tracking-tight" style={{ fontSize: 24, marginBottom: 8, fontWeight: 800 }}>Welcome Back</h2>
        <div className="text-muted" style={{ marginBottom: 40, fontSize: 14 }}>Enter your secure 4-digit PIN</div>

        <PinPad onSubmit={handleSubmit} disabled={submitting} />

        {error && <div className="error-box" style={{ marginTop: 24, fontSize: 13, width: '100%' }}>{error}</div>}
        {submitting && <div className="text-muted" style={{ marginTop: 20, fontSize: 12 }}>Verifying session...</div>}
      </div>
    </div>
  );
}
