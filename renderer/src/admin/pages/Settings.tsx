import React, { useEffect, useMemo, useState } from 'react';
import type { Role, UserAccount, SimpleOkResponse, UsersListResponse, RestaurantSettings, SettingsGetResponse } from '../../../../src/shared/ipc';

type SettingsView = 'tiles' | 'restaurant' | 'branding' | 'users';

export default function Settings() {
  const [view, setView] = useState<SettingsView>('tiles');

  const tiles = [
    { id: 'restaurant' as SettingsView, icon: '🏪', title: 'Restaurant Info', desc: 'Name, address, contact details' },
    { id: 'branding' as SettingsView, icon: '🎨', title: 'Branding', desc: 'Logo upload (200×60px, max 2MB)' },
    { id: 'users' as SettingsView, icon: '👥', title: 'User Management', desc: 'Add, edit, activate users' },
  ];

  if (view === 'tiles') {
    return (
      <div>
        <div className="text-muted" style={{ marginBottom: 20, fontSize: 14 }}>Select a settings category</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          {tiles.map(t => (
            <div key={t.id} className="tile" onClick={() => setView(t.id)}>
              <div className="tile-icon">{t.icon}</div>
              <div className="tile-title">{t.title}</div>
              <div className="tile-desc">{t.desc}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <button className="btn" onClick={() => setView('tiles')} style={{ marginBottom: 20 }}>← Back to Settings</button>
      {view === 'restaurant' && <RestaurantInfoPane />}
      {view === 'branding' && <BrandingPane />}
      {view === 'users' && <UserManagementPane />}
    </div>
  );
}

/* ======== Restaurant Info ======== */
function RestaurantInfoPane() {
  const [settings, setSettings] = useState<RestaurantSettings>({ restaurant_name: '', address: '', contact_phone: '', contact_mobile: '', contact_email: '' });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.posApi.settings.get().then(r => { if (r.ok) setSettings(r.settings); });
  }, []);

  async function save() {
    setError(''); setSaved(false);
    const res = await window.posApi.settings.update(settings);
    if (!res.ok) return setError(res.error);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div>
      <h3 style={{ marginBottom: 20 }}>🏪 Restaurant Information</h3>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}
      <div className="flex flex-col gap-4" style={{ maxWidth: 500 }}>
        {[
          { label: 'Restaurant Name', key: 'restaurant_name' },
          { label: 'Address', key: 'address' },
          { label: 'Phone', key: 'contact_phone' },
          { label: 'Mobile', key: 'contact_mobile' },
          { label: 'Email', key: 'contact_email' },
        ].map(f => (
          <div key={f.key} className="flex flex-col gap-2">
            <label className="font-bold text-muted" style={{ fontSize: 13 }}>{f.label}</label>
            <input className="input" value={(settings as any)[f.key]} onChange={(e) => setSettings(prev => ({ ...prev, [f.key]: e.target.value }))} />
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => void save()} style={{ alignSelf: 'flex-start' }}>
          {saved ? '✓ Saved' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

/* ======== Branding ======== */
function BrandingPane() {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.posApi.settings.get().then(r => { if (r.ok) setSettings(r.settings); });
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'bg') {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { alert('File too large. Max 3MB.'); return; }
    
    setError(''); setSaved(false);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      if (!settings) return;

      const next = { ...settings, [type === 'logo' ? 'login_logo_data' : 'login_bg_data']: dataUrl };
      const res = await window.posApi.settings.update(next);
      if (res.ok) {
        setSettings(next);
        setSaved(true);
        window.dispatchEvent(new Event('pos-branding-updated'));
        setTimeout(() => setSaved(true), 1500);
      } else {
        setError(res.error);
      }
    };
    reader.readAsDataURL(file);
  }

  async function removeAsset(type: 'logo' | 'bg') {
    if (!settings) return;
    const next = { ...settings, [type === 'logo' ? 'login_logo_data' : 'login_bg_data']: '' };
    const res = await window.posApi.settings.update(next);
    if (res.ok) {
      setSettings(next);
      window.dispatchEvent(new Event('pos-branding-updated'));
    }
  }

  if (!settings) return <div className="text-muted">Loading settings...</div>;

  return (
    <div>
      <h3 style={{ marginBottom: 20 }}>🎨 Brand Configuration</h3>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}
      
      <div className="flex flex-col gap-8" style={{ maxWidth: 600 }}>
        {/* Logo Section */}
        <div className="flex flex-col gap-3">
          <label className="font-bold text-muted" style={{ fontSize: 13, textTransform: 'uppercase' }}>Brand Logo</label>
          <div className="text-muted" style={{ fontSize: 12 }}>Recommended: 200×60px. PNG or SVG.</div>
          <div className="card" style={{ padding: 20, minHeight: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-subtle)' }}>
            {settings.login_logo_data ? (
              <img src={settings.login_logo_data} style={{ maxHeight: 60, maxWidth: '100%', objectFit: 'contain' }} />
            ) : (
              <div className="text-muted italic">No logo uploaded</div>
            )}
          </div>
          <div className="flex gap-2">
            <label className="btn btn-sm btn-primary" style={{ cursor: 'pointer' }}>
              📁 {settings.login_logo_data ? 'Change Logo' : 'Upload Logo'}
              <input type="file" accept="image/*" onChange={(e) => handleUpload(e, 'logo')} style={{ display: 'none' }} />
            </label>
            {settings.login_logo_data && <button className="btn btn-sm btn-danger" onClick={() => removeAsset('logo')}>Remove</button>}
          </div>
        </div>

        {/* Background Section */}
        <div className="flex flex-col gap-3">
          <label className="font-bold text-muted" style={{ fontSize: 13, textTransform: 'uppercase' }}>Login Background</label>
          <div className="text-muted" style={{ fontSize: 12 }}>Recommended: 1920×1080px. High-quality JPG or PNG.</div>
          <div className="card" style={{ padding: 8, height: 160, overflow: 'hidden', position: 'relative', background: 'var(--bg-subtle)' }}>
            {settings.login_bg_data ? (
              <img src={settings.login_bg_data} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
            ) : (
              <div className="flex h-full align-center justify-center text-muted italic">No background image</div>
            )}
          </div>
          <div className="flex gap-2">
            <label className="btn btn-sm btn-primary" style={{ cursor: 'pointer' }}>
              📁 {settings.login_bg_data ? 'Change Background' : 'Upload Background'}
              <input type="file" accept="image/*" onChange={(e) => handleUpload(e, 'bg')} style={{ display: 'none' }} />
            </label>
            {settings.login_bg_data && <button className="btn btn-sm btn-danger" onClick={() => removeAsset('bg')}>Remove</button>}
          </div>
        </div>

        {saved && <div className="text-success font-bold" style={{ fontSize: 13 }}>✓ Changes saved to database</div>}
      </div>
    </div>
  );
}

/* ======== User Management ======== */
function UserManagementPane() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [error, setError] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [role, setRole] = useState<Role>('cashier');
  const [username, setUsername] = useState('');
  const [password_string, setPasswordString] = useState('');
  const [display_name, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [is_active, setIsActive] = useState(true);
  const isEdit = useMemo(() => editingId !== null, [editingId]);

  async function refresh() {
    setError('');
    const res: UsersListResponse = await window.posApi.users.list();
    if (!res.ok) { setError(res.error); return; }
    setUsers(res.users);
  }

  useEffect(() => { refresh(); }, []);

  function openAddModal() {
    setEditingId(null); setRole('cashier'); setDisplayName(''); setUsername(''); setPasswordString(''); setPin(''); setIsActive(true);
    setModalOpen(true);
  }

  function openEditModal(u: UserAccount) {
    setEditingId(u.id); setRole(u.role); setDisplayName(u.display_name); setUsername(u.username || ''); setPasswordString(''); setIsActive(u.is_active); setPin('');
    setModalOpen(true);
  }

  async function submit() {
    setError('');
    const formUsername = username.trim();
    if (!display_name.trim()) return setError('Display name is required');
    if (!formUsername) return setError('Username is required');

    if (!isEdit) {
      if (!password_string.trim()) return setError('Password is required');
      if (!/^\d{4}$/.test(pin)) return setError('PIN must be exactly 4 digits');
      const res = await window.posApi.users.create({ 
        role, 
        username: formUsername,
        password_string: password_string.trim(),
        display_name: display_name.trim(), 
        pin 
      });
      if (!res.ok) return setError(res.error);
      setModalOpen(false); await refresh(); return;
    }

    const payload: any = { 
      id: editingId as number, 
      role, 
      username: formUsername,
      display_name: display_name.trim(), 
      is_active 
    };

    if (password_string.trim()) payload.password_string = password_string.trim();

    if (pin.trim().length > 0) {
      if (!/^\d{4}$/.test(pin.trim())) return setError('PIN must be exactly 4 digits');
      payload.pin = pin.trim();
    }
    const res = await window.posApi.users.update(payload);
    if (!res.ok) return setError(res.error);
    setModalOpen(false); await refresh();
  }

  async function toggleActive(id: number, nextActive: boolean) {
    const res = await window.posApi.users.setActive({ id, is_active: nextActive });
    if (!res.ok) return setError(res.error);
    await refresh();
  }

  return (
    <div>
      <h3 style={{ marginBottom: 20 }}>👥 User Management</h3>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="flex justify-between align-center" style={{ marginBottom: 16 }}>
        <div className="text-muted font-semibold" style={{ fontSize: 13 }}>{users.length} users</div>
        <button className="btn btn-primary" onClick={openAddModal}>＋ Add User</button>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th>ID</th><th>Role</th><th>Name</th><th>Username</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No users.</td></tr>
            ) : users.map(u => (
              <tr key={u.id}>
                <td className="font-semibold">{u.id}</td>
                <td><span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                <td>{u.display_name}</td>
                <td className="text-muted font-semibold">{u.username}</td>
                <td>{u.is_active ? <span className="badge badge-success">Active</span> : <span className="badge badge-danger">Inactive</span>}</td>
                <td>
                  <div className="flex gap-2">
                    <button className="btn btn-sm" onClick={() => toggleActive(u.id, !u.is_active)}>{u.is_active ? 'Deactivate' : 'Activate'}</button>
                    <button className="btn btn-sm" onClick={() => openEditModal(u)}>Edit</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-muted" style={{ marginTop: 12, fontSize: 12 }}>Default admin PIN: <strong style={{ color: 'var(--fg)' }}>0000</strong></div>

      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 420 }}>
            <h2 style={{ marginTop: 0 }}>{isEdit ? 'Edit User' : 'Add User'}</h2>
            <div className="flex flex-col gap-4" style={{ marginTop: 20 }}>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Role</label>
                <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                  <option value="admin">Admin</option>
                  <option value="cashier">Cashier</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Display Name</label>
                <input className="input" value={display_name} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Username</label>
                <input className="input" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} placeholder="e.g. jdoe" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Password</label>
                <input className="input" type="password" value={password_string} onChange={(e) => setPasswordString(e.target.value)} placeholder={isEdit ? 'Leave blank to keep' : 'Strong password'} />
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>PIN (for fast wake-up)</label>
                <input className="input" value={pin} inputMode="numeric" onChange={(e) => setPin(e.target.value)} placeholder={isEdit ? 'Leave blank to keep' : '4 digits'} />
              </div>
              {isEdit && (
                <div className="flex align-center gap-3">
                  <input type="checkbox" checked={is_active} onChange={(e) => setIsActive(e.target.checked)} />
                  <label className="font-semibold" style={{ fontSize: 14 }}>Active</label>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2" style={{ marginTop: 24 }}>
              <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void submit()}>{isEdit ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
