import React, { useEffect, useState } from 'react';
import type { TodaySummaryResponse, Shift, SalesByDayResponse, SalesByDiningOptionResponse } from '../../../../src/shared/ipc';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

type Props = { userId: number };

export default function Dashboard({ userId }: Props) {
  const [today, setToday] = useState<null | TodaySummaryResponse>(null);
  const [openShift, setOpenShift] = useState<Shift | null>(null);
  const [salesDays, setSalesDays] = useState<SalesByDayResponse | null>(null);
  const [diningOptions, setDiningOptions] = useState<SalesByDiningOptionResponse | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    async function load() {
      setError('');
      try {
        const [t, s, sd, dop] = await Promise.all([
          window.posApi.reports.todaySummary(),
          window.posApi.shifts.getOpenByUser({ user_id: userId }),
          window.posApi.reports.salesByDay(),
          window.posApi.reports.salesByDiningOption()
        ]);
        
        if (!t.ok) setError(t.error);
        setToday(t);
        setOpenShift(s.ok ? s.shift : null);
        setSalesDays(sd);
        setDiningOptions(dop);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard data');
      }
    }

    load();
  }, [userId]);

  return (
    <div>
      {error && <div className="error-box" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="flex gap-4 flex-wrap" style={{ marginBottom: 32 }}>
        <div className="stat-card p-5" style={{ flex: '1 1 200px' }}>
          <div className="stat-label">Today's Sales</div>
          <div className="stat-value text-primary">
            {today && today.ok ? `Rs ${today.total_sales.toFixed(2)}` : '—'}
          </div>
        </div>
        <div className="stat-card p-5" style={{ flex: '1 1 200px' }}>
          <div className="stat-label">Orders Completed</div>
          <div className="stat-value">
            {today && today.ok ? today.orders_count : '—'}
          </div>
        </div>
        <div className="stat-card p-5" style={{ flex: '1 1 200px' }}>
          <div className="stat-label">Avg Order Value</div>
          <div className="stat-value">
            {today && today.ok && today.orders_count > 0 
              ? `Rs ${(today.total_sales / today.orders_count).toFixed(2)}` 
              : '—'}
          </div>
        </div>
      </div>

      <div className="flex gap-4 flex-wrap" style={{ marginBottom: 32 }}>
        {/* 7-Day Chart */}
        <div className="card flex-col" style={{ flex: '2 1 400px', height: 340, padding: 24 }}>
          <h3 style={{ marginTop: 0, marginBottom: 20 }}>Revenue (Last 7 Days)</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            {salesDays && salesDays.ok ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesDays.rows.slice().reverse()} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis 
                    dataKey="day" 
                    stroke="var(--fg-muted)" 
                    fontSize={12} 
                    tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { weekday: 'short' })} 
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <YAxis 
                    stroke="var(--fg-muted)" 
                    fontSize={12} 
                    axisLine={false} 
                    tickLine={false} 
                    tickFormatter={(val) => `Rs ${val}`}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: 6, border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)', background: 'var(--panel-solid)', fontSize: 12 }} 
                    formatter={(value: any) => [`Rs ${Number(value).toFixed(2)}`, 'Revenue']} 
                    labelFormatter={(label: any) => new Date(label).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  />
                  <Line type="monotone" dataKey="total_sales" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex align-center justify-center h-full text-muted">No visual data available</div>
            )}
          </div>
        </div>

        {/* Dining Options Donut */}
        <div className="card flex-col" style={{ flex: '1 1 300px', height: 340, padding: 24 }}>
          <h3 style={{ marginTop: 0, marginBottom: 20 }}>Orders by Dining Option</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            {diningOptions && diningOptions.ok ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={diningOptions.rows}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="orders_count"
                    nameKey="dining_option"
                  >
                    {diningOptions.rows.map((entry, index) => {
                      const colors = ['var(--primary)', 'var(--success)', '#f59e0b', '#ef6b73'];
                      return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                    })}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: 6, border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)', background: 'var(--panel-solid)', fontSize: 12 }} 
                    formatter={(value: any, name: any) => [value, String(name).toUpperCase()]}
                  />
                  <Legend verticalAlign="bottom" height={36} formatter={(value) => <span style={{ textTransform: 'capitalize' }}>{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex align-center justify-center h-full text-muted">No visual data available</div>
            )}
          </div>
        </div>
      </div>

      <div className="flex align-center justify-between card" style={{ padding: '16px 24px', background: 'var(--bg-subtle)' }}>
        <div className="flex align-center gap-3">
          <div style={{ width: 10, height: 10, borderRadius: 999, background: openShift ? 'var(--success)' : 'var(--danger)' }} />
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            {openShift ? (
              <span>Your shift started at <span className="text-primary">{openShift.opened_at}</span></span>
            ) : (
              <span className="text-muted">No active shift block attached to this session</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
