import React, { useEffect, useState } from 'react';
import type {
  SalesByDayResponse,
  SalesByDiningOptionResponse,
  SalesByPaymentMethodResponse,
  SalesByDayRow,
  SalesByPaymentMethodRow,
  SalesByDiningOptionRow,
  OrderListRow,
  DateRangeRequest
} from '../../../../src/shared/ipc';

type ReportType = 'daily' | 'payment' | 'dining' | 'orders';

export default function Reports() {
  const [activeReport, setActiveReport] = useState<ReportType>('daily');
  const [dayRes, setDayRes] = useState<SalesByDayResponse | null>(null);
  const [payRes, setPayRes] = useState<SalesByPaymentMethodResponse | null>(null);
  const [dineRes, setDineRes] = useState<SalesByDiningOptionResponse | null>(null);
  const [ordersRes, setOrdersRes] = useState<OrderListRow[]>([]);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);

  // Date Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  useEffect(() => { loadReport(activeReport); }, [activeReport, startDate, endDate]);

  async function loadReport(type: ReportType) {
    setError('');
    setLoading(true);
    
    // Explicit undefined ensures we don't pass empty strings as valid dates.
    const req: DateRangeRequest = {
      start_date: startDate || undefined,
      end_date: endDate || undefined
    };

    try {
      if (type === 'daily') {
        const r = await window.posApi.reports.salesByDay(req);
        if (!r.ok) setError(r.error);
        setDayRes(r);
      } else if (type === 'payment') {
        const r = await window.posApi.reports.salesByPaymentMethod(req);
        if (!r.ok) setError(r.error);
        setPayRes(r);
      } else if (type === 'dining') {
        const r = await window.posApi.reports.salesByDiningOption(req);
        if (!r.ok) setError(r.error);
        setDineRes(r);
      } else if (type === 'orders') {
        // Orders list doesn't currently accept DateRange, but we fetch it
        const r = await window.posApi.orders.list();
        if (r.ok) setOrdersRes(r.orders);
        else setError(r.error);
      }
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { id: 'daily' as ReportType, title: 'Daily Sales' },
    { id: 'payment' as ReportType, title: 'Payment Methods' },
    { id: 'dining' as ReportType, title: 'Dining Options' },
    { id: 'orders' as ReportType, title: 'Order History' },
  ];

  return (
    <div>
      <div className="flex gap-4" style={{ marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
        {tabs.map((t) => (
          <button 
            key={t.id}
            className="btn" 
            style={{ 
              background: 'transparent', 
              border: 'none', 
              color: activeReport === t.id ? 'var(--primary)' : 'var(--fg-muted)', 
              fontWeight: activeReport === t.id ? 700 : 500, 
              fontSize: 16, 
              padding: '8px 16px', 
              boxShadow: activeReport === t.id ? '0 2px 0 var(--primary)' : 'none', 
              borderRadius: 0 
            }}
            onClick={() => setActiveReport(t.id)}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div className="card flex align-end justify-between no-print" style={{ padding: '16px 24px', marginBottom: 24, background: 'var(--panel-solid)' }}>
        <div className="flex gap-4">
          <div className="flex-col gap-2">
            <label className="text-muted font-bold" style={{ fontSize: 12 }}>From Date</label>
            <input type="date" className="input" style={{ width: 160 }} value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="flex-col gap-2">
            <label className="text-muted font-bold" style={{ fontSize: 12 }}>To Date</label>
            <input type="date" className="input" style={{ width: 160 }} value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div className="flex align-end">
            <button className="btn" onClick={() => { setStartDate(''); setEndDate(''); }}>Clear Filters</button>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => window.print()}>🖨 Print Report</button>
      </div>

      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}
      {loading && <div className="text-muted">Loading...</div>}

      {/* Daily Sales */}
      {activeReport === 'daily' && dayRes?.ok && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ margin: 0 }}>📅 Daily Sales Report</h3>
          </div>
          <table className="table">
            <thead><tr><th>Date</th><th>Total Sales</th><th>Orders</th></tr></thead>
            <tbody>
              {dayRes.rows.length === 0 ? <tr><td colSpan={3} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No data</td></tr>
              : dayRes.rows.map((r: SalesByDayRow) => (
                <tr key={r.day}>
                  <td className="font-semibold">{r.day}</td>
                  <td className="text-primary font-bold">Rs {r.total_sales.toFixed(2)}</td>
                  <td>{r.orders_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* By Payment */}
      {activeReport === 'payment' && payRes?.ok && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ margin: 0 }}>💳 Sales by Payment Method</h3>
          </div>
          <table className="table">
            <thead><tr><th>Method</th><th>Total Sales</th><th>Orders</th></tr></thead>
            <tbody>
              {payRes.rows.length === 0 ? <tr><td colSpan={3} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No data</td></tr>
              : payRes.rows.map((r: SalesByPaymentMethodRow) => (
                <tr key={r.payment_method}>
                  <td><span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{r.payment_method.replace('_', ' ')}</span></td>
                  <td className="text-primary font-bold">Rs {r.total_sales.toFixed(2)}</td>
                  <td>{r.orders_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* By Dining */}
      {activeReport === 'dining' && dineRes?.ok && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ margin: 0 }}>🍽 Sales by Dining Option</h3>
          </div>
          <table className="table">
            <thead><tr><th>Option</th><th>Total Sales</th><th>Orders</th></tr></thead>
            <tbody>
              {dineRes.rows.length === 0 ? <tr><td colSpan={3} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No data</td></tr>
              : dineRes.rows.map((r: SalesByDiningOptionRow) => (
                <tr key={r.dining_option}>
                  <td><span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{r.dining_option}</span></td>
                  <td className="text-primary font-bold">Rs {r.total_sales.toFixed(2)}</td>
                  <td>{r.orders_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order History */}
      {activeReport === 'orders' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ margin: 0 }}>📋 Order History</h3>
          </div>
          <table className="table">
            <thead><tr><th>Order</th><th>Time</th><th>Type</th><th>Payment</th><th>Customer</th><th>Total</th></tr></thead>
            <tbody>
              {ordersRes.length === 0 ? <tr><td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: 24 }}>No orders</td></tr>
              : ordersRes.map(o => (
                <tr key={o.id}>
                  <td className="font-bold">#{o.id}</td>
                  <td>{new Date(o.created_at).toLocaleString()}</td>
                  <td><span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>{o.dining_option}</span></td>
                  <td style={{ textTransform: 'capitalize' }}>{o.payment_method.replace('_', ' ')}</td>
                  <td>{o.customer_name || '—'}</td>
                  <td className="font-bold text-primary">Rs {o.total_amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
