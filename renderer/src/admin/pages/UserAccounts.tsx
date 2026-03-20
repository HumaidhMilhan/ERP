import React, { useEffect, useMemo, useState } from 'react';
import type { Role, UserAccount, SimpleOkResponse, UsersListResponse } from '../../../../src/shared/ipc';
import { Eye, EyeOff } from 'lucide-react';

export default function UserAccounts() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [error, setError] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [role, setRole] = useState<Role>('cashier');
  const [username, setUsername] = useState('');
  const [password_string, setPasswordString] = useState('');
  const [display_name, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [is_active, setIsActive] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const isEdit = useMemo(() => editingId !== null, [editingId]);

  async function refresh() {
    setError('');
    const res: UsersListResponse = await window.posApi.users.list();
    if (!res.ok) { setError(res.error); return; }
    setUsers(res.users);
  }

  useEffect(() => { refresh(); }, []);

  function resetForm() {
    setEditingId(null); setRole('cashier'); setDisplayName(''); setUsername(''); setPasswordString(''); setPin(''); setIsActive(true);
  }

  async function submit() {
    setError('');
    const formUsername = username.trim();
    if (!display_name.trim()) return setError('Display name is required');
    if (!formUsername) return setError('Username is required');

    if (!isEdit) {
      if (!password_string.trim()) return setError('Password is required');
      if (!/^\d{4}$/.test(pin)) return setError('PIN must be exactly 4 digits');
      const res: SimpleOkResponse = await window.posApi.users.create({ 
        role, 
        username: formUsername,
        password_string: password_string.trim(),
        display_name: display_name.trim(), 
        pin 
      });
      if (!res.ok) return setError(res.error);
      resetForm(); await refresh(); return;
    }

    const payload: any = { 
      id: editingId as number, 
      role, 
      username: formUsername,
      display_name: display_name.trim(), 
      is_active 
    };
    
    if (password_string.trim()) payload.password_string = password_string.trim();
    
    const pinTrimmed = pin.trim();
    if (pinTrimmed.length > 0) {
      if (!/^\d{4}$/.test(pinTrimmed)) return setError('PIN must be exactly 4 digits');
      payload.pin = pinTrimmed;
    }
    
    const res: SimpleOkResponse = await window.posApi.users.update(payload);
    if (!res.ok) return setError(res.error);
    resetForm(); await refresh();
  }

  async function toggleActive(id: number, nextActive: boolean) {
    setError('');
    const res: SimpleOkResponse = await window.posApi.users.setActive({ id, is_active: nextActive });
    if (!res.ok) return setError(res.error);
    await refresh();
  }

  return (
    <div>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="flex gap-8 flex-wrap">
        <div style={{ flex: '1 1 360px', minWidth: 300 }}>
          <h3 style={{ marginBottom: 20, fontSize: 18 }}>{isEdit ? 'Edit User' : 'Create User'}</h3>
          <div className="form-grid">
            <label>Role</label>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="admin">Admin</option>
              <option value="cashier">Cashier</option>
            </select>
            <label>Display Name</label>
            <input className="input" value={display_name} onChange={(e) => setDisplayName(e.target.value)} />
            <label>Username</label>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} placeholder="e.g. jdoe" />
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                className="input" 
                type={showPassword ? 'text' : 'password'} 
                value={password_string} 
                onChange={(e) => setPasswordString(e.target.value)} 
                placeholder={isEdit ? 'Leave blank to keep' : 'Strong password'} 
                style={{ paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <label>PIN (for fast wake-up)</label>
            <input className="input" value={pin} inputMode="numeric" onChange={(e) => setPin(e.target.value)} placeholder={isEdit ? 'Leave blank to keep' : '4 digits'} />
            {isEdit && (
              <>
                <label>Active</label>
                <input type="checkbox" checked={is_active} onChange={(e) => setIsActive(e.target.checked)} />
              </>
            )}
          </div>
          <div className="flex gap-3" style={{ marginTop: 20 }}>
            <button className="btn btn-primary" onClick={() => void submit()}>{isEdit ? 'Update' : 'Create'}</button>
            {isEdit && <button className="btn" onClick={resetForm}>Cancel</button>}
          </div>
          <div className="text-muted" style={{ marginTop: 16, fontSize: 13, lineHeight: 1.5 }}>
            First-run bootstrap creates an Admin user with PIN <strong style={{ color: 'var(--fg)' }}>0000</strong>.
          </div>
        </div>

        <div style={{ flex: '2 1 480px', minWidth: 360 }}>
          <h3 style={{ marginBottom: 20, fontSize: 18 }}>Users</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr><th>ID</th><th>Role</th><th>Name</th><th>Username</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No users yet.</td></tr>
                ) : users.map((u) => (
                  <tr key={u.id}>
                    <td className="font-semibold">{u.id}</td>
                    <td><span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                    <td>{u.display_name}</td>
                    <td className="text-muted font-semibold">{u.username}</td>
                    <td>{u.is_active ? <span className="badge badge-success">Active</span> : <span className="badge badge-danger">Inactive</span>}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-sm" onClick={() => toggleActive(u.id, !u.is_active)}>
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button className="btn btn-sm" onClick={() => {
                          setEditingId(u.id); setRole(u.role); setUsername(u.username || ''); setDisplayName(u.display_name); setIsActive(u.is_active); setPin(''); setPasswordString('');
                        }}>Edit</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
