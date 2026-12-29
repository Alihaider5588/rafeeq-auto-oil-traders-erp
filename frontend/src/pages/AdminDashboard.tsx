import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Clock,
  Layers,
  ArrowUpRight,
  ShoppingCart,
  ShoppingBag,
  Receipt,
  Globe,
  FileText,
  Landmark,
  Wallet,
  Building,
  Wrench,
  Database,
  RefreshCw,
  ChevronRight,
  Sparkles,
  ShieldAlert,
  CreditCard,
  FileDown,
  Store,
  Truck,
  TrendingDown,
  Droplets,
  Check,
  CheckCircle,
  Package
} from 'lucide-react';
import { exportStockAlertsPDF } from '../utils/stockAlertPdf';
import { buildStockAlertsDataset } from '../utils/allExports';
import { exportDatasetToExcel, exportDatasetToWord } from '../utils/multiFormatExport';
import { ExportDropdown } from '../components/ExportDropdown';
import { UniversalSearchBar } from '../components/UniversalSearchBar';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pendingDeliveries, setPendingDeliveries] = useState<any[]>([]);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [res, delRes] = await Promise.allSettled([
        api.get('/reports/dashboard-stats'),
        api.get('/sales/pending-deliveries'),
      ]);
      if (res.status === 'fulfilled' && res.value.data?.success) {
        setStats(res.value.data.stats);
      }
      if (delRes.status === 'fulfilled' && delRes.value.data?.success) {
        setPendingDeliveries(delRes.value.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard statistics', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeliverNow = async (saleId: string) => {
    if (!window.confirm('Kya yeh baqaya saman customer ko deliver / handover kar diya gaya hai?')) return;
    try {
      setDeliveringId(saleId);
      await api.post(`/sales/${saleId}/update-delivery`, { markAllDelivered: true });
      setPendingDeliveries(prev => prev.filter(d => d.saleId !== saleId));
      alert('✓ Delivery status updated to Delivered! Reminder alert successfully cleared.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update delivery');
    } finally {
      setDeliveringId(null);
    }
  };

  const { today, monthly, overall, alerts, topSellingProducts, recentSales } = stats || {
    today: {
      totalSales: 0,
      salesCount: 0,
      counterSales: 0,
      counterSalesCount: 0,
      counterSaleCash: 0,
      counterRecoveryCash: 0,
      counterCashReceived: 0,
      counterCredit: 0,
      vanSales: 0,
      vanSalesCount: 0,
      vanSaleCash: 0,
      vanRecoveryCash: 0,
      vanCashReceived: 0,
      vanCredit: 0,
      recoveryReceived: 0,
      supplierDisbursements: 0,
      netCashInHand: 0,
      cashReceived: 0,
      creditSales: 0,
      grossProfit: 0,
      netProfit: 0,
      totalExpenses: 0,
    },
    monthly: { sales: 0, purchases: 0, grossProfit: 0 },
    overall: {
      customerReceivables: 0,
      supplierPayables: 0,
      currentStockValue: 0,
      totalProducts: 0,
      totalCustomers: 0,
      pendingOrdersCount: 0,
      allTimeCounterSales: 0,
      allTimeCounterCash: 0,
      allTimeCounterCredit: 0,
      allTimeCounterCount: 0,
      allTimeVanSales: 0,
      allTimeVanCash: 0,
      allTimeVanCredit: 0,
      allTimeVanCount: 0,
    },
    alerts: { lowStockCount: 0, outOfStockCount: 0 },
    topSellingProducts: [],
    recentSales: []
  };

  const totalTodaySales = Number(today?.totalSales || 0);
  const counterAmt = Number(today?.counterSales || 0);
  const vanAmt = Number(today?.vanSales || 0);
  const chanTotal = counterAmt + vanAmt || totalTodaySales || 1;
  const counterPct = Math.round((counterAmt / chanTotal) * 100);
  const vanPct = totalTodaySales > 0 ? Math.max(0, 100 - counterPct) : 0;
  const profitMarginPct = totalTodaySales > 0 ? ((Number(today?.netProfit || 0) / totalTodaySales) * 100).toFixed(1) : '0.0';
  const shortageCount = Number(alerts?.outOfStockCount || 0) + Number(alerts?.lowStockCount || 0);
  const todayLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // Build real 7-day sales trend from live recentSales (zero dummy data)
  const trendPoints = (() => {
    const map = new Map<string, number>();
    (recentSales || []).forEach((s: any) => {
      const k = new Date(s.saleDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      map.set(k, (map.get(k) || 0) + Number(s.netAmount || 0));
    });
    const days: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      days.push({ label, value: map.get(label) || 0 });
    }
    return days;
  })();
  const maxTrend = Math.max(1000, ...trendPoints.map((p) => p.value));

  return (
    <div>
      {/* Reference-Matched Business Overview Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#162840', margin: 0, letterSpacing: '-0.8px', lineHeight: 1.15 }}>
            Business overview
          </h1>
          <p style={{ fontSize: '13px', color: '#63748a', margin: '4px 0 0 0' }}>
            {todayLabel} • Okara • PKR
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <ExportDropdown
            label="Download"
            variant="outline"
            onExportPDF={() => exportStockAlertsPDF([...(alerts?.outOfStockProducts || []), ...(alerts?.lowStockProducts || [])], 'BUSINESS OVERVIEW STOCK ALERTS')}
            onExportExcel={() => exportDatasetToExcel(buildStockAlertsDataset([...(alerts?.outOfStockProducts || []), ...(alerts?.lowStockProducts || [])], 'Business Overview Stock Alerts'))}
            onExportWord={() => exportDatasetToWord(buildStockAlertsDataset([...(alerts?.outOfStockProducts || []), ...(alerts?.lowStockProducts || [])], 'Business Overview Stock Alerts'))}
          />
          <Link
            to="/salesman"
            className="btn btn-primary"
            style={{ backgroundColor: '#ff812b', color: '#1b2431', borderColor: '#fa7e26', fontWeight: 700, fontSize: '13px', padding: '9px 15px', borderRadius: '8px', textDecoration: 'none' }}
          >
            + New sale
          </Link>
        </div>
      </div>

      {/* Reference-Matched Single Grouped 4-Column Financial Summary Card */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #dfe5ec',
          borderRadius: '13px',
          boxShadow: '0 2px 3px rgba(18, 45, 73, 0.03)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          padding: '20px 0',
          marginBottom: '18px',
        }}
      >
        <div style={{ padding: '0 22px', borderRight: '1px solid #e5ebf0' }}>
          <div style={{ fontSize: '12px', color: '#63748a', fontWeight: 500 }}>Today&apos;s sales</div>
          <div style={{ fontSize: 'clamp(22px, 2vw, 30px)', fontWeight: 700, color: '#162840', letterSpacing: '-0.8px', margin: '8px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
            {totalTodaySales.toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#63748a' }}>{today?.salesCount || 0} invoices</div>
        </div>

        <div style={{ padding: '0 22px', borderRight: '1px solid #e5ebf0' }}>
          <div style={{ fontSize: '12px', color: '#63748a', fontWeight: 500 }}>Cash received</div>
          <div style={{ fontSize: 'clamp(22px, 2vw, 30px)', fontWeight: 700, color: '#162840', letterSpacing: '-0.8px', margin: '8px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
            {Number(today?.cashReceived || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#63748a' }}>
            Includes {Number(today?.recoveryReceived || 0).toLocaleString()} recovery
          </div>
        </div>

        <div style={{ padding: '0 22px', borderRight: '1px solid #e5ebf0' }}>
          <div style={{ fontSize: '12px', color: '#63748a', fontWeight: 500 }}>Credit sales</div>
          <div style={{ fontSize: 'clamp(22px, 2vw, 30px)', fontWeight: 700, color: '#162840', letterSpacing: '-0.8px', margin: '8px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
            {Number(today?.creditSales || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#63748a' }}>
            Counter {Number(today?.counterCredit || 0).toLocaleString()} • Van {Number(today?.vanCredit || 0).toLocaleString()}
          </div>
        </div>

        <div style={{ padding: '0 22px' }}>
          <div style={{ fontSize: '12px', color: '#63748a', fontWeight: 500 }}>Net profit</div>
          <div style={{ fontSize: 'clamp(22px, 2vw, 30px)', fontWeight: 700, color: Number(today?.netProfit || 0) >= 0 ? '#08795f' : '#bf3735', letterSpacing: '-0.8px', margin: '8px 0 4px', fontVariantNumeric: 'tabular-nums' }}>
            {Number(today?.netProfit || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: '12px', color: '#63748a' }}>{profitMarginPct}% margin</div>
        </div>
      </div>

      {/* Reference-Matched 2-Column Middle Grid: Sales Trend + Sales by Channel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px', marginBottom: '18px' }}>
        <div style={{ background: '#ffffff', border: '1px solid #dfe5ec', borderRadius: '13px', padding: '20px', boxShadow: '0 2px 3px rgba(18, 45, 73, 0.03)', gridColumn: 'span 1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#162840', margin: 0 }}>Sales trend</h2>
            <span style={{ fontSize: '12px', color: '#63748a', border: '1px solid #dfe5ec', padding: '4px 10px', borderRadius: '8px' }}>Recent live</span>
          </div>
          <p style={{ fontSize: '12px', color: '#63748a', margin: '0 0 10px 0' }}>
            <span style={{ color: '#ea731d', fontWeight: 700 }}>●</span> Sales (PKR) from recent authorized invoices
          </p>
          <svg viewBox="0 0 580 185" width="100%" style={{ display: 'block' }}>
            <defs>
              <linearGradient id="rafiqSalesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff922f" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#ff922f" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map((idx) => (
              <g key={idx}>
                <path d={`M48 ${16 + idx * 44}h518`} stroke="#e5ebef" strokeDasharray="4 4" />
                <text x="0" y={20 + idx * 44} fill="#74869c" fontSize="11">
                  {Math.round(((3 - idx) / 3) * maxTrend / 1000)}k
                </text>
              </g>
            ))}
            {(() => {
              const step = trendPoints.length > 1 ? 510 / (trendPoints.length - 1) : 0;
              const coords = trendPoints.map((pt, i) => ({
                x: trendPoints.length > 1 ? 52 + i * step : 300,
                y: 148 - (pt.value / maxTrend) * 130,
                label: pt.label,
              }));
              const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
              const areaPath = coords.length > 1
                ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)} 148 L${coords[0].x.toFixed(1)} 148 Z`
                : '';
              return (
                <>
                  {areaPath && <path d={areaPath} fill="url(#rafiqSalesGrad)" />}
                  {coords.length > 1 && <path d={linePath} fill="none" stroke="#f58228" strokeWidth="3" />}
                  {coords.map((c, idx) => (
                    <g key={idx}>
                      <circle cx={c.x} cy={c.y} r="4.5" fill="#ffffff" stroke="#f58228" strokeWidth="2.5" />
                      <text textAnchor="middle" x={c.x} y="175" fill="#708198" fontSize="11">{c.label}</text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #dfe5ec', borderRadius: '13px', padding: '20px', boxShadow: '0 2px 3px rgba(18, 45, 73, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#162840', margin: 0 }}>Sales by channel</h2>
            <Link to="/operator" style={{ color: '#235a97', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}>Report ↗</Link>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#162840', letterSpacing: '-0.8px', margin: '10px 0 2px', fontVariantNumeric: 'tabular-nums' }}>
            Rs. {totalTodaySales.toLocaleString()}
          </div>
          <div style={{ fontSize: '13px', color: '#63748a', marginBottom: '16px' }}>Today • {today?.salesCount || 0} invoices</div>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
              <b style={{ color: '#162840' }}>Counter</b>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}><b>{counterAmt.toLocaleString()}</b> <span style={{ color: '#63748a', marginLeft: '6px' }}>{counterPct}%</span></span>
            </div>
            <div style={{ height: '8px', borderRadius: '5px', background: '#edf1f6', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${counterPct}%`, background: '#23466d' }} />
            </div>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
              <b style={{ color: '#162840' }}>Van delivery</b>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}><b>{vanAmt.toLocaleString()}</b> <span style={{ color: '#63748a', marginLeft: '6px' }}>{vanPct}%</span></span>
            </div>
            <div style={{ height: '8px', borderRadius: '5px', background: '#edf1f6', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${vanPct}%`, background: '#ff892e' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to="/products" style={{ background: '#fff1dd', color: '#96500c', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}>
              {shortageCount} shortage{shortageCount === 1 ? '' : 's'} →
            </Link>
            <Link to="/operator" style={{ color: '#235a97', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              {overall?.pendingOrdersCount || 0} orders pending
            </Link>
          </div>
        </div>
      </div>

      {/* Reference-Matched Recent Sales Table */}
      <div style={{ background: '#ffffff', border: '1px solid #dfe5ec', borderRadius: '13px', boxShadow: '0 2px 3px rgba(18, 45, 73, 0.03)', overflow: 'hidden', marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid #edf0f4' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#162840', margin: 0 }}>Recent sales</h2>
          <Link to="/sales" style={{ color: '#235a97', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}>View all →</Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', whiteSpace: 'nowrap' }}>
            <thead>
              <tr style={{ background: '#f7f9fc', color: '#586a80', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.6px', textAlign: 'left' }}>
                <th style={{ padding: '12px 18px', borderBottom: '1px solid #edf0f4' }}>Invoice</th>
                <th style={{ padding: '12px 18px', borderBottom: '1px solid #edf0f4' }}>Customer</th>
                <th style={{ padding: '12px 18px', borderBottom: '1px solid #edf0f4' }}>Channel</th>
                <th style={{ padding: '12px 18px', borderBottom: '1px solid #edf0f4' }}>Payment</th>
                <th style={{ padding: '12px 18px', borderBottom: '1px solid #edf0f4', textAlign: 'right' }}>Total (Rs.)</th>
                <th style={{ padding: '12px 18px', borderBottom: '1px solid #edf0f4' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {(recentSales || []).length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '18px', textAlign: 'center', color: '#63748a' }}>No sales recorded yet.</td></tr>
              ) : (
                (recentSales || []).slice(0, 6).map((s: any) => {
                  const isCredit = Number(s.remainingBalance || 0) > 0;
                  return (
                    <tr key={s.id} style={{ borderBottom: '1px solid #edf0f4' }}>
                      <td style={{ padding: '12px 18px', fontWeight: 600, color: '#162840' }}>{s.invoiceNumber}</td>
                      <td style={{ padding: '12px 18px' }}>{s.customer?.shopName || 'Walk-in'}</td>
                      <td style={{ padding: '12px 18px' }}>{s.saleType === 'COUNTER' ? 'Counter' : 'Van'}</td>
                      <td style={{ padding: '12px 18px' }}>{s.paymentMethod || 'CASH'}</td>
                      <td style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        {Number(s.netAmount || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 18px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          background: isCredit ? '#fff1dd' : '#e6f7f1',
                          color: isCredit ? '#96500c' : '#067255',
                        }}>
                          {isCredit ? 'Credit' : 'Paid'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Secondary Financial Metrics (All Existing Metrics Preserved) */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Today's Total Sales</div>
          <div className="stat-value">Rs. {Number(today?.totalSales || 0).toLocaleString()}</div>
          <div className="stat-sub">
            <TrendingUp size={13} color="#d97706" /> {today?.salesCount || 0} completed transactions
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Counter Cash Received</div>
          <div className="stat-value" style={{ color: '#059669' }}>
            Rs. {Number(today?.counterCashReceived || 0).toLocaleString()}
          </div>
          <div className="stat-sub" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
            <span><Store size={13} color="#059669" /> {today?.counterSalesCount || 0} Bills</span>
            <span style={{ color: '#475569', fontWeight: 500 }}>
              Sale: Rs. {Number(today?.counterSaleCash || 0).toLocaleString()} • Khata: Rs. {Number(today?.counterRecoveryCash || 0).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Van Cash Received</div>
          <div className="stat-value" style={{ color: '#0f172a' }}>
            Rs. {Number(today?.vanCashReceived || 0).toLocaleString()}
          </div>
          <div className="stat-sub" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
            <span><Truck size={14} color="#7c3aed" /> {today?.vanSalesCount || 0} Orders</span>
            <span style={{ color: '#6d28d9', fontWeight: 600 }}>
              Sale: Rs. {Number(today?.vanSaleCash || 0).toLocaleString()} | Khata: Rs. {Number(today?.vanRecoveryCash || 0).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="stat-card emerald" style={{ borderLeft: '4px solid #10b981' }}>
          <div className="stat-label">Total Cash Received Today</div>
          <div className="stat-value" style={{ fontVariantNumeric: 'tabular-nums' }}>Rs. {Number(today?.cashReceived || 0).toLocaleString()}</div>
          <div className="stat-sub" style={{ fontSize: '0.72rem', color: '#475569', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}>
            <span>Counter: <b>Rs. {Number(today?.counterCashReceived || 0).toLocaleString()}</b> • Van: <b>Rs. {Number(today?.vanCashReceived || 0).toLocaleString()}</b></span>
            {Number((today as any)?.supplierDisbursements || 0) > 0 && (
              <span style={{ color: '#b91c1c', fontWeight: 600 }}>
                Supplier Pay: Rs. {Number((today as any)?.supplierDisbursements || 0).toLocaleString()} • Net: Rs. {Number((today as any)?.netCashInHand || 0).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <div className="stat-card crimson">
          <div className="stat-label">Today's Credit Sales (کُل ادھار)</div>
          <div className="stat-value">Rs. {Number(today?.creditSales || 0).toLocaleString()}</div>
          <div className="stat-sub" style={{ fontSize: '0.72rem', color: '#b91c1c' }}>
            Counter Udhar: Rs. {Number(today?.counterCredit || 0).toLocaleString()} | Van Udhar: Rs. {Number(today?.vanCredit || 0).toLocaleString()}
          </div>
        </div>

        <div className="stat-card blue">
          <div className="stat-label">Today's Gross Profit (کُل منافع)</div>
          <div className="stat-value" style={{ color: '#2563eb' }}>Rs. {Number(today?.grossProfit || 0).toLocaleString()}</div>
          <div className="stat-sub">
            <ArrowUpRight size={14} color="#2563eb" /> Sale Margin (Revenue - Cost)
          </div>
        </div>

        <div className="stat-card rose">
          <div className="stat-label">Today's Daily Expenses</div>
          <div className="stat-value" style={{ color: '#e11d48', fontVariantNumeric: 'tabular-nums' }}>
            Rs. {Number(today?.totalExpenses || 0).toLocaleString()}
          </div>
          <div className="stat-sub" style={{ fontSize: '0.72rem', color: '#be123c', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span><TrendingDown size={14} color="#e11d48" /> Shop & Field daily kharche</span>
            <Link to="/expenses" style={{ color: '#e11d48', fontWeight: 800, textDecoration: 'underline' }}>
              Expenses Page →
            </Link>
          </div>
        </div>

        <div className="stat-card emerald" style={{ borderLeft: '4px solid #10b981', backgroundColor: '#f0fdf4' }}>
          <div className="stat-label" style={{ fontWeight: 800, color: '#065f46' }}>
            Today's Net Profit (خالص منافع - اخراجات منہا کر کے)
          </div>
          <div className="stat-value" style={{ color: Number(today?.netProfit || 0) >= 0 ? '#059669' : '#dc2626', fontSize: '1.45rem', fontWeight: 900 }}>
            Rs. {Number(today?.netProfit || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="stat-sub" style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, backgroundColor: '#dcfce7', padding: '3px 6px', borderRadius: '4px', marginTop: '4px' }}>
            منافع (Rs. {Number(today?.grossProfit || 0).toLocaleString()}) - اخراجات (Rs. {Number(today?.totalExpenses || 0).toLocaleString()})
          </div>
        </div>
      </div>

      {/* BALANCE SHEET & ASSET VALUATION ROW */}
      <div className="stat-grid">
        <div className="stat-card purple">
          <div className="stat-label">Current Stock Valuation</div>
          <div className="stat-value">Rs. {Number(overall?.currentStockValue || 0).toLocaleString()}</div>
          <div className="stat-sub">
            <Layers size={14} color="#7c3aed" /> Across {overall?.totalProducts || 0} active catalog items
          </div>
        </div>

        <div className="stat-card crimson">
          <div className="stat-label">Total Customer Receivables</div>
          <div className="stat-value">Rs. {Number(overall?.customerReceivables || 0).toLocaleString()}</div>
          <div className="stat-sub">
            Owed by {overall?.totalCustomers || 0} registered shops/garages
          </div>
        </div>

        <div className="stat-card amber">
          <div className="stat-label">Total Supplier Payables</div>
          <div className="stat-value">Rs. {Number(overall?.supplierPayables || 0).toLocaleString()}</div>
          <div className="stat-sub">
            Pending disbursements to oil companies
          </div>
        </div>

        <div className="stat-card emerald">
          <div className="stat-label">Month-to-Date Net Profit</div>
          <div className="stat-value">Rs. {Number(monthly?.grossProfit || 0).toLocaleString()}</div>
          <div className="stat-sub">
            Total monthly sales: Rs. {Number(monthly?.sales || 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* 💵 CASH FLOW BREAKDOWN (COUNTER SALES CASH VS VAN SUPPLY CASH) */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1.5px solid #cbd5e1',
        borderRadius: '16px',
        padding: '18px 22px',
        marginBottom: '24px',
        boxShadow: '0 4px 14px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                Cash Inflow Breakdown — Counter Cash vs Van Cash (کاؤنٹر و وین نقد تقابلی جائزہ)
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                Separate tracking of shop drawer collections, field salesmen cash, and ledger recoveries.
              </p>
            </div>
          </div>
          <Link to="/cashier" className="btn btn-sm btn-outline" style={{ fontWeight: 700 }}>
            Open Cashier Desk →
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
          {/* Box 1: Counter Cash Inflow */}
          <div style={{ backgroundColor: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#166534', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Store size={15} /> Counter Sales Cash (دکان نقد)
              </span>
              <span style={{ fontSize: '0.72rem', backgroundColor: '#dcfce7', color: '#15803d', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                Today Inflow
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#15803d' }}>
              Rs. {Number(today?.counterCashReceived || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#166534', marginTop: '6px', display: 'flex', justifyContent: 'space-between' }}>
              <span>Total Sales: Rs. {Number(today?.counterSales || 0).toLocaleString()}</span>
              <span>All-Time: Rs. {Number(overall?.allTimeCounterCash || 0).toLocaleString()}</span>
            </div>
          </div>

          {/* Box 2: Van Sales Inflow */}
          <div style={{ backgroundColor: '#faf5ff', border: '1.5px solid #e9d5ff', borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#6b21a8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Truck size={15} /> Van Supply Cash (وین نقد وصولی)
              </span>
              <span style={{ fontSize: '0.72rem', backgroundColor: '#f3e8ff', color: '#7e22ce', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                Today Inflow
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#7e22ce' }}>
              Rs. {Number(today?.vanCashReceived || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#6b21a8', marginTop: '6px', display: 'flex', justifyContent: 'space-between' }}>
              <span>Total Sales: Rs. {Number(today?.vanSales || 0).toLocaleString()}</span>
              <span>All-Time: Rs. {Number(overall?.allTimeVanCash || 0).toLocaleString()}</span>
            </div>
          </div>

          {/* Box 3: Khata Recovery */}
          <div style={{ backgroundColor: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Landmark size={15} /> Khata Recoveries (کھاتہ وصولی)
              </span>
              <span style={{ fontSize: '0.72rem', backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                Today Inflow
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1d4ed8' }}>
              Rs. {Number(today?.recoveryReceived || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#1e40af', marginTop: '6px' }}>
              Collected from market ledger payments
            </div>
          </div>

          {/* Box 4: Total Cash Collected Today */}
          <div style={{ backgroundColor: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <DollarSign size={15} /> Total Cash In Hand (کُل نقد)
              </span>
              <span style={{ fontSize: '0.72rem', backgroundColor: '#e2e8f0', color: '#334155', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                Today Total
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a' }}>
              Rs. {Number(today?.cashReceived || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '6px' }}>
              Counter + Van + Khata recovery combined
            </div>
          </div>
        </div>
      </div>

      {/* Universal Search */}
      <UniversalSearchBar title="Universal Search (تمام ریکارڈ تلاش کریں)" />

      {/* POS DASHBOARD NAVIGATION SECTIONS (Matching Mobile & Vyapar App Architecture) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px', marginBottom: '24px' }}>
        
        {/* Section 1: My Business */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              My Business
            </span>
            <span style={{ fontSize: '0.72rem', backgroundColor: '#e2e8f0', color: '#475569', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
              Core Operations
            </span>
          </div>

          <div style={{ padding: '6px 0' }}>
            <Link to="/sales" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShoppingCart size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Sale Invoice / POS Counter</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Bill new walk-in or shop customer, instant receipts</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/purchases" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#e0e7ff', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShoppingBag size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Purchase Bills (Inward Stock)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Record refinery shipments, supplier invoices & rates</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/expenses" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Receipt size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Daily Expenses & Vouchers</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Shop tea, rent, electricity, freight & diesel expense</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/web-orders" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Globe size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>My Online Store (Website Orders)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Pending website orders & customer cart queue</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/reports" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#f3e8ff', color: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Financial & Inventory Reports</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Day book, customer profitability & stock ledger</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>
          </div>
        </div>

        {/* Section 2: Cash & Bank */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Cash & Bank
            </span>
            <span style={{ fontSize: '0.72rem', backgroundColor: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
              Live Balances
            </span>
          </div>

          <div style={{ padding: '6px 0' }}>
            <Link to="/ledgers" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Landmark size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Bank Accounts & Transfer</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>MCB, HBL, Allied Bank & online transaction receipts</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/cashier" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Wallet size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Cash-In-Hand & Counter Drawer</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Rs. {Number(today?.cashReceived || 0).toLocaleString()} collected today</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/ledgers" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Cheques & Clearance Register</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Track post-dated & pending clearing cheques</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/customers" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <DollarSign size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Loan Accounts & Customer Udhar</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Active market receivables: Rs. {Number(overall?.customerReceivables || 0).toLocaleString()}</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>
          </div>
        </div>

        {/* Section 3: Important Utilities & Vault */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Important Utilities
            </span>
            <span style={{ fontSize: '0.72rem', backgroundColor: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
              System Tools
            </span>
          </div>

          <div style={{ padding: '6px 0' }}>
            <Link to="/utilities" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <RefreshCw size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Sync & Share (Offline/Online)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Sync salesmen orders, laptops and counter bills</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/settings" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Building size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Manage Companies & Terminals</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Depot address, thermal printer & SMS gateways</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/utilities" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none', borderBottom: '1px solid #f8fafc' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Database size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Backup / Restore (Auto Cloud)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>One-click SQL snapshot, restore and phone export</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/confidential-brand" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', textDecoration: 'none' }} className="menu-item-hover">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#fee2e2', color: '#991b1b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldAlert size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#991b1b' }}>Confidential Brand Vault</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Secret blends, private formulas & raw materials</div>
                </div>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>
          </div>
        </div>

      </div>

      {/* ONLINE WEB ORDERS BANNER */}
      <div style={{
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe',
        borderRadius: '12px',
        padding: '16px 20px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            backgroundColor: '#dbeafe',
            color: '#2563eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
          }}>
            <ShoppingCart size={18} color="#2563eb" />
          </div>
          <div>
            <div style={{ fontWeight: 800, color: '#1e40af', fontSize: '0.95rem' }}>
              Website Online Order Queue
            </div>
            <div style={{ fontSize: '0.82rem', color: '#3b82f6' }}>
              Public website visitors submit orders here. Review orders, verify customer phone, and click Confirm to deduct stock and generate invoices.
            </div>
          </div>
        </div>
        <a href="/web-orders" className="btn btn-primary btn-sm" style={{ backgroundColor: '#2563eb', border: 'none' }}>
          Open Orders Queue →
        </a>
      </div>

      {/* 📦 PENDING DELIVERY & AMANAT REMINDER SECTION (گاہکوں کا پینڈنگ سامان) */}
      {pendingDeliveries.length > 0 && (
        <div style={{
          backgroundColor: '#eff6ff',
          border: '1.5px solid #93c5fd',
          borderRadius: '12px',
          padding: '18px 20px',
          marginBottom: '24px',
          boxShadow: '0 2px 10px rgba(37, 99, 235, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#1d4ed8'
              }}>
                <Clock size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 800, color: '#1e3a8a', fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>Customer Pending Deliveries Reminder (گاہکوں کا پینڈنگ سامان / امانت الرٹ)</span>
                  <span style={{ backgroundColor: '#2563eb', color: '#fff', fontSize: '0.72rem', padding: '2px 8px', borderRadius: '12px' }}>
                    {pendingDeliveries.length} Bills Pending
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#1e40af' }}>
                  In invoices ka saman godown me pada hai aur customer ko deliver hona baqi hai. Saman dene par "Deliver Now" daba kar reminder khatam karein.
                </div>
              </div>
            </div>
            <Link to="/sales" className="btn btn-sm btn-outline" style={{ borderColor: '#93c5fd', color: '#1d4ed8', fontWeight: 700 }}>
              Sales Register Me Dekhein →
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '12px', maxHeight: '320px', overflowY: 'auto', paddingRight: '4px' }}>
            {pendingDeliveries.map((pd) => (
              <div
                key={pd.saleId}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                    <div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.9rem' }}>
                        {pd.customer?.shopName || 'Customer'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Ph: {pd.customer?.phone || 'No Phone'} {pd.customer?.area ? `• ${pd.customer.area}` : ''}
                      </div>
                    </div>
                    <span style={{
                      fontFamily: 'monospace',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      color: '#d97706',
                      backgroundColor: '#fef3c7',
                      padding: '2px 6px',
                      borderRadius: '4px'
                    }}>
                      #{pd.invoiceNumber}
                    </span>
                  </div>

                  {/* Summary Status Badges */}
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    {pd.deliveredItems && pd.deliveredItems.length > 0 && (
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        backgroundColor: '#dcfce7',
                        color: '#15803d',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        border: '1px solid #86efac'
                      }}>
                        ✓ {pd.deliveredItems.length} آئٹمز ڈیلیور
                      </span>
                    )}
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      backgroundColor: '#fef3c7',
                      color: '#b45309',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      border: '1px solid #fde68a'
                    }}>
                      ⏳ {pd.pendingItems?.length || 0} آئٹمز امانت باقی
                    </span>
                  </div>

                  {/* 1. DELIVERED ITEMS SECTION */}
                  <div style={{
                    backgroundColor: '#f0fdf4',
                    borderRadius: '6px',
                    padding: '7px 9px',
                    marginBottom: '6px',
                    border: '1px solid #bbf7d0',
                    fontSize: '0.76rem'
                  }}>
                    <div style={{ fontWeight: 800, color: '#166534', marginBottom: '3px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle size={12} color="#16a34a" />
                      ڈیلیور شدہ سامان (Handed Over):
                    </div>
                    {pd.deliveredItems && pd.deliveredItems.length > 0 ? (
                      pd.deliveredItems.map((di: any, diIdx: number) => (
                        <div key={diIdx} style={{ display: 'flex', justifyContent: 'space-between', color: '#14532d', padding: '2px 0', borderBottom: '1px dotted #bbf7d0' }}>
                          <span style={{ fontWeight: 600 }}>• {di.productName}</span>
                          <span style={{ fontWeight: 800, color: '#15803d', fontSize: '0.75rem' }}>
                            {di.deliveredQuantity} {di.unitType === 'PRIMARY' ? 'Ctn' : (di.unitSymbol || 'Pc')} ڈیلیور
                          </span>
                        </div>
                      ))
                    ) : (
                      <div style={{ color: '#65a30d', fontStyle: 'italic', fontSize: '0.70rem' }}>
                        ابھی تک کوئی مال کسٹمر کو نہیں دیا گیا (تمام مال امانت ہے)
                      </div>
                    )}
                  </div>

                  {/* 2. PENDING AMANAT ITEMS SECTION */}
                  <div style={{
                    backgroundColor: '#fffbeb',
                    borderRadius: '6px',
                    padding: '7px 9px',
                    marginBottom: '8px',
                    border: '1px solid #fde68a',
                    fontSize: '0.76rem'
                  }}>
                    <div style={{ fontWeight: 800, color: '#92400e', marginBottom: '3px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} color="#d97706" />
                      گودام میں امانت باقی سامان (Pending in Godown):
                    </div>
                    {pd.pendingItems && pd.pendingItems.length > 0 ? (
                      pd.pendingItems.map((pi: any, piIdx: number) => {
                        const pendQ = pi.pendingQuantity !== undefined ? pi.pendingQuantity : pi.quantity;
                        return (
                          <div key={piIdx} style={{ display: 'flex', justifyContent: 'space-between', color: '#78350f', padding: '2px 0', borderBottom: '1px dotted #fed7aa' }}>
                            <span style={{ fontWeight: 600 }}>• {pi.productName}</span>
                            <span style={{ fontWeight: 800, color: '#b45309', fontSize: '0.75rem' }}>
                              {pendQ} {pi.unitType === 'PRIMARY' ? 'Ctn' : (pi.unitSymbol || 'Pc')} امانت
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ color: '#16a34a', fontWeight: 700, fontSize: '0.70rem' }}>
                        ✓ تمام سامان ڈیلیور ہو چکا ہے
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #f1f5f9' }}>
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                    {new Date(pd.saleDate).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeliverNow(pd.saleId)}
                    disabled={deliveringId === pd.saleId}
                    style={{
                      backgroundColor: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Check size={13} /> {deliveringId === pd.saleId ? 'Updating...' : 'Deliver Now (سامان دے دیا)'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CRITICAL STOCK ALERTS */}
      {(alerts?.lowStockCount > 0 || alerts?.outOfStockCount > 0) && (
        <div style={{
          backgroundColor: '#fffbeb',
          border: '1.5px solid #fde68a',
          borderRadius: '12px',
          padding: '18px 20px',
          marginBottom: '24px',
          boxShadow: '0 2px 10px rgba(217, 119, 6, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: '#fee2e2',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <AlertTriangle size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 800, color: '#991b1b', fontSize: '1.02rem' }}>
                  Critical Minimum Stock & Reorder Alerts (کم اسٹاک کی الرٹ لسٹ)
                </div>
                <div style={{ fontSize: '0.82rem', color: '#b45309' }}>
                  <b>{alerts?.outOfStockCount || 0}</b> items completely out of stock; <b>{alerts?.lowStockCount || 0}</b> items below minimum safety threshold.
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <ExportDropdown
                label="Download Alerts"
                variant="outline"
                onExportPDF={() => exportStockAlertsPDF([
                  ...(alerts?.outOfStockProducts || []),
                  ...(alerts?.lowStockProducts || [])
                ], 'ADMIN CRITICAL REORDER ALERTS')}
                onExportExcel={() => exportDatasetToExcel(buildStockAlertsDataset([
                  ...(alerts?.outOfStockProducts || []),
                  ...(alerts?.lowStockProducts || [])
                ], 'Admin Critical Reorder Alerts'))}
                onExportWord={() => exportDatasetToWord(buildStockAlertsDataset([
                  ...(alerts?.outOfStockProducts || []),
                  ...(alerts?.lowStockProducts || [])
                ], 'Admin Critical Reorder Alerts'))}
              />
              <Link to="/purchases" className="btn btn-primary btn-sm" style={{ backgroundColor: '#dc2626', borderColor: '#dc2626', fontWeight: 700 }}>
                + Record Purchase Inward
              </Link>
              <Link to="/products" className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
                Manage Stock in Products →
              </Link>
            </div>
          </div>

          {/* Quick list of low stock items */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
            {(alerts?.outOfStockProducts || []).map((p: any) => {
              const conv = Number(p.conversionFactor) || 1;
              const hasPkg = (!!p.primaryUnit || !!p.primaryUnitId) && conv > 1;
              const pSym = p.primaryUnit?.symbol || 'Ctn';
              const sSym = p.unit?.symbol || 'Pcs';
              const min = Number(p.minimumStockLevel || 0);
              const minCtn = Math.floor(min / conv);
              const minLoose = min % conv;
              const minDisplay = hasPkg
                ? (minCtn > 0 ? `${minCtn} ${pSym}${minLoose > 0 ? ` + ${minLoose} ${sSym}` : ''} (${min} ${sSym})` : `${min} ${sSym}`)
                : `${min} ${sSym}`;

              return (
                <div key={p.id} style={{
                  backgroundColor: '#fee2e2',
                  color: '#991b1b',
                  border: '1.5px solid #fca5a5',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>{p.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#b91c1c' }}>
                      SKU: {p.sku} | Min Alert: {minDisplay}
                    </div>
                  </div>
                  <span style={{ backgroundColor: '#dc2626', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 900 }}>
                    0 OUT OF STOCK
                  </span>
                </div>
              );
            })}
            {(alerts?.lowStockProducts || []).map((p: any) => {
              const conv = Number(p.conversionFactor) || 1;
              const hasPkg = (!!p.primaryUnit || !!p.primaryUnitId) && conv > 1;
              const pSym = p.primaryUnit?.symbol || 'Ctn';
              const sSym = p.unit?.symbol || 'Pcs';
              const stock = Number(p.currentStock || 0);
              const min = Number(p.minimumStockLevel || 0);
              const stockCtn = Math.floor(stock / conv);
              const stockLoose = stock % conv;
              const minCtn = Math.floor(min / conv);
              const minLoose = min % conv;

              const stockDisplay = hasPkg
                ? `${stockCtn} ${pSym}${stockLoose > 0 ? ` + ${stockLoose} ${sSym}` : ''}`
                : `${stock} ${sSym}`;
              const minDisplay = hasPkg
                ? (minCtn > 0 ? `${minCtn} ${pSym}${minLoose > 0 ? ` + ${minLoose} ${sSym}` : ''} (${min} ${sSym})` : `${min} ${sSym}`)
                : `${min} ${sSym}`;

              return (
                <div key={p.id} style={{
                  backgroundColor: '#fff1f2',
                  color: '#991b1b',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#0f172a' }}>{p.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      SKU: {p.sku} | Min Alert: <b>{minDisplay}</b>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #f87171', padding: '3px 8px', borderRadius: '4px', fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={12} color="#dc2626" /> {stockDisplay} left
                    </span>
                    {hasPkg && (
                      <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                        Total: {stock} {sSym}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LOWER DATA GRIDS: TOP SELLING & RECENT SALES */}
      <div className="dashboard-split-grid">
        {/* Top Selling Products */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={18} color="#d97706" /> Top Selling Engine Oils
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>By volume sold</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>SKU</th>
                  <th style={{ textAlign: 'right' }}>Qty Sold</th>
                  <th style={{ textAlign: 'right' }}>Profit</th>
                </tr>
              </thead>
              <tbody>
                {topSellingProducts && topSellingProducts.length > 0 ? (
                  topSellingProducts.map((p: any) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td className="font-mono" style={{ fontSize: '0.8rem' }}>{p.sku}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{p.quantitySold}</td>
                      <td style={{ textAlign: 'right', color: '#059669', fontWeight: 700 }}>
                        Rs. {Number(p.profit).toLocaleString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>
                      No sales recorded yet. Start billing via POS!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Recent Sales */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Clock size={18} color="#2563eb" /> Live Sale Transactions
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Latest 8 invoices</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Customer / Shop</th>
                  <th style={{ textAlign: 'right' }}>Net Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentSales && recentSales.length > 0 ? (
                  recentSales.map((s: any) => (
                    <tr key={s.id}>
                      <td className="font-mono" style={{ fontWeight: 700, color: '#d97706' }}>
                        {s.invoiceNumber}
                      </td>
                      <td>{s.customer?.shopName}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        Rs. {Number(s.netAmount).toLocaleString()}
                      </td>
                      <td>
                        <span className={`badge ${s.status === 'COMPLETED' ? 'badge-success' : 'badge-warning'}`}>
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>
                      No recent sales found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
