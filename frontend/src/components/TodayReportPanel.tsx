import React, { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { RefreshCw, Search, BarChart3, Calendar, ChevronDown, ChevronRight } from 'lucide-react';
import { exportTodayActivityReportPDF, buildTodayActivityDataset } from '../utils/dailyReportsPdf';
import { exportDatasetToExcel, exportDatasetToWord } from '../utils/multiFormatExport';
import { ExportDropdown } from './ExportDropdown';
import { DateInputDMY } from './DateInputDMY';

const getTodayYmd = () => {
  const now = new Date();
  const pkt = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  return `${pkt.getUTCFullYear()}-${String(pkt.getUTCMonth() + 1).padStart(2, '0')}-${String(pkt.getUTCDate()).padStart(2, '0')}`;
};

export const TodayReportPanel: React.FC = () => {
  const todayStr = getTodayYmd();
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [channel, setChannel] = useState<'ALL' | 'COUNTER' | 'VAN'>('ALL');
  const [paymentType, setPaymentType] = useState<'ALL' | 'CASH' | 'CREDIT'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<'DISPATCHES' | 'PURCHASES' | 'PAYMENTS' | 'EXPENSES'>('DISPATCHES');
  const [expandedInvoices, setExpandedInvoices] = useState<Set<string>>(new Set());

  const groupedDispatches = useMemo(() => {
    const map = new Map<string, {
      invoiceNumber: string;
      channel: string;
      paymentStatus: string;
      customerName: string;
      salesmanName: string;
      totalAmount: number;
      items: any[];
    }>();
    for (const d of (report?.productDispatches || [])) {
      const key = d.invoiceNumber || d.id;
      if (!map.has(key)) {
        map.set(key, {
          invoiceNumber: d.invoiceNumber,
          channel: d.channel,
          paymentStatus: d.paymentStatus,
          customerName: d.customerName,
          salesmanName: d.salesmanName,
          totalAmount: 0,
          items: [],
        });
      }
      const grp = map.get(key)!;
      grp.totalAmount += Number(d.totalPrice || 0);
      grp.items.push(d);
    }
    return Array.from(map.values());
  }, [report?.productDispatches]);

  const toggleInvoiceExpand = (invNum: string) => {
    setExpandedInvoices((prev) => {
      const next = new Set(prev);
      if (next.has(invNum)) next.delete(invNum);
      else next.add(invNum);
      return next;
    });
  };

  const fetchReport = async (
    sDate = startDate,
    eDate = endDate,
    chan = channel,
    pay = paymentType,
    q = search
  ) => {
    try {
      setLoading(true);
      const res = await api.get('/reports/daily-activity', {
        params: { startDate: sDate, endDate: eDate, channel: chan, paymentType: pay, search: q },
      });
      if (res.data?.success) {
        setReport(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load daily activity report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const summary = report?.summary || {
    totalInvoices: 0,
    totalSalesAmount: 0,
    totalCashSalesAmount: 0,
    totalCreditSalesAmount: 0,
    totalReceivedOnSales: 0,
    totalCreditRemaining: 0,
    totalQtyBase: 0,
    previousRecovery: 0,
    totalPaymentsIn: 0,
    totalPaymentsOut: 0,
    totalExpenses: 0,
    totalCashIn: 0,
    totalCashOut: 0,
    netCashMovement: 0,
    channelBreakdown: {
      counterCash: { count: 0, netAmount: 0, received: 0, credit: 0, qtyBase: 0 },
      counterCredit: { count: 0, netAmount: 0, received: 0, credit: 0, qtyBase: 0 },
      vanCash: { count: 0, netAmount: 0, received: 0, credit: 0, qtyBase: 0 },
      vanCredit: { count: 0, netAmount: 0, received: 0, credit: 0, qtyBase: 0 },
    },
  };

  const cb = summary.channelBreakdown;

  return (
    <div className="card" style={{ marginBottom: '24px', border: '1.5px solid #cbd5e1' }}>
      <div className="card-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart3 size={20} color="#0284c7" />
          <div>
            <h3 className="card-title" style={{ margin: 0, fontSize: '1.05rem' }}>
              Today's Full Report (آج کی مکمل رپورٹ — مال، چینل، نقد، ادھار و وصولیاں)
            </h3>
            <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748b' }}>
              Complete breakdown of stock out by channel, product-to-customer details, cash vs credit, and payments received
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <ExportDropdown
            label="Download"
            disabled={!report || loading}
            onExportPDF={() => report && exportTodayActivityReportPDF(report)}
            onExportExcel={() => {
              if (!report) return;
              exportDatasetToExcel(buildTodayActivityDataset(report));
            }}
            onExportWord={async () => {
              if (!report) return;
              await exportDatasetToWord(buildTodayActivityDataset(report));
            }}
          />
          <button
            type="button"
            onClick={() => fetchReport()}
            className="btn btn-outline btn-sm"
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div style={{ padding: '12px 16px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'end' }}>
        <div style={{ flex: '0 1 155px', minWidth: '140px' }}>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>
            <Calendar size={11} style={{ verticalAlign: 'middle' }} /> From Date
          </label>
          <DateInputDMY className="form-control" value={startDate} onChange={setStartDate} style={{ height: '36px', fontSize: '0.82rem', width: '100%' }} />
        </div>
        <div style={{ flex: '0 1 155px', minWidth: '140px' }}>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>
            <Calendar size={11} style={{ verticalAlign: 'middle' }} /> To Date
          </label>
          <DateInputDMY className="form-control" value={endDate} onChange={setEndDate} style={{ height: '36px', fontSize: '0.82rem', width: '100%' }} />
        </div>
        <div style={{ flex: '0 1 175px', minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>
            Channel (چینل)
          </label>
          <select className="form-control" value={channel} onChange={(e) => setChannel(e.target.value as any)} style={{ height: '36px', fontSize: '0.82rem' }}>
            <option value="ALL">All Channels</option>
            <option value="COUNTER">Counter / Shop</option>
            <option value="VAN">Delivery Van</option>
          </select>
        </div>
        <div style={{ flex: '0 1 175px', minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>
            Cash / Credit
          </label>
          <select className="form-control" value={paymentType} onChange={(e) => setPaymentType(e.target.value as any)} style={{ height: '36px', fontSize: '0.82rem' }}>
            <option value="ALL">All (Cash & Credit)</option>
            <option value="CASH">Cash Only (نقد)</option>
            <option value="CREDIT">Credit Only (ادھار)</option>
          </select>
        </div>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>
            Search (Customer / Product / Inv #)
          </label>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Filter report..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '28px', height: '36px', fontSize: '0.82rem' }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => fetchReport(startDate, endDate, channel, paymentType, search)}
          className="btn btn-primary btn-sm"
          style={{ height: '36px', fontWeight: 800, padding: '0 16px' }}
        >
          Apply Filter
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '10px', padding: '14px 16px' }}>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 700 }}>Total Sales ({summary.totalInvoices} bills)</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.totalSalesAmount).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Qty Out: {Number(summary.totalQtyBase).toLocaleString()} base</div>
        </div>
        <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 700 }}>Cash Sales</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#15803d', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.totalCashSalesAmount).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#166534' }}>Recv on bills: Rs. {Math.round(summary.totalReceivedOnSales).toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#92400e', fontWeight: 700 }}>Credit Sales</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#b45309', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.totalCreditSalesAmount).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#92400e' }}>Unpaid: Rs. {Math.round(summary.totalCreditRemaining).toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#eff6ff', border: '1px solid #93c5fd', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#1e40af', fontWeight: 700 }}>Previous Recovery</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1d4ed8', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.previousRecovery || 0).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#1e40af' }}>Cash In: Rs. {Math.round(summary.totalCashIn ?? summary.totalPaymentsIn ?? 0).toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#991b1b', fontWeight: 700 }}>Cash Out (Pay + Exp)</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.totalCashOut ?? ((summary.totalPaymentsOut || 0) + (summary.totalExpenses || 0))).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#991b1b' }}>Exp: {Math.round(summary.totalExpenses || 0).toLocaleString()} | Pay: {Math.round(summary.totalPaymentsOut || 0).toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#5b21b6', fontWeight: 700 }}>Purchases In ({summary.totalPurchaseBills || 0} bills)</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#6d28d9', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.totalPurchasesAmount || 0).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#5b21b6' }}>Paid: {Math.round(summary.totalPurchasePaid || 0).toLocaleString()} | Due: {Math.round(summary.totalPurchaseRemaining || 0).toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#0f172a', border: '1px solid #0f172a', borderRadius: '6px', padding: '10px 12px' }}>
          <div style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 700 }}>Net Cash Movement</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fbbf24', fontVariantNumeric: 'tabular-nums' }}>Rs. {Math.round(summary.netCashMovement ?? ((summary.totalPaymentsIn || 0) - (summary.totalPaymentsOut || 0) - (summary.totalExpenses || 0))).toLocaleString()}</div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>In minus Out</div>
        </div>
      </div>

      {/* Channel Breakdown Mini-Table */}
      <div style={{ padding: '0 16px 12px 16px' }}>
        <div className="table-container" style={{ marginBottom: 0 }}>
          <table className="data-table" style={{ fontSize: '0.78rem' }}>
            <thead>
              <tr>
                <th>Channel / Type</th>
                <th style={{ textAlign: 'center' }}>Bills</th>
                <th style={{ textAlign: 'right' }}>Total Sale</th>
                <th style={{ textAlign: 'right' }}>Cash Received</th>
                <th style={{ textAlign: 'right' }}>Credit Remaining</th>
                <th style={{ textAlign: 'right' }}>Base Qty Out</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>🏪 Counter Cash</strong></td>
                <td style={{ textAlign: 'center' }}>{cb.counterCash.count}</td>
                <td style={{ textAlign: 'right' }}>Rs. {Math.round(cb.counterCash.netAmount).toLocaleString()}</td>
                <td style={{ textAlign: 'right', color: '#15803d', fontWeight: 700 }}>Rs. {Math.round(cb.counterCash.received).toLocaleString()}</td>
                <td style={{ textAlign: 'right' }}>Rs. {Math.round(cb.counterCash.credit).toLocaleString()}</td>
                <td style={{ textAlign: 'right' }}>{Number(cb.counterCash.qtyBase).toLocaleString()}</td>
              </tr>
              <tr>
                <td><strong>🏪 Counter Credit (Udhaar)</strong></td>
                <td style={{ textAlign: 'center' }}>{cb.counterCredit.count}</td>
                <td style={{ textAlign: 'right' }}>Rs. {Math.round(cb.counterCredit.netAmount).toLocaleString()}</td>
                <td style={{ textAlign: 'right', color: '#15803d', fontWeight: 700 }}>Rs. {Math.round(cb.counterCredit.received).toLocaleString()}</td>
                <td style={{ textAlign: 'right', color: '#b45309', fontWeight: 700 }}>Rs. {Math.round(cb.counterCredit.credit).toLocaleString()}</td>
                <td style={{ textAlign: 'right' }}>{Number(cb.counterCredit.qtyBase).toLocaleString()}</td>
              </tr>
              <tr>
                <td><strong>🚐 Van Cash</strong></td>
                <td style={{ textAlign: 'center' }}>{cb.vanCash.count}</td>
                <td style={{ textAlign: 'right' }}>Rs. {Math.round(cb.vanCash.netAmount).toLocaleString()}</td>
                <td style={{ textAlign: 'right', color: '#15803d', fontWeight: 700 }}>Rs. {Math.round(cb.vanCash.received).toLocaleString()}</td>
                <td style={{ textAlign: 'right' }}>Rs. {Math.round(cb.vanCash.credit).toLocaleString()}</td>
                <td style={{ textAlign: 'right' }}>{Number(cb.vanCash.qtyBase).toLocaleString()}</td>
              </tr>
              <tr>
                <td><strong>🚐 Van Credit (Udhaar)</strong></td>
                <td style={{ textAlign: 'center' }}>{cb.vanCredit.count}</td>
                <td style={{ textAlign: 'right' }}>Rs. {Math.round(cb.vanCredit.netAmount).toLocaleString()}</td>
                <td style={{ textAlign: 'right', color: '#15803d', fontWeight: 700 }}>Rs. {Math.round(cb.vanCredit.received).toLocaleString()}</td>
                <td style={{ textAlign: 'right', color: '#b45309', fontWeight: 700 }}>Rs. {Math.round(cb.vanCredit.credit).toLocaleString()}</td>
                <td style={{ textAlign: 'right' }}>{Number(cb.vanCredit.qtyBase).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '0 16px 10px 16px', borderBottom: '1px solid #e2e8f0' }}>
        <button type="button" onClick={() => setActiveSubTab('DISPATCHES')} className={`btn btn-sm ${activeSubTab === 'DISPATCHES' ? 'btn-primary' : 'btn-outline'}`}>
          📦 Product Dispatches ({groupedDispatches.length} bills)
        </button>
        <button type="button" onClick={() => setActiveSubTab('PURCHASES')} className={`btn btn-sm ${activeSubTab === 'PURCHASES' ? 'btn-primary' : 'btn-outline'}`} style={activeSubTab === 'PURCHASES' ? { backgroundColor: '#6d28d9', borderColor: '#6d28d9' } : { color: '#6d28d9', borderColor: '#c4b5fd' }}>
          🛒 Purchases Inward ({report?.purchaseItems?.length || 0})
        </button>
        <button type="button" onClick={() => setActiveSubTab('PAYMENTS')} className={`btn btn-sm ${activeSubTab === 'PAYMENTS' ? 'btn-success' : 'btn-outline'}`}>
          💵 Ledger Receivings / Paid ({report?.payments?.length || 0})
        </button>
        <button type="button" onClick={() => setActiveSubTab('EXPENSES')} className={`btn btn-sm ${activeSubTab === 'EXPENSES' ? 'btn-danger' : 'btn-outline'}`}>
          🧾 Expenses ({report?.expenses?.length || 0})
        </button>
      </div>

      <div style={{ padding: '12px 16px 16px 16px' }}>
        {activeSubTab === 'DISPATCHES' && (
          <div className="table-container" style={{ marginBottom: 0 }}>
            <table className="data-table" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Channel</th>
                  <th>Type</th>
                  <th>Customer</th>
                  <th>Products (Dropdown)</th>
                  <th style={{ textAlign: 'right' }}>Total Bill</th>
                  <th>Salesman</th>
                </tr>
              </thead>
              <tbody>
                {groupedDispatches.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No product dispatches found for selected filter.</td></tr>
                ) : (
                  groupedDispatches.map((inv) => {
                    const isOpen = expandedInvoices.has(inv.invoiceNumber);
                    return (
                      <React.Fragment key={inv.invoiceNumber}>
                        <tr
                          onClick={() => toggleInvoiceExpand(inv.invoiceNumber)}
                          style={{ cursor: 'pointer', backgroundColor: isOpen ? '#f8fafc' : undefined }}
                        >
                          <td className="font-mono" style={{ fontWeight: 700, color: '#d97706', whiteSpace: 'nowrap' }}>
                            {inv.invoiceNumber}
                          </td>
                          <td>
                            <span className={`badge ${inv.channel === 'COUNTER' ? 'badge-success' : 'badge-info'}`}>
                              {inv.channel}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${inv.paymentStatus === 'CREDIT' ? 'badge-warning' : 'badge-success'}`}>
                              {inv.paymentStatus}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>{inv.customerName}</td>
                          <td>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleInvoiceExpand(inv.invoiceNumber);
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                backgroundColor: isOpen ? '#dbeafe' : '#f1f5f9',
                                color: isOpen ? '#1d4ed8' : '#0f172a',
                                border: `1px solid ${isOpen ? '#93c5fd' : '#cbd5e1'}`,
                                borderRadius: '6px',
                                padding: '4px 10px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              {inv.items.length} {inv.items.length === 1 ? 'Product' : 'Products'}
                            </button>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap' }}>
                            Rs. {Math.round(inv.totalAmount).toLocaleString()}
                          </td>
                          <td>{inv.salesmanName}</td>
                        </tr>
                        {isOpen && (
                          <tr style={{ backgroundColor: '#f8fafc' }}>
                            <td colSpan={7} style={{ padding: '8px 16px 12px 28px' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                                <thead>
                                  <tr style={{ backgroundColor: '#f1f5f9', color: '#475569' }}>
                                    <th style={{ textAlign: 'left', padding: '6px 10px' }}>Product</th>
                                    <th style={{ textAlign: 'center', padding: '6px 10px' }}>Qty</th>
                                    <th style={{ textAlign: 'right', padding: '6px 10px' }}>Rate</th>
                                    <th style={{ textAlign: 'right', padding: '6px 10px' }}>Total</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {inv.items.map((it: any) => (
                                    <tr key={it.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                                      <td style={{ padding: '6px 10px' }}>
                                        <strong>{it.productName}</strong>{' '}
                                        {it.sku ? <span style={{ fontSize: '0.68rem', color: '#64748b' }}>({it.sku})</span> : null}
                                      </td>
                                      <td style={{ textAlign: 'center', padding: '6px 10px', fontWeight: 700 }}>
                                        {it.quantity} {it.unitSymbol}
                                      </td>
                                      <td style={{ textAlign: 'right', padding: '6px 10px' }}>
                                        Rs. {Number(it.unitPrice).toLocaleString()}
                                      </td>
                                      <td style={{ textAlign: 'right', padding: '6px 10px', fontWeight: 800 }}>
                                        Rs. {Number(it.totalPrice).toLocaleString()}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeSubTab === 'PURCHASES' && (
          <div className="table-container" style={{ marginBottom: 0 }}>
            <table className="data-table" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>Bill #</th>
                  <th>Supplier (Kis Se Aya)</th>
                  <th>Product (Kya Maal Aya)</th>
                  <th style={{ textAlign: 'center' }}>Qty</th>
                  <th style={{ textAlign: 'right' }}>Cost Rate</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th>Method</th>
                  <th>Entered By</th>
                </tr>
              </thead>
              <tbody>
                {(report?.purchaseItems || []).length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No purchases inward found for selected date/filter.</td></tr>
                ) : (
                  report.purchaseItems.map((it: any) => (
                    <tr key={it.id}>
                      <td className="font-mono" style={{ fontWeight: 700, color: '#6d28d9' }}>{it.invoiceNumber}</td>
                      <td style={{ fontWeight: 600 }}>
                        {it.supplierName}
                        {it.supplierPhone ? <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{it.supplierPhone}</div> : null}
                      </td>
                      <td><strong>{it.productName}</strong> {it.sku ? <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({it.sku})</span> : null}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{it.quantity} {it.unitSymbol}</td>
                      <td style={{ textAlign: 'right' }}>Rs. {Number(it.unitCost).toLocaleString()}</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, color: '#5b21b6' }}>Rs. {Number(it.totalCost).toLocaleString()}</td>
                      <td><span className="badge badge-neutral">{it.paymentMethod}</span></td>
                      <td>{it.createdByName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeSubTab === 'PAYMENTS' && (
          <div className="table-container" style={{ marginBottom: 0 }}>
            <table className="data-table" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Party Name</th>
                  <th>Direction</th>
                  <th>Channel</th>
                  <th>Method</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th>Ref / Notes</th>
                  <th>Recorded By</th>
                </tr>
              </thead>
              <tbody>
                {(report?.payments || []).length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No payments found for selected filter.</td></tr>
                ) : (
                  report.payments.map((p: any) => (
                    <tr key={p.id}>
                      <td className="font-mono" style={{ fontWeight: 700 }}>{p.receiptNumber}</td>
                      <td style={{ fontWeight: 600 }}>{p.partyName} <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({p.partyType})</span></td>
                      <td>
                        <span className={`badge ${p.direction === 'IN' ? 'badge-success' : 'badge-danger'}`}>
                          {p.direction === 'IN' ? 'CASH IN' : 'CASH OUT'}
                        </span>
                      </td>
                      <td>{p.channel}</td>
                      <td>{p.paymentMethod}</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, color: p.direction === 'IN' ? '#15803d' : '#dc2626' }}>
                        Rs. {Number(p.amount).toLocaleString()}
                      </td>
                      <td style={{ fontSize: '0.74rem', color: '#475569' }}>{[p.reference, p.notes].filter(Boolean).join(' | ') || '—'}</td>
                      <td>{p.recordedByName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeSubTab === 'EXPENSES' && (
          <div className="table-container" style={{ marginBottom: 0 }}>
            <table className="data-table" style={{ fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th>Recorded By</th>
                </tr>
              </thead>
              <tbody>
                {(report?.expenses || []).length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No expenses found for selected date/filter.</td></tr>
                ) : (
                  report.expenses.map((ex: any) => (
                    <tr key={ex.id}>
                      <td style={{ fontWeight: 700 }}>{ex.category}</td>
                      <td>{ex.description || '—'}</td>
                      <td>{ex.paymentMethod}</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, color: '#dc2626' }}>Rs. {Number(ex.amount).toLocaleString()}</td>
                      <td>{ex.recordedByName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
