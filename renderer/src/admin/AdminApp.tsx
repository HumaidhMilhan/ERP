import React, { useMemo, useState } from 'react';
import Dashboard from './pages/Dashboard';
import MenuItems from './pages/MenuItems';
import Purchases from './pages/Purchases';
import Finances from './pages/Finances';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import { 
  LayoutDashboard, 
  UtensilsCrossed, 
  ShoppingCart, 
  Landmark, 
  LineChart, 
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

type Props = { userId: number };
type TabId = 'dashboard' | 'menu' | 'purchases' | 'finances' | 'reports' | 'settings';

export default function AdminApp({ userId }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const tabs = useMemo(() => [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'menu', label: 'Menu Items', icon: UtensilsCrossed },
    { id: 'purchases', label: 'Purchases', icon: ShoppingCart },
    { id: 'finances', label: 'Accounts', icon: Landmark },
    { id: 'reports', label: 'Reports', icon: LineChart },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ] as const, []);

  return (
    <div className="flex w-full" style={{ flex: 1, minHeight: 0 }}>
      <div className="flex-col sidebar-nav" style={{ 
        width: collapsed ? 80 : 240, 
        padding: '24px 12px', 
        borderRight: '1px solid var(--border)', 
        background: 'var(--panel)', 
        flexShrink: 0,
        transition: 'width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
        position: 'relative'
      }}>
        <div className="flex align-center justify-between" style={{ paddingLeft: collapsed ? 0 : 12, marginBottom: 32, justifyContent: collapsed ? 'center' : 'space-between' }}>
          {!collapsed && <div className="text-muted font-bold" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2 }}>Admin</div>}
          <button 
            className="btn btn-sm text-muted" 
            onClick={() => setCollapsed(!collapsed)} 
            style={{ padding: 6, background: 'transparent', border: 'none', marginLeft: collapsed ? 0 : 'auto' }}
            title={collapsed ? "Expand Menu" : "Collapse Menu"}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <div className="flex-col" style={{ gap: 4 }}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = t.id === activeTab;
            return (
              <button 
                key={t.id} 
                onClick={() => setActiveTab(t.id)} 
                className="btn w-full flex align-center"
                title={collapsed ? t.label : undefined}
                style={{ 
                  justifyContent: collapsed ? 'center' : 'flex-start', 
                  gap: 12, 
                  padding: collapsed ? '10px 0' : '10px 14px', 
                  border: 'none', 
                  background: isActive ? 'var(--primary)' : 'transparent', 
                  color: isActive ? 'var(--primary-fg)' : 'var(--muted)', 
                  fontWeight: isActive ? 600 : 400, 
                  borderRadius: 6, 
                  fontSize: 14, 
                  transition: 'all 0.1s ease', 
                  boxShadow: 'none'
                }}
              >
                <Icon size={18} style={{ flexShrink: 0, color: isActive ? 'var(--primary-fg)' : 'inherit' }} /> 
                {!collapsed && <span>{t.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-col w-full" style={{ padding: '32px 40px', overflowY: 'auto' }}>
        <header style={{ marginBottom: 24 }}>
          <h1 className="tracking-tight" style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            {tabs.find((t) => t.id === activeTab)?.label}
          </h1>
        </header>
        <main className="w-full">
          {activeTab === 'dashboard' ? <Dashboard userId={userId} />
           : activeTab === 'menu' ? <MenuItems />
           : activeTab === 'purchases' ? <Purchases />
           : activeTab === 'finances' ? <Finances />
           : activeTab === 'reports' ? <Reports />
           : <Settings />}
        </main>
      </div>
    </div>
  );
}
