import React, { useEffect, useMemo, useState } from 'react';
import type {
  BillItemInput,
  DiningOption,
  OrderListRow,
  PaymentMethod,
  PortionSize,
  Product,
  Shift,
  HeldBillRecord
} from '../../../src/shared/ipc';

type BillLine = {
  product_code: string;
  name: string;
  unit_price: number;
  quantity: number;
  portion: PortionSize;
  modifiers_text?: string | null;
};

type Props = {
  userId: number;
  onRequestLogout: () => void;
  shiftCloseRequested?: boolean;
  onShiftCloseDone?: () => void;
};

type CashierView = 'checkout' | 'history';

function parseNumberOrZero(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export default function CashierApp({ userId, onRequestLogout, shiftCloseRequested, onShiftCloseDone }: Props) {
  const [shift, setShift] = useState<Shift | null>(null);

  const [codeInput, setCodeInput] = useState('');
  const [bill, setBill] = useState<BillLine[]>([]);
  const [billError, setBillError] = useState<string>('');

  const [dining_option, setDiningOption] = useState<DiningOption>('dine-in');
  const [payment_method, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [customer_name, setCustomerName] = useState('');
  const [customer_phone, setCustomerPhone] = useState('');

  const [modifierModalOpen, setModifierModalOpen] = useState(false);
  const [modifierText, setModifierText] = useState('');
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const [pendingPortion, setPendingPortion] = useState<PortionSize>('normal');

  // Portion selector for non-modifier products
  const [portionModalOpen, setPortionModalOpen] = useState(false);
  const [portionProduct, setPortionProduct] = useState<Product | null>(null);

  // Held Bills
  const [heldBillsOpen, setHeldBillsOpen] = useState(false);
  const [heldBills, setHeldBills] = useState<HeldBillRecord[]>([]);
  const [holdName, setHoldName] = useState('');
  const [showHoldPrompt, setShowHoldPrompt] = useState(false);

  // Till Payout
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutDesc, setPayoutDesc] = useState('');

  const [products, setProducts] = useState<Product[]>([]);
  const [view, setView] = useState<CashierView>('checkout');
  const [historyOrders, setHistoryOrders] = useState<OrderListRow[]>([]);
  const [todaySummary, setTodaySummary] = useState({ total_sales: 0, orders_count: 0 });

  const [tenderedAmount, setTenderedAmount] = useState('');

  const subtotal = useMemo(() => bill.reduce((sum, it) => sum + it.unit_price * it.quantity, 0), [bill]);
  const total_amount = useMemo(() => Math.max(0, subtotal), [subtotal]);

  useEffect(() => {
    if (shiftCloseRequested) {
      void closeShiftAndLogout();
      onShiftCloseDone?.();
    }
  }, [shiftCloseRequested]);

  useEffect(() => {
    async function initShift() {
      const res = await window.posApi.shifts.getOpenByUser({ user_id: userId });
      if (!res.ok) { setBillError(res.error); return; }
      if (res.shift) { setShift(res.shift); return; }
      
      // Auto-open shift with 0 cash
      const openRes = await window.posApi.shifts.open({ user_id: userId, opened_cash_amount: 0 });
      if (openRes.ok) setShift(openRes.shift);
      else setBillError(openRes.error);
    }
    initShift();
    window.posApi.products.list().then((res) => { if (res.ok) setProducts(res.products); });
  }, [userId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F8') { e.preventDefault(); setBill([]); }
      if (e.key === 'F9') { e.preventDefault(); void handleCheckout(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  function addToBill(product: Product, portion: PortionSize, modifiers?: string | null) {
    const effectivePrice = portion === 'full' ? product.price_full : product.price;
    setBill((prev) => {
      const idx = prev.findIndex(
        (l) => l.product_code === product.product_code && l.portion === portion && (l.modifiers_text ?? null) === (modifiers ?? null)
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { product_code: product.product_code, name: product.name, unit_price: effectivePrice, quantity: 1, portion, modifiers_text: modifiers ?? null }];
    });
  }

  function handleProductTap(product: Product) {
    if (product.modifiers_allowed) {
      setPendingProduct(product);
      setPendingPortion('normal');
      setModifierText('');
      setModifierModalOpen(true);
    } else if (product.price_full > 0 && product.price_full !== product.price) {
      setPortionProduct(product);
      setPortionModalOpen(true);
    } else {
      addToBill(product, 'normal');
    }
  }

  async function addByCode(code: string) {
    const trimmed = code.trim();
    if (!trimmed) return;
    setBillError('');
    const res = await window.posApi.products.lookupByCode(trimmed);
    if (!res.ok) { setBillError(res.error); return; }
    handleProductTap(res.product);
  }

  async function handleCheckout() {
    setBillError('');
    if (!shift) return setBillError('No open shift.');
    if (bill.length === 0) return setBillError('Bill is empty.');
    if (dining_option === 'delivery') {
      if (!customer_name.trim()) return setBillError('Customer name is required for delivery.');
      if (!customer_phone.trim()) return setBillError('Customer phone is required for delivery.');
    }

    const items: BillItemInput[] = bill.map((l) => ({
      product_code: l.product_code,
      quantity: l.quantity,
      portion: l.portion,
      modifiers_text: l.modifiers_text ?? undefined
    }));

    const res = await window.posApi.orders.create({
      shift_id: shift.id,
      dining_option,
      payment_method,
      customer_name: dining_option === 'delivery' ? customer_name.trim() : undefined,
      customer_phone: dining_option === 'delivery' ? customer_phone.trim() : undefined,
      discount_amount: 0,
      items
    });

    if (!res.ok) { setBillError(res.error); return; }

    // Backend (thermal printer) prints automatically immediately on order success.
    // Clear bill directly.
    setBill([]);
    setCustomerName('');
    setCustomerPhone('');
    setTenderedAmount('');
  }

  async function handleHoldBill() {
    if (bill.length === 0) return setBillError('Bill is empty.');
    if (!holdName.trim()) return setBillError('Reference name required.');
    
    const res = await window.posApi.heldBills.save({
      reference_name: holdName.trim(),
      cart_json: JSON.stringify(bill)
    });
    
    if (!res.ok) return setBillError(res.error);
    setBill([]);
    setShowHoldPrompt(false);
    setHoldName('');
  }

  async function loadHeldBills() {
    const res = await window.posApi.heldBills.list();
    if (res.ok) setHeldBills(res.bills);
    setHeldBillsOpen(true);
  }

  async function restoreHeldBill(record: HeldBillRecord) {
    try {
      const parsed = JSON.parse(record.cart_json) as BillLine[];
      setBill(parsed);
      await window.posApi.heldBills.delete(record.id);
      setHeldBillsOpen(false);
    } catch {
      setBillError('Failed to parse held bill data.');
    }
  }

  async function handleTillPayout() {
    setBillError('');
    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt <= 0) return setBillError('Invalid payout amount.');
    
    const res = await window.posApi.expenses.create({
      category: 'petty_cash',
      amount: amt,
      expense_date: new Date().toISOString().split('T')[0],
      description: payoutDesc.trim() || 'Till Payout',
      shift_id: shift?.id
    });
    
    if (!res.ok) return setBillError(res.error);
    setPayoutOpen(false);
    setPayoutAmount('');
    setPayoutDesc('');
  }

  async function closeShiftAndLogout() {
    setBillError('');
    if (!shift) { onRequestLogout(); return; }
    const res = await window.posApi.shifts.close({ shift_id: shift.id, closed_cash_amount: 0, notes: undefined });
    if (!res.ok) return setBillError(res.error);
    onRequestLogout();
  }

  async function loadHistory() {
    const [summaryRes, ordersRes] = await Promise.all([
      window.posApi.reports.todaySummary(),
      window.posApi.orders.list()
    ]);
    if (summaryRes.ok) setTodaySummary({ total_sales: summaryRes.total_sales, orders_count: summaryRes.orders_count });
    if (ordersRes.ok) setHistoryOrders(ordersRes.orders);
    setView('history');
  }

  /* ================ HISTORY VIEW ================ */
  if (view === 'history') {
    return (
      <div className="flex-col w-full" style={{ flex: 1, padding: 32, overflowY: 'auto' }}>
        <div className="flex justify-between align-center" style={{ marginBottom: 24 }}>
          <h2 className="tracking-tight" style={{ margin: 0, fontSize: 24 }}>Sales History</h2>
          <button className="btn" onClick={() => setView('checkout')}>← Back to Checkout</button>
        </div>

        <div className="flex gap-4" style={{ marginBottom: 32 }}>
          <div className="stat-card" style={{ flex: 1 }}>
            <div className="stat-label">Today's Sales</div>
            <div className="stat-value text-primary">Rs {todaySummary.total_sales.toFixed(2)}</div>
          </div>
          <div className="stat-card" style={{ flex: 1 }}>
            <div className="stat-label">Orders Completed</div>
            <div className="stat-value">{todaySummary.orders_count}</div>
          </div>
        </div>

        <div className="card" style={{ overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr><th>Order</th><th>Time</th><th>Type</th><th>Payment</th><th>Total</th></tr>
            </thead>
            <tbody>
              {historyOrders.length === 0 ? (
                <tr><td colSpan={5} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No orders yet.</td></tr>
              ) : historyOrders.map(o => (
                <tr key={o.id}>
                  <td className="font-bold">#{o.id}</td>
                  <td>{new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td><span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{o.dining_option}</span></td>
                  <td style={{ textTransform: 'capitalize' }}>{o.payment_method.replace('_', ' ')}</td>
                  <td className="font-bold text-primary">Rs {o.total_amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ================ CHECKOUT VIEW ================ */
  return (
    <div className="flex w-full" style={{ flex: 1, minHeight: 0 }}>
      {/* ===== LEFT: Product Grid ===== */}
      <div className="flex-col" style={{ flex: 1, padding: '24px 24px 24px 24px', overflowY: 'auto' }}>
        <input
          className="input"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); const c = codeInput; setCodeInput(''); void addByCode(c); }
          }}
          placeholder="🔍 Search products..."
          style={{ fontSize: 16, padding: '12px 18px', borderRadius: 12, marginBottom: 16 }}
          autoFocus
        />

        <div className="flex justify-between align-center" style={{ marginBottom: 12 }}>
          <div className="text-muted font-semibold" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Products</div>
          <div className="flex gap-2">
            <button className="btn btn-sm" onClick={() => setPayoutOpen(true)} style={{ fontSize: 12 }}>💸 Till Payout</button>
            <button className="btn btn-sm" onClick={() => void loadHeldBills()} style={{ fontSize: 12 }}>⏸ Held Bills</button>
            <button className="btn btn-sm" onClick={() => void loadHistory()} style={{ fontSize: 12 }}>📊 Sales History</button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
          {products
            .filter(p => !codeInput || p.name.toLowerCase().includes(codeInput.toLowerCase()) || p.product_code.toLowerCase().includes(codeInput.toLowerCase()))
            .map(p => (
              <div key={p.id} className="card-interactive" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 4 }} onClick={() => handleProductTap(p)}>
                <div className="font-semibold" style={{ fontSize: 13 }}>{p.name}</div>
                <div className="text-primary font-bold" style={{ fontSize: 12 }}>
                  Rs {p.price.toFixed(0)}
                  {p.price_full > 0 && p.price_full !== p.price && <span className="text-muted" style={{ marginLeft: 4 }}>/ {p.price_full.toFixed(0)}</span>}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* ===== RIGHT: Bill Panel ===== */}
      <div className="flex-col card" style={{ width: 420, margin: '24px 24px 24px 0', display: 'flex', flexDirection: 'column' }}>
        {/* Bill Header */}
        <div className="flex align-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <h3 className="tracking-tight" style={{ margin: 0, fontSize: 18 }}>Current Bill</h3>
          <button className="btn btn-sm" onClick={() => setBill([])}>Clear</button>
        </div>

        {billError && <div className="error-box" style={{ margin: '12px 20px 0' }}>{billError}</div>}

        {/* Bill Items */}
        <div className="flex-col" style={{ flex: 1, overflowY: 'auto', padding: '12px 20px', gap: 8 }}>
          {bill.length === 0 ? (
            <div className="text-muted" style={{ textAlign: 'center', marginTop: 40, fontSize: 14 }}>Tap a product to add it.</div>
          ) : bill.map((l, idx) => (
            <div key={`${l.product_code}-${l.portion}-${idx}`} className="flex justify-between align-center" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ flex: 1 }}>
                <div className="font-semibold" style={{ fontSize: 14 }}>
                  <span className="text-primary" style={{ marginRight: 8 }}>{l.quantity}×</span>
                  {l.name}
                  <span className="badge badge-primary" style={{ marginLeft: 8, fontSize: 10 }}>{l.portion}</span>
                </div>
                {l.modifiers_text && <div className="text-muted" style={{ fontSize: 12, marginTop: 2 }}>+ {l.modifiers_text}</div>}
              </div>
              <div className="font-bold" style={{ fontSize: 14 }}>Rs {(l.unit_price * l.quantity).toFixed(2)}</div>
            </div>
          ))}
        </div>

        {/* Checkout Area */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
          {/* Dining Option */}
          <div style={{ marginBottom: 12 }}>
            <div className="text-muted font-bold" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Dining</div>
            <div className="btn-toggle-group">
              {(['dine-in', 'takeaway', 'delivery'] as DiningOption[]).map(opt => (
                <button key={opt} className={`btn-toggle ${dining_option === opt ? 'active' : ''}`} onClick={() => setDiningOption(opt)} style={{ textTransform: 'capitalize' }}>{opt.replace('-', ' ')}</button>
              ))}
            </div>
          </div>

          {/* Delivery Fields */}
          {dining_option === 'delivery' && (
            <div className="flex gap-2" style={{ marginBottom: 12 }}>
              <input className="input" value={customer_name} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" style={{ fontSize: 13, padding: '8px 12px' }} />
              <input className="input" value={customer_phone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone" style={{ fontSize: 13, padding: '8px 12px' }} />
            </div>
          )}

          {/* Payment Method */}
          <div style={{ marginBottom: 16 }}>
            <div className="text-muted font-bold" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Payment</div>
            <div className="btn-toggle-group">
              {(['cash', 'card', 'online_transfer'] as PaymentMethod[]).map(opt => (
                <button key={opt} className={`btn-toggle ${payment_method === opt ? 'active' : ''}`} onClick={() => setPaymentMethod(opt)} style={{ textTransform: 'capitalize' }}>{opt.replace('_', ' ')}</button>
              ))}
            </div>
          </div>

          {/* Quick Cash / Tendered Amount */}
          {payment_method === 'cash' && (
            <div style={{ marginBottom: 16 }}>
              <div className="text-muted font-bold" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Amount Tendered</div>
              <div className="flex gap-2" style={{ marginBottom: 8 }}>
                <input 
                  className="input" 
                  type="number" 
                  value={tenderedAmount} 
                  onChange={e => setTenderedAmount(e.target.value)} 
                  placeholder={`Min Rs ${total_amount.toFixed(0)}`} 
                  style={{ flex: 1, fontSize: 15, fontWeight: 600 }} 
                />
              </div>
              <div className="flex gap-2 overflow-x-auto padding-bottom-4">
                <button className="btn btn-sm" onClick={() => setTenderedAmount(total_amount.toString())}>Exact</button>
                {[100, 500, 1000, 5000].map(amt => (
                  <button key={amt} className="btn btn-sm" onClick={() => setTenderedAmount((total_amount + amt).toString())}>+{amt}</button>
                ))}
              </div>
              {parseFloat(tenderedAmount) > total_amount && (
                <div className="text-success font-bold" style={{ marginTop: 8, fontSize: 14 }}>
                  Change: Rs {(parseFloat(tenderedAmount) - total_amount).toFixed(2)}
                </div>
              )}
            </div>
          )}

          {/* Total */}
          <div className="flex justify-between align-center" style={{ marginBottom: 12 }}>
            <div className="font-bold" style={{ fontSize: 20 }}>Total</div>
            <div className="font-bold text-primary" style={{ fontSize: 28 }}>Rs {total_amount.toFixed(2)}</div>
          </div>

          <div className="flex gap-2">
            <button className="btn" onClick={() => setShowHoldPrompt(true)} style={{ flex: 1, fontWeight: 600 }}>
              Hold Bill
            </button>
            <button className="btn btn-primary btn-lg" onClick={() => void handleCheckout()} style={{ flex: 2, textTransform: 'uppercase', letterSpacing: 1 }}>
              Checkout
            </button>
          </div>
        </div>
      </div>

      {/* ===== MODALS ===== */}

      {/* Portion Selector Modal */}
      {portionModalOpen && portionProduct && (
        <div className="modal-overlay">
          <div className="modal-content flex-col align-center" style={{ maxWidth: 360, textAlign: 'center', padding: '24px' }}>
            <h3 style={{ marginBottom: 4 }}>{portionProduct.name}</h3>
            <div className="text-muted" style={{ marginBottom: 24, fontSize: 14 }}>Select portion size</div>
            <div className="flex gap-3">
              <button className="btn btn-lg w-full" onClick={() => { addToBill(portionProduct, 'normal'); setPortionModalOpen(false); setPortionProduct(null); }}>
                <div>Normal</div>
                <div className="text-primary font-bold" style={{ fontSize: 18 }}>Rs {portionProduct.price.toFixed(0)}</div>
              </button>
              <button className="btn btn-lg w-full" onClick={() => { addToBill(portionProduct, 'full'); setPortionModalOpen(false); setPortionProduct(null); }}>
                <div>Full</div>
                <div className="text-primary font-bold" style={{ fontSize: 18 }}>Rs {portionProduct.price_full.toFixed(0)}</div>
              </button>
            </div>
            <button className="btn w-full" style={{ marginTop: 12 }} onClick={() => { setPortionModalOpen(false); setPortionProduct(null); }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Modifier Modal */}
      {modifierModalOpen && pendingProduct && (
        <div className="modal-overlay">
          <div className="modal-content flex-col align-center" style={{ maxWidth: 400, textAlign: 'center', padding: '24px' }}>
            <h3 style={{ marginBottom: 4 }}>{pendingProduct.name}</h3>
            <div className="text-muted" style={{ marginBottom: 20, fontSize: 14 }}>Add modifiers and select portion</div>

            {pendingProduct.price_full > 0 && pendingProduct.price_full !== pendingProduct.price && (
              <div style={{ marginBottom: 16, width: '100%' }}>
                <div className="text-muted font-bold" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Portion</div>
                <div className="btn-toggle-group" style={{ display: 'flex', width: '100%' }}>
                  <button className={`btn-toggle ${pendingPortion === 'normal' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setPendingPortion('normal')}>Normal — Rs {pendingProduct.price.toFixed(0)}</button>
                  <button className={`btn-toggle ${pendingPortion === 'full' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setPendingPortion('full')}>Full — Rs {pendingProduct.price_full.toFixed(0)}</button>
                </div>
              </div>
            )}

            <input className="input w-full" style={{ textAlign: 'center' }} value={modifierText} onChange={(e) => setModifierText(e.target.value)} placeholder="e.g. No onions, Extra spicy..." />
            <div className="flex justify-center gap-3 w-full" style={{ marginTop: 20 }}>
              <button className="btn flex-1" onClick={() => { setModifierModalOpen(false); setPendingProduct(null); }}>Cancel</button>
              <button className="btn btn-primary flex-1" onClick={() => { addToBill(pendingProduct, pendingPortion, modifierText.trim() || null); setModifierModalOpen(false); setPendingProduct(null); }}>Add to Bill</button>
            </div>
          </div>
        </div>
      )}

      {/* Hold Bill Prompt Modal */}
      {showHoldPrompt && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 320, textAlign: 'center' }}>
            <h3 style={{ marginTop: 0 }}>Hold Bill</h3>
            <div className="text-muted" style={{ marginBottom: 16, fontSize: 13 }}>Enter a reference to easily identify this cart later.</div>
            <input className="input w-full" autoFocus style={{ textAlign: 'center', fontSize: 16, fontWeight: 600, marginBottom: 24 }} placeholder="Table 5, John Doe..." value={holdName} onChange={e => setHoldName(e.target.value)} />
            <div className="flex justify-center gap-2">
              <button className="btn flex-1" onClick={() => setShowHoldPrompt(false)}>Cancel</button>
              <button className="btn btn-primary flex-1" onClick={() => void handleHoldBill()}>Save & Clear</button>
            </div>
          </div>
        </div>
      )}

      {/* Held Bills Viewer */}
      {heldBillsOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="flex justify-between align-center" style={{ marginBottom: 20 }}>
              <h2 style={{ margin: 0 }}>Suspended Bills</h2>
              <button className="btn btn-sm" onClick={() => setHeldBillsOpen(false)}>Close</button>
            </div>
            <div className="flex-col gap-2" style={{ maxHeight: 400, overflowY: 'auto' }}>
              {heldBills.length === 0 ? (
                <div className="text-muted text-center" style={{ padding: 32 }}>No suspended bills.</div>
              ) : heldBills.map(b => (
                <div key={b.id} className="card flex justify-between align-center" style={{ padding: '12px 16px', background: 'var(--bg-subtle)' }}>
                  <div>
                    <div className="font-bold" style={{ fontSize: 15 }}>{b.reference_name}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>{new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn btn-sm btn-danger" onClick={async () => { await window.posApi.heldBills.delete(b.id); loadHeldBills(); }}>Discard</button>
                    <button className="btn btn-sm btn-primary" onClick={() => void restoreHeldBill(b)}>Restore</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Till Payout Modal */}
      {payoutOpen && (
        <div className="modal-overlay">
          <div className="modal-content flex-col align-center" style={{ maxWidth: 360, textAlign: 'center' }}>
            <h2 style={{ marginTop: 0 }}>Till Payout</h2>
            <div className="text-muted" style={{ marginBottom: 16, fontSize: 13, lineHeight: 1.5 }}>Record cash removed from the drawer for petty expenses.</div>
            
            <label className="text-muted font-bold text-left w-full" style={{ fontSize: 12, marginBottom: 4 }}>Amount (Rs) *</label>
            <input className="input w-full" type="number" step="0.01" style={{ textAlign: 'center', fontSize: 24, fontWeight: 700, marginBottom: 16 }} placeholder="0.00" value={payoutAmount} onChange={e => setPayoutAmount(e.target.value)} />
            
            <label className="text-muted font-bold text-left w-full" style={{ fontSize: 12, marginBottom: 4 }}>Reason</label>
            <input className="input w-full" style={{ textAlign: 'center', marginBottom: 24 }} placeholder="e.g. Bought ice, paid vendor" value={payoutDesc} onChange={e => setPayoutDesc(e.target.value)} />
            
            <div className="flex justify-center gap-2 w-full">
              <button className="btn flex-1" onClick={() => setPayoutOpen(false)}>Cancel</button>
              <button className="btn btn-primary flex-1" onClick={() => void handleTillPayout()}>Record Payout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
