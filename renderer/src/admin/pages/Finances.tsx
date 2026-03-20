import React, { useEffect, useState } from 'react';
import type { FinanceSummaryResponse, ExpenseRecord, SimpleOkResponse, ExpenseCategory } from '../../../../src/shared/ipc';
import { Plus, Trash2, TrendingUp, TrendingDown, Receipt, Calendar, PieChart, X, Landmark } from 'lucide-react';

export default function Finances() {
  const [summary, setSummary] = useState<FinanceSummaryResponse | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [error, setError] = useState('');

  // Add Expense form state
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');

  async function loadData() {
    try {
      const [s, e] = await Promise.all([
        window.posApi.finances.summary(),
        window.posApi.expenses.list()
      ]);
      if (s.ok) setSummary(s);
      if (e.ok) setExpenses(e.expenses);
    } catch (err) {
      setError('Failed to load finance data');
    }
  }

  useEffect(() => { loadData(); }, []);

  async function handleAddExpense() {
    setError('');
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return setError('Invalid amount');
    if (!category) return setError('Category is required');
    if (!expenseDate) return setError('Date is required');

    const res = await window.posApi.expenses.create({
      category: category.trim() as ExpenseCategory,
      amount: numAmount,
      expense_date: expenseDate,
      description: description.trim() || ''
    });

    if (!res.ok) return setError(res.error);
    setIsModalOpen(false);
    setCategory(''); setAmount(''); setDescription('');
    await loadData();
  }

  async function handleDeleteExpense(id: number) {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    const res = await window.posApi.expenses.delete({ id });
    if (!res.ok) return setError(res.error);
    await loadData();
  }

  const breakdown = expenses.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);
  const maxVal = summary && summary.ok ? summary.total_expenses : 0;

  return (
    <div>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="flex gap-4 flex-wrap" style={{ marginBottom: 32 }}>
        <div className="stat-card p-5" style={{ flex: '1 1 200px' }}>
          <div className="stat-label">Total Income</div>
          <div className="stat-value text-primary">
            Rs {summary && summary.ok ? summary.total_income.toFixed(2) : '0.00'}
          </div>
        </div>

        <div className="stat-card p-5" style={{ flex: '1 1 200px' }}>
          <div className="stat-label">Cost of Goods</div>
          <div className="stat-value text-danger">
            Rs {summary && summary.ok ? summary.total_cogs.toFixed(2) : '0.00'}
          </div>
        </div>

        <div className="stat-card p-5" style={{ flex: '1 1 200px' }}>
          <div className="stat-label">Operating Expenses</div>
          <div className="stat-value text-danger">
            Rs {summary && summary.ok ? summary.total_expenses.toFixed(2) : '0.00'}
          </div>
        </div>

        <div className="stat-card p-5" style={{ flex: '1 1 200px', borderLeft: `4px solid ${summary && summary.ok && summary.net_profit >= 0 ? 'var(--success)' : 'var(--danger)'}` }}>
          <div className="stat-label">Net Profit</div>
          <div className="stat-value" style={{ color: summary && summary.ok && summary.net_profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            Rs {summary && summary.ok ? summary.net_profit.toFixed(2) : '0.00'}
          </div>
        </div>
      </div>

      <div className="flex justify-between align-center" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: 0 }}>Operating Expenses</h3>
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => setIsBreakdownOpen(true)}>
            <PieChart size={16} /> View Breakdown
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={16} /> Record Expense
          </button>
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Category</th><th>Description</th><th style={{ textAlign: 'right' }}>Amount (Rs)</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {(expenses || []).length === 0 ? (
              <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 32 }}>No expenses recorded yet.</td></tr>
            ) : expenses.map((e) => (
              <tr key={e.id}>
                <td>{e.expense_date}</td>
                <td style={{ textTransform: 'capitalize' }}><span className="badge badge-primary">{e.category}</span></td>
                <td>{e.description || '—'}</td>
                <td style={{ textAlign: 'right' }} className="font-bold">{e.amount.toFixed(2)}</td>
                <td>
                  <button className="btn btn-sm text-danger" onClick={() => handleDeleteExpense(e.id)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Breakdown Modal */}
      {isBreakdownOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="flex justify-between align-center" style={{ marginBottom: 24 }}>
              <h2 style={{ margin: 0 }}>Expense Breakdown</h2>
              <button className="btn btn-sm" onClick={() => setIsBreakdownOpen(false)} style={{ padding: 4, minWidth: 'auto' }}>
                <X size={20} />
              </button>
            </div>
            
            <div className="flex flex-col gap-6">
              {Object.entries(breakdown).sort((a,b) => b[1] - a[1]).map(([cat, val]) => {
                const pct = maxVal > 0 ? ((val / maxVal) * 100).toFixed(1) : '0.0';
                if (val === 0) return null;
                return (
                  <div key={cat} className="flex align-center gap-4">
                    <div style={{ width: 120, textTransform: 'capitalize', fontSize: 12, fontWeight: 600 }}>{cat.replace('_', ' ')}</div>
                    <div style={{ flex: 1, background: 'var(--border-solid)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} />
                    </div>
                    <div className="text-muted" style={{ width: 80, textAlign: 'right', fontSize: 12 }}>Rs {val.toLocaleString()}</div>
                    <div className="font-bold" style={{ width: 50, textAlign: 'right', fontSize: 12 }}>{pct}%</div>
                  </div>
                );
              })}
              {Object.values(breakdown).every(v => v === 0) && (
                <div className="text-muted italic text-center py-8">No expenses recorded for this period.</div>
              )}
            </div>
            
            <div className="flex justify-end" style={{ marginTop: 32 }}>
              <button className="btn btn-primary" onClick={() => setIsBreakdownOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Record Expense Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 420 }}>
            <h2 style={{ marginTop: 0 }}>Record Expense</h2>
            <div className="flex flex-col gap-4" style={{ marginTop: 20 }}>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Category</label>
                <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Select Category</option>
                  <option value="utilities">Utilities (Water, Electricity)</option>
                  <option value="salaries">Salaries & Wages</option>
                  <option value="rent">Rent / Lease</option>
                  <option value="marketing">Marketing & Ads</option>
                  <option value="maintenance">Maintenance / Repair</option>
                  <option value="petty_cash">Petty Cash / Misc</option>
                  <option value="misc">Other</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Amount (Rs)</label>
                <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Date</label>
                <input className="input" type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-bold text-muted" style={{ fontSize: 13 }}>Description</label>
                <textarea className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What was this for?" />
              </div>
            </div>
            <div className="flex justify-end gap-2" style={{ marginTop: 24 }}>
              <button className="btn" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => void handleAddExpense()}>Save Expense</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
