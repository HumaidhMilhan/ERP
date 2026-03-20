import React, { useEffect, useMemo, useState } from 'react';
import type { Supplier, SimpleOkResponse } from '../../../../src/shared/ipc';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [error, setError] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [contact_name, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  async function refresh() {
    setError('');
    const res = await window.posApi.suppliers.list();
    if (!res.ok) { setError(res.error); return; }
    setSuppliers(res.suppliers);
  }

  useEffect(() => { refresh(); }, []);
  const isEdit = useMemo(() => editingId !== null, [editingId]);

  function openAddModal() {
    setEditingId(null); setName(''); setContactName(''); setPhone(''); setEmail(''); setAddress('');
    setModalOpen(true);
  }

  function openEditModal(s: Supplier) {
    setEditingId(s.id); setName(s.name); setContactName(s.contact_name); setPhone(s.phone); setEmail(s.email); setAddress(s.address);
    setModalOpen(true);
  }

  async function submit() {
    setError('');
    if (!name.trim()) return setError('Supplier name is required');
    const payload = { name: name.trim(), contact_name: contact_name.trim(), phone: phone.trim(), email: email.trim(), address: address.trim() };
    const res: SimpleOkResponse = isEdit
      ? await window.posApi.suppliers.update({ ...payload, id: editingId as number })
      : await window.posApi.suppliers.create(payload);
    if (!res.ok) return setError(res.error);
    setModalOpen(false); await refresh();
  }

  async function remove(id: number) {
    if (!confirm('Delete this supplier?')) return;
    const res = await window.posApi.suppliers.delete(id);
    if (!res.ok) return setError(res.error);
    await refresh();
  }

  return (
    <div>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="flex justify-between align-center" style={{ marginBottom: 20 }}>
        <div className="text-muted font-semibold" style={{ fontSize: 13 }}>{suppliers.length} suppliers</div>
        <button className="btn btn-primary" onClick={openAddModal}>＋ Add Supplier</button>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="table">
          <thead><tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>Actions</th></tr></thead>
          <tbody>
            {suppliers.length === 0 ? (
              <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 32 }}>No suppliers yet.</td></tr>
            ) : suppliers.map(s => (
              <tr key={s.id}>
                <td className="font-semibold">{s.name}</td>
                <td>{s.contact_name}</td>
                <td>{s.phone}</td>
                <td>{s.email}</td>
                <td>
                  <div className="flex gap-2">
                    <button className="btn btn-sm" onClick={() => openEditModal(s)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => void remove(s.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 460 }}>
            <h2 style={{ marginTop: 0 }}>{isEdit ? 'Edit Supplier' : 'Add Supplier'}</h2>
            <div className="flex flex-col gap-4" style={{ marginTop: 20 }}>
              {[
                { label: 'Name', value: name, set: setName },
                { label: 'Contact Person', value: contact_name, set: setContactName },
                { label: 'Phone', value: phone, set: setPhone },
                { label: 'Email', value: email, set: setEmail },
                { label: 'Address', value: address, set: setAddress },
              ].map(f => (
                <div key={f.label} className="flex flex-col gap-2">
                  <label className="font-bold text-muted" style={{ fontSize: 13 }}>{f.label}</label>
                  <input className="input" value={f.value} onChange={(e) => f.set(e.target.value)} />
                </div>
              ))}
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
