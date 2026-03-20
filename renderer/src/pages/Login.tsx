import React, { useEffect, useState, useCallback } from 'react';
import type { Role, RestaurantSettings } from '../../../src/shared/ipc';
import { Eye, EyeOff, Lock, User, ShieldCheck, UserCircle } from 'lucide-react';

type Props = {
  onLoginSuccess: (payload: { role: Role; userId: string }) => void;
};

type Tab = 'admin' | 'cashier';

export default function Login({ onLoginSuccess }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [branding, setBranding] = useState<RestaurantSettings | null>(null);

  const loadBranding = useCallback(async () => {
    const r = await window.posApi.settings.get();
    if (r.ok) setBranding(r.settings);
  }, []);

  useEffect(() => {
    loadBranding();
    // Listen for branding updates from Settings
    window.addEventListener('pos-branding-updated', loadBranding);
    return () => window.removeEventListener('pos-branding-updated', loadBranding);
  }, [loadBranding]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return setError('Please enter both fields');
    setError('');
    setLoading(true);

    try {
      const res = await window.posApi.login({
        type: 'password',
        username,
        password_string: password,
        expected_role: activeTab
      });

      if (res.ok) {
        if (res.role !== activeTab) {
          setError(`This account belongs to ${res.role}. Please use the correct tab.`);
          return;
        }
        onLoginSuccess({ role: res.role, userId: res.userId });
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError('Connection failed');
    } finally {
      setLoading(false);
    }
  };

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

      <div 
        className="card flex-col" 
        style={{ 
          width: '100%', 
          maxWidth: 400, 
          padding: 0, 
          overflow: 'hidden', 
          position: 'relative',
          background: 'var(--panel-solid)',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {/* Logo Section */}
        <div className="flex-col align-center justify-center" style={{ padding: '48px 32px 32px' }}>
          {branding?.login_logo_data ? (
            <img 
              src={branding.login_logo_data} 
              style={{ maxHeight: 80, maxWidth: '80%', marginBottom: 24, objectFit: 'contain' }} 
              alt="Brand Logo" 
            />
          ) : (
            <div className="text-primary" style={{ marginBottom: 16 }}><ShieldCheck size={48} /></div>
          )}
          <h2 style={{ fontSize: 24, margin: 0, fontWeight: 800 }}>{branding?.restaurant_name || 'NEXA POS'}</h2>
          <p className="text-muted" style={{ fontSize: 13, marginTop: 4 }}>Please enter your credentials</p>
        </div>

        {/* Tabs */}
        <div className="flex" style={{ padding: '0 32px', borderBottom: '1px solid var(--border)' }}>
          <button 
            type="button"
            className="flex-1 text-center font-bold relative transition-all"
            style={{ 
              fontSize: 14,
              minHeight: 52,
              color: activeTab === 'admin' ? 'var(--primary)' : 'var(--muted)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
            onClick={() => { setActiveTab('admin'); setError(''); }}
          >
            <UserCircle size={18} /> Admin
            {activeTab === 'admin' && <div style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 2, background: 'var(--primary)' }} />}
          </button>
          <button 
            type="button"
            className="flex-1 text-center font-bold relative transition-all"
            style={{ 
              fontSize: 14,
              minHeight: 52,
              color: activeTab === 'cashier' ? 'var(--primary)' : 'var(--muted)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
            onClick={() => { setActiveTab('cashier'); setError(''); }}
          >
            <User size={18} /> Cashier
            {activeTab === 'cashier' && <div style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 2, background: 'var(--primary)' }} />}
          </button>
        </div>

        <div className="flex-col" style={{ padding: 40, gap: 24 }}>
          <form className="flex-col gap-6" onSubmit={handleSubmit}>
            <div className="flex-col gap-2">
              <label className="font-bold text-muted" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Username</label>
              <div style={{ position: 'relative' }}>
                <input 
                  className="input" 
                  autoFocus
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder={activeTab === 'admin' ? 'Admin ID' : 'Cashier ID'}
                  style={{ paddingLeft: 42 }}
                />
                <User size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              </div>
            </div>

            <div className="flex-col gap-2">
              <label className="font-bold text-muted" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input 
                  className="input" 
                  type={showPassword ? 'text' : 'password'} 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ padding: '10px 48px 10px 42px' }}
                />
                <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 28, height: 28, padding: 0
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && <div className="error-box" style={{ fontSize: 13 }}>{error}</div>}

            <button 
              className="btn btn-primary w-full btn-lg" 
              type="submit" 
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? 'Entering...' : `Enter ${activeTab === 'admin' ? 'Management' : 'Terminal'}`}
            </button>
          </form>

          <div style={{ textAlign: 'center' }}>
            <span className="text-muted" style={{ fontSize: 11, letterSpacing: '0.05em' }}>SECURED BY NEXA ENGINE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
