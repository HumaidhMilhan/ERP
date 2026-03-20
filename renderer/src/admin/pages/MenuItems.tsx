import React, { useEffect, useMemo, useState } from 'react';
import type { Product, SimpleOkResponse } from '../../../../src/shared/ipc';

export default function MenuItems() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [product_code, setProductCode] = useState('');
  const [name, setName] = useState('');
  const [price, setPrice] = useState<string>('0');
  const [price_full, setPriceFull] = useState<string>('0');
  const [modifiers_allowed, setModifiersAllowed] = useState(false);

  async function refresh() {
    setError('');
    const res = await window.posApi.products.list();
    if (!res.ok) { setError(res.error); return; }
    setProducts(res.products);
  }

  useEffect(() => { refresh(); }, []);
  const isEdit = useMemo(() => editingId !== null, [editingId]);

  function openAddModal() {
    setEditingId(null); setProductCode(''); setName(''); setPrice('0'); setPriceFull('0'); setModifiersAllowed(false);
    setModalOpen(true);
  }

  function openEditModal(p: Product) {
    setEditingId(p.id); setProductCode(p.product_code); setName(p.name);
    setPrice(String(p.price)); setPriceFull(String(p.price_full)); setModifiersAllowed(p.modifiers_allowed);
    setModalOpen(true);
  }

  async function submit() {
    setError('');
    const parsedPrice = Number(price);
    const parsedFull = Number(price_full);
    if (!product_code.trim()) return setError('Product code is required');
    if (!name.trim()) return setError('Name is required');
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) return setError('Normal price must be >= 0');
    if (!Number.isFinite(parsedFull) || parsedFull < 0) return setError('Full price must be >= 0');
    const payload = { product_code: product_code.trim(), name: name.trim(), price: parsedPrice, price_full: parsedFull, modifiers_allowed };
    const res: SimpleOkResponse = isEdit
      ? await window.posApi.products.update({ ...payload, id: editingId as number })
      : await window.posApi.products.create(payload);
    if (!res.ok) return setError(res.error);
    setModalOpen(false); await refresh();
  }

  async function remove(id: number) {
    if (!confirm('Delete this product?')) return;
    const res = await window.posApi.products.delete(id);
    if (!res.ok) return setError(res.error);
    await refresh();
  }

  return (
    <div>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="flex justify-between align-center" style={{ marginBottom: 20 }}>
        <div className="text-muted font-semibold" style={{ fontSize: 13 }}>{products.length} items</div>
        <button className="btn btn-primary" onClick={openAddModal}>＋ Add Item</button>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr><th>Code</th><th>Name</th><th>Normal</th><th>Full</th><th>Mods</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr><td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: 32 }}>No menu items yet. Click "Add Item" to create one.</td></tr>
            ) : products.map(p => (
              <tr key={p.id}>
                <td className="font-semibold">{p.product_code}</td>
                <td>{p.name}</td>
                <td className="text-primary font-bold">Rs {p.price.toFixed(2)}</td>
                <td className="font-bold">{p.price_full > 0 ? `Rs ${p.price_full.toFixed(2)}` : '—'}</td>
                <td>{p.modifiers_allowed ? <span className="badge badge-success">Yes</span> : <span className="badge badge-danger">No</span>}</td>
                <td>
                  <div className="flex gap-2">
                    <button className="btn btn-sm" onClick={() => openEditModal(p)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => void remove(p.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 460 }}>
            <h2 style={{ marginTop: 0 }}>{isEdit ? 'Edit Item' : 'Add New Item'}</h2>
            <div className="flex flex-col gap-4" style={{ marginTop: 20 }}>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Product Code</label>
                <input className="input" value={product_code} onChange={(e) => setProductCode(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Name</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="flex gap-3">
                <div className="flex flex-col gap-2 w-full">
                  <label className="font-bold text-muted" style={{ fontSize: 13 }}>Price (Normal)</label>
                  <input className="input" value={price} inputMode="decimal" onChange={(e) => setPrice(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2 w-full">
                  <label className="font-bold text-muted" style={{ fontSize: 13 }}>Price (Full)</label>
                  <input className="input" value={price_full} inputMode="decimal" onChange={(e) => setPriceFull(e.target.value)} />
                </div>
              </div>
              <div className="flex align-center gap-3">
                <input type="checkbox" checked={modifiers_allowed} onChange={(e) => setModifiersAllowed(e.target.checked)} />
                <label className="font-semibold" style={{ fontSize: 14 }}>Allow Modifiers</label>
              </div>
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
