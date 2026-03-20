import React, { useEffect, useState } from 'react';
import type { PurchaseRecord, Supplier, SimpleOkResponse } from '../../../../src/shared/ipc';
import Suppliers from './Suppliers';

export default function Purchases() {
  const [activeTab, setActiveTab] = useState<'invoices' | 'suppliers'>('invoices');
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [error, setError] = useState('');
  
  // Add Invoice Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState<number | ''>('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  async function loadData() {
    setError('');
    const [pRes, sRes] = await Promise.all([
      window.posApi.purchases.list(),
      window.posApi.suppliers.list()
    ]);
    if (!pRes.ok) setError(pRes.error);
    else setPurchases(pRes.purchases);

    if (sRes.ok) setSuppliers(sRes.suppliers);
  }

  useEffect(() => {
    if (activeTab === 'invoices') loadData();
  }, [activeTab]);

  async function handleAddInvoice() {
    setError('');
    if (supplierId === '') return setError('Please select a supplier');
    const amount = parseFloat(totalAmount);
    if (isNaN(amount) || amount <= 0) return setError('Invalid total amount');
    if (!purchaseDate) return setError('Purchase date is required');

    const res = await window.posApi.purchases.create({
      supplier_id: supplierId,
      invoice_number: invoiceNumber.trim() || '',
      total_amount: amount,
      purchase_date: purchaseDate,
      notes: notes.trim() || ''
    });

    if (!res.ok) return setError(res.error);
    setModalOpen(false);
    setSupplierId(''); setInvoiceNumber(''); setTotalAmount(''); setNotes('');
    await loadData();
  }

  async function handleDelete(id: number) {
    if (!confirm('Are you sure you want to delete this purchase record? This will affect P&L.')) return;
    const res = await window.posApi.purchases.delete(id);
    if (!res.ok) return setError(res.error);
    await loadData();
  }

  return (
    <div>
      <div className="flex gap-4" style={{ marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
        <button 
          className="btn" 
          style={{ background: 'transparent', border: 'none', color: activeTab === 'invoices' ? 'var(--primary)' : 'var(--fg-muted)', fontWeight: activeTab === 'invoices' ? 700 : 500, fontSize: 16, padding: '8px 16px', boxShadow: activeTab === 'invoices' ? '0 2px 0 var(--primary)' : 'none', borderRadius: 0 }}
          onClick={() => setActiveTab('invoices')}
        >
          Purchase History
        </button>
        <button 
          className="btn" 
          style={{ background: 'transparent', border: 'none', color: activeTab === 'suppliers' ? 'var(--primary)' : 'var(--fg-muted)', fontWeight: activeTab === 'suppliers' ? 700 : 500, fontSize: 16, padding: '8px 16px', boxShadow: activeTab === 'suppliers' ? '0 2px 0 var(--primary)' : 'none', borderRadius: 0 }}
          onClick={() => setActiveTab('suppliers')}
        >
          Vendors & Suppliers
        </button>
      </div>

      {activeTab === 'suppliers' && <Suppliers />}

      {activeTab === 'invoices' && (
        <div>
          {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

          <div className="flex justify-between align-center" style={{ marginBottom: 20 }}>
            <div className="text-muted font-semibold" style={{ fontSize: 13 }}>{purchases.length} recorded purchases</div>
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}>＋ Add Purchase Bill</button>
          </div>

          <div className="card" style={{ overflow: 'hidden' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Supplier</th>
                  <th>Invoice No</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {purchases.length === 0 ? (
                  <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 32 }}>No purchases recorded yet.</td></tr>
                ) : purchases.map(p => (
                  <tr key={p.id}>
                    <td>{new Date(p.purchase_date).toLocaleDateString()}</td>
                    <td className="font-semibold">{p.supplier_name || <span className="text-muted">Unknown Supplier</span>}</td>
                    <td className="text-muted">{p.invoice_number || '—'}</td>
                    <td className="font-bold">Rs {p.total_amount.toFixed(2)}</td>
                    <td>
                      <button className="btn btn-sm btn-danger" onClick={() => void handleDelete(p.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {modalOpen && (
            <div className="modal-overlay">
              <div className="modal-content" style={{ maxWidth: 460 }}>
                <h2 style={{ marginTop: 0 }}>Record Purchase Bill</h2>
                <div className="flex flex-col gap-4" style={{ marginTop: 20 }}>
                  <div className="flex flex-col gap-2">
                    <label className="font-bold text-muted" style={{ fontSize: 13 }}>Supplier *</label>
                    <select className="input" value={supplierId} onChange={e => setSupplierId(Number(e.target.value))}>
                      <option value="" disabled>Select a supplier...</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <label className="font-bold text-muted" style={{ fontSize: 13 }}>Total Amount (Rs) *</label>
                    <input className="input" type="number" step="0.01" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} placeholder="0.00" />
                  </div>

                  <div className="flex gap-4">
                    <div className="flex flex-col gap-2" style={{ flex: 1 }}>
                      <label className="font-bold text-muted" style={{ fontSize: 13 }}>Purchase Date *</label>
                      <input className="input" type="date" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-2" style={{ flex: 1 }}>
                      <label className="font-bold text-muted" style={{ fontSize: 13 }}>Invoice Number</label>
                      <input className="input" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} placeholder="(Optional)" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="font-bold text-muted" style={{ fontSize: 13 }}>Notes</label>
                    <input className="input" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Description or reference (Optional)" />
                  </div>
                </div>

                <div className="flex justify-end gap-2" style={{ marginTop: 24 }}>
                  <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={() => void handleAddInvoice()}>Record Purchase</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
