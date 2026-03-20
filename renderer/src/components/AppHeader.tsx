import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../theme/ThemeContext';
import type { Role } from '../../../src/shared/ipc';

type Props = {
  session: { role: Role; userId: string } | null;
  onLogout: () => void;
  onLock: () => void;
  onEndShift?: () => void;
};

export default function AppHeader({ session, onLogout, onLock, onEndShift }: Props) {
  const { theme, toggleTheme } = useTheme();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [confirmModal, setConfirmModal] = useState<'logout' | 'end_shift' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setDropdownOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    const loadLogo = () => { setLogoUrl(localStorage.getItem('pos-global-logo') || ''); };
    loadLogo();
    window.addEventListener('pos-logo-updated', loadLogo);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('pos-logo-updated', loadLogo);
    };
  }, []);

  return (
    <>
      <div style={{ padding: '12px 20px 0 20px', position: 'sticky', top: 0, zIndex: 40 }}>
        <div className="card flex align-center justify-between" style={{ height: 50, padding: '0 18px', background: 'var(--panel-solid)', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" style={{ maxHeight: 28, maxWidth: 160, objectFit: 'contain' }} />
          ) : (
            <div className="font-bold tracking-tight text-gradient flex align-center gap-2" style={{ fontSize: 17 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
              </svg>
              NEXA POS
            </div>
          )}

          <div className="flex align-center gap-2" ref={containerRef} style={{ position: 'relative' }}>
            <button className="btn btn-sm" onClick={toggleTheme} style={{ fontSize: 14, padding: '4px 10px', background: 'transparent', border: 'none' }}>
              {theme === 'light' ? '🌙' : '☀️'}
            </button>

            {session && (
              <>
                <div
                  className="flex align-center gap-2"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid var(--border-solid)', background: 'var(--bg-subtle)', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--success)', boxShadow: '0 0 8px var(--success)' }} />
                  <span style={{ textTransform: 'capitalize' }}>{session.role}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6"/></svg>
                </div>

                {dropdownOpen && (
                  <div className="dropdown-menu" style={{ right: 0, marginTop: 4, width: 200, boxShadow: '0 12px 24px rgba(0,0,0,0.15)' }}>
                    <div style={{ padding: '8px 12px 10px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                      <div className="font-bold" style={{ fontSize: 12, color: 'var(--fg-muted)' }}>SIGNED IN AS</div>
                      <div className="font-bold tracking-tight" style={{ fontSize: 15, textTransform: 'capitalize' }}>{session.role} · ID {session.userId}</div>
                    </div>
                    {onEndShift && (
                      <button className="dropdown-item" onClick={() => { setDropdownOpen(false); setConfirmModal('end_shift'); }}>
                        <span style={{ width: 16, display: 'inline-block', textAlign: 'center' }}>⏹</span> End Shift
                      </button>
                    )}
                    <button className="dropdown-item" onClick={() => { 
                      setDropdownOpen(false); 
                      onLock();
                    }}>
                      <span style={{ width: 16, display: 'inline-block', textAlign: 'center' }}>🔒</span> Lock Screen
                    </button>
                    <button className="dropdown-item danger" onClick={() => { 
                      setDropdownOpen(false); 
                      setConfirmModal('logout'); 
                    }}>
                      <span style={{ width: 16, display: 'inline-block', textAlign: 'center' }}>🚪</span> Sign Out
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      {confirmModal && (
        <div className="modal-overlay" style={{ zIndex: 9999 }}>
          <div className="modal-content" style={{ maxWidth: 400, textAlign: 'center', padding: '32px 24px' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>
              {confirmModal === 'logout' ? '🚪' : '⚠️'}
            </div>
            <h2 style={{ fontSize: 24, margin: '0 0 8px 0', fontWeight: 700 }}>
              {confirmModal === 'logout' ? 'Sign Out completely?' : 'End your current shift?'}
            </h2>
            <p className="text-muted" style={{ marginBottom: 32, fontSize: 15, lineHeight: 1.5 }}>
              {confirmModal === 'logout' 
                ? 'This will completely close your active session. You will need your full password to sign back in.'
                : 'This will freeze the current cash drawer balance and mark the shift as officially closed.'}
            </p>
            <div className="flex justify-center gap-3">
              <button 
                className="btn" 
                onClick={() => setConfirmModal(null)} 
                style={{ padding: '12px 24px', fontSize: 15, flex: 1 }}
              >
                Cancel
              </button>
              <button 
                className={confirmModal === 'end_shift' ? 'btn btn-primary' : 'btn btn-danger'} 
                onClick={() => {
                  if (confirmModal === 'end_shift' && onEndShift) onEndShift();
                  if (confirmModal === 'logout' && onLogout) onLogout();
                  setConfirmModal(null);
                }}
                style={{ padding: '12px 24px', fontSize: 15, flex: 1, fontWeight: 600 }}
              >
                {confirmModal === 'end_shift' ? 'End Shift' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
