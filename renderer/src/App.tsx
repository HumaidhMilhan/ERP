import React, { useEffect, useState } from 'react';
import Login from './pages/Login';
import LockScreen from './components/LockScreen/LockScreen';
import type { Role } from '../../src/shared/ipc';
import AdminApp from './admin/AdminApp';
import CashierApp from './cashier/CashierApp';
import AppHeader from './components/AppHeader';
import { ThemeProvider } from './theme/ThemeContext';

function App() {
  const [session, setSession] = useState<null | { role: Role; userId: string }>(null);
  const [locked, setLocked] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(false);
  const [apiDebug, setApiDebug] = useState<string>('checking IPC...');
  const [shiftCloseRequested, setShiftCloseRequested] = useState(false);

  function checkIpcBridge() {
    const api = (window as any).posApi;
    if (!api) return { ok: false, debug: 'posApi is undefined' };
    if (typeof api.login !== 'function') return { ok: false, debug: 'posApi.login is missing' };
    if (!api.products?.list || typeof api.products.list !== 'function') return { ok: false, debug: 'posApi.products.list is missing' };
    return { ok: true, debug: 'posApi is available' };
  }

  useEffect(() => {
    const api = (window as any).posApi as any;
    if (api?.onSystemLockRequested) {
      api.onSystemLockRequested(() => { 
        setLocked(true); 
      });
    }
    const immediate = checkIpcBridge();
    setApiAvailable(immediate.ok);
    setApiDebug(immediate.debug);
    const t = window.setTimeout(() => {
      const res = checkIpcBridge();
      setApiAvailable(res.ok);
      setApiDebug(res.debug);
    }, 50);
    return () => window.clearTimeout(t);
  }, []);

  const handleLogout = () => { setSession(null); setLocked(false); setShiftCloseRequested(false); };

  if (!session) {
    return (
      <div className="flex-col w-full" style={{ height: '100vh' }}>
        {!apiAvailable ? (
          <div className="error-box" style={{ margin: 24 }}>IPC bridge not available. <strong>{apiDebug}</strong></div>
        ) : null}
        <Login onLoginSuccess={(payload) => { setSession(payload); setLocked(false); }} />
      </div>
    );
  }

  return (
    <ThemeProvider userId={session.userId}>
      <div className="flex-col w-full" style={{ height: '100vh' }}>
        <AppHeader
          session={session}
          onLogout={handleLogout}
          onLock={() => setLocked(true)}
          onEndShift={session?.role === 'cashier' ? () => setShiftCloseRequested(true) : undefined}
        />
        <div className="flex-col w-full" style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
          {!apiAvailable ? (
            <div className="error-box" style={{ margin: 24 }}>IPC bridge not available. <strong>{apiDebug}</strong></div>
          ) : null}
          {locked ? (
            <LockScreen onUnlocked={(payload) => { setSession(payload); setLocked(false); }} />
          ) : (
            <div className="w-full flex-col" style={{ flex: 1, display: 'flex', minHeight: 0 }}>
              {session?.role === 'admin' ? (
                <AdminApp userId={Number(session.userId)} />
              ) : (
                <CashierApp
                  userId={Number(session?.userId)}
                  onRequestLogout={handleLogout}
                  shiftCloseRequested={shiftCloseRequested}
                  onShiftCloseDone={() => setShiftCloseRequested(false)}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </ThemeProvider>
  );
}

export default App;
