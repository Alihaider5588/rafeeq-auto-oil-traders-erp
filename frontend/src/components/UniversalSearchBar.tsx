import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  X,
  ShoppingCart,
  ShoppingBag,
  Package,
  Users,
  Building2,
  Receipt,
  Wallet,
  Calendar,
  ExternalLink,
  RefreshCw,
  SlidersHorizontal,
  RotateCcw,
  ArrowLeftRight,
  UserCheck,
} from 'lucide-react';

type SearchModule =
  | 'ALL'
  | 'SALES'
  | 'PURCHASES'
  | 'PRODUCTS'
  | 'CUSTOMERS'
  | 'SUPPLIERS'
  | 'EXPENSES'
  | 'PAYMENTS'
  | 'SALES_RETURNS'
  | 'PURCHASE_RETURNS'
  | 'STOCK_MOVEMENTS'
  | 'EMPLOYEES';

interface UniversalSearchBarProps {
  title?: string;
}

const getPktYmd = (offsetDays = 0) => {
  const now = new Date();
  const pkt = new Date(now.getTime() + (5 * 60 * 60 * 1000) + offsetDays * 86400000);
  return `${pkt.getUTCFullYear()}-${String(pkt.getUTCMonth() + 1).padStart(2, '0')}-${String(pkt.getUTCDate()).padStart(2, '0')}`;
};

export const UniversalSearchBar: React.FC<UniversalSearchBarProps> = ({
  title = 'Universal Business Search',
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<SearchModule>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [channel, setChannel] = useState<'ALL' | 'COUNTER' | 'VAN'>('ALL');
  const [paymentStatus, setPaymentStatus] = useState<'ALL' | 'CASH' | 'CREDIT' | 'PARTIAL'>('ALL');
  const [stockStatus, setStockStatus] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'NEGATIVE'>('ALL');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        setResults(null);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hasAnyFilter = Boolean(
    query.trim() ||
    startDate ||
    endDate ||
    channel !== 'ALL' ||
    paymentStatus !== 'ALL' ||
    stockStatus !== 'ALL' ||
    minAmount !== '' ||
    maxAmount !== ''
  );

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!hasAnyFilter) {
      setResults(null);
      return;
    }
    const myReqId = ++reqIdRef.current;
    try {
      setLoading(true);
      setError('');
      const params: Record<string, string | number> = { module: moduleFilter, limit: 20 };
      if (query.trim()) params.q = query.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (channel !== 'ALL') params.channel = channel;
      if (paymentStatus !== 'ALL') params.paymentStatus = paymentStatus;
      if (stockStatus !== 'ALL') params.stockStatus = stockStatus;
      if (minAmount !== '') params.minAmount = minAmount;
      if (maxAmount !== '') params.maxAmount = maxAmount;

      const res = await api.get('/reports/universal-search', { params });
      if (myReqId !== reqIdRef.current) return;
      if (res.data?.success) {
        setResults(res.data.data);
      }
    } catch (err: any) {
      if (myReqId !== reqIdRef.current) return;
      setError(err?.response?.data?.message || 'Search failed');
    } finally {
      if (myReqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleClear = () => {
    setQuery('');
    setModuleFilter('ALL');
    setStartDate('');
    setEndDate('');
    setChannel('ALL');
    setPaymentStatus('ALL');
    setStockStatus('ALL');
    setMinAmount('');
    setMaxAmount('');
    setResults(null);
    setError('');
  };

  const applyPreset = (preset: 'TODAY' | 'YESTERDAY' | 'WEEK' | 'MONTH') => {
    const today = getPktYmd(0);
    if (preset === 'TODAY') {
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'YESTERDAY') {
      const y = getPktYmd(-1);
      setStartDate(y);
      setEndDate(y);
    } else if (preset === 'WEEK') {
      setStartDate(getPktYmd(-6));
      setEndDate(today);
    } else if (preset === 'MONTH') {
      const [yy, mm] = today.split('-');
      setStartDate(`${yy}-${mm}-01`);
      setEndDate(today);
    }
  };

  const moduleOptions: { value: SearchModule; label: string }[] = [
    { value: 'ALL', label: 'All Modules' },
    { value: 'SALES', label: 'Sales & Invoices' },
    { value: 'PURCHASES', label: 'Purchases (Inward)' },
    { value: 'PRODUCTS', label: 'Products & Stock' },
    { value: 'CUSTOMERS', label: 'Customers & Shops' },
    { value: 'SUPPLIERS', label: 'Suppliers' },
    { value: 'EXPENSES', label: 'Expenses' },
    { value: 'PAYMENTS', label: 'Payments / Ledgers' },
    { value: 'SALES_RETURNS', label: 'Sales Returns' },
    { value: 'PURCHASE_RETURNS', label: 'Purchase Returns' },
    { value: 'STOCK_MOVEMENTS', label: 'Stock Movements' },
    ...(isAdmin ? [{ value: 'EMPLOYEES' as SearchModule, label: 'Employees (Admin)' }] : []),
  ];

  const activeChips: { label: string; clear: () => void }[] = [];
  if (moduleFilter !== 'ALL') activeChips.push({ label: `Module: ${moduleFilter}`, clear: () => setModuleFilter('ALL') });
  if (startDate || endDate) activeChips.push({ label: `Date: ${startDate || '...'} to ${endDate || '...'}`, clear: () => { setStartDate(''); setEndDate(''); } });
  if (channel !== 'ALL') activeChips.push({ label: `Channel: ${channel}`, clear: () => setChannel('ALL') });
  if (paymentStatus !== 'ALL') activeChips.push({ label: `Payment: ${paymentStatus}`, clear: () => setPaymentStatus('ALL') });
  if (stockStatus !== 'ALL') activeChips.push({ label: `Stock: ${stockStatus}`, clear: () => setStockStatus('ALL') });
  if (minAmount || maxAmount) activeChips.push({ label: `Amount: ${minAmount || '0'}–${maxAmount || '∞'}`, clear: () => { setMinAmount(''); setMaxAmount(''); } });

  return (
    <div
      className="card"
      style={{
        marginBottom: '18px',
        padding: '14px 16px',
        border: '1px solid #cbd5e1',
        backgroundColor: '#ffffff',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '30px', height: '30px', borderRadius: '6px',
            backgroundColor: '#0f172a', color: '#f59e0b',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Search size={15} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', color: '#0f172a' }}>{title}</div>
            <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
              Cross-module relationship search across invoices, products, returns, stock movements & ledgers
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {results && (
            <span className="badge badge-info" style={{ fontWeight: 700, fontSize: '0.74rem' }}>
              {results.totalMatches} Results
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="btn btn-outline btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}
          >
            <SlidersHorizontal size={13} /> {showAdvanced ? 'Hide Filters' : 'Filters'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSearch} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'end' }}>
        <div style={{ flex: '2 1 240px', minWidth: 0 }}>
          <label style={{ display: 'block', fontSize: '0.71rem', fontWeight: 600, color: '#475569', marginBottom: '3px' }}>
            Keyword (Invoice, Product, SKU, Brand, Customer, Phone, Receipt)
          </label>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              ref={inputRef}
              type="text"
              className="form-control"
              placeholder="e.g. Shell, ROT-INV, Qamar Auto, 0306... (Ctrl+K)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingLeft: '31px', height: '36px', fontSize: '0.84rem' }}
            />
          </div>
        </div>

        <div style={{ flex: '1 1 165px', minWidth: 0 }}>
          <label style={{ display: 'block', fontSize: '0.71rem', fontWeight: 600, color: '#475569', marginBottom: '3px' }}>
            Module
          </label>
          <select
            className="form-control"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value as SearchModule)}
            style={{ height: '36px', fontSize: '0.83rem' }}
          >
            {moduleOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ height: '36px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            {loading ? <RefreshCw size={14} className="spin" /> : <Search size={14} />}
            {loading ? 'Searching...' : 'Search'}
          </button>
          {(hasAnyFilter || results) && (
            <button
              type="button"
              onClick={handleClear}
              className="btn btn-outline"
              style={{ height: '36px', display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#dc2626', borderColor: '#fca5a5' }}
            >
              <X size={14} /> Reset
            </button>
          )}
        </div>
      </form>

      {showAdvanced && (
        <div style={{ marginTop: '10px', padding: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569' }}>Date Presets:</span>
            {(['TODAY', 'YESTERDAY', 'WEEK', 'MONTH'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyPreset(p)}
                className="btn btn-outline btn-sm"
                style={{ fontSize: '0.72rem', padding: '3px 8px', height: 'auto' }}
              >
                {p === 'WEEK' ? 'Last 7 Days' : p === 'MONTH' ? 'This Month' : p.charAt(0) + p.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '8px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>
                <Calendar size={10} style={{ verticalAlign: 'middle' }} /> From Date
              </label>
              <input type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ height: '34px', fontSize: '0.8rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>
                <Calendar size={10} style={{ verticalAlign: 'middle' }} /> To Date
              </label>
              <input type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ height: '34px', fontSize: '0.8rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>Channel</label>
              <select className="form-control" value={channel} onChange={(e) => setChannel(e.target.value as any)} style={{ height: '34px', fontSize: '0.8rem' }}>
                <option value="ALL">All Channels</option>
                <option value="COUNTER">Counter / Shop</option>
                <option value="VAN">Delivery Van</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>Payment Status</label>
              <select className="form-control" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as any)} style={{ height: '34px', fontSize: '0.8rem' }}>
                <option value="ALL">All</option>
                <option value="CASH">Paid / Cash</option>
                <option value="CREDIT">Unpaid Credit</option>
                <option value="PARTIAL">Partial Paid</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>Stock Status</label>
              <select className="form-control" value={stockStatus} onChange={(e) => setStockStatus(e.target.value as any)} style={{ height: '34px', fontSize: '0.8rem' }}>
                <option value="ALL">All Stock</option>
                <option value="IN_STOCK">In Stock</option>
                <option value="LOW_STOCK">Low Stock</option>
                <option value="OUT_OF_STOCK">Out of Stock (≤0)</option>
                <option value="NEGATIVE">Negative Stock (&lt;0)</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>Min Amount (Rs.)</label>
              <input type="number" className="form-control" placeholder="0" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} style={{ height: '34px', fontSize: '0.8rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#475569', marginBottom: '2px' }}>Max Amount (Rs.)</label>
              <input type="number" className="form-control" placeholder="Any" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} style={{ height: '34px', fontSize: '0.8rem' }} />
            </div>
          </div>
        </div>
      )}

      {activeChips.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
          {activeChips.map((chip) => (
            <span
              key={chip.label}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '4px',
                padding: '2px 8px', borderRadius: '4px',
                backgroundColor: '#eff6ff', border: '1px solid #bfdbfe',
                color: '#1e40af', fontSize: '0.72rem', fontWeight: 600,
              }}
            >
              {chip.label}
              <button type="button" onClick={chip.clear} style={{ border: 'none', background: 'none', color: '#1e40af', cursor: 'pointer', padding: 0, display: 'inline-flex' }}>
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && (
        <div style={{ marginTop: '10px', color: '#dc2626', fontSize: '0.82rem', fontWeight: 600 }}>{error}</div>
      )}

      {results && (
        <div style={{ marginTop: '12px', maxHeight: '440px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {results.totalMatches === 0 ? (
            <div style={{ padding: '18px', textAlign: 'center', color: '#64748b', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.84rem' }}>
              No matching records found for selected filters.
            </div>
          ) : (
            <>
              {results.sales?.length > 0 && (
                <ResultGroup
                  icon={<ShoppingCart size={13} color="#d97706" />}
                  title={`Sales Invoices (${results.sales.length})`}
                  linkTo="/sales"
                  rows={results.sales.map((s: any) => ({
                    key: s.id,
                    primary: `#${s.invoiceNumber} — ${s.customerName}`,
                    secondary: `${new Date(s.date).toLocaleDateString()} • ${s.channel} • ${s.productsPreview || ''}`,
                    right: `Rs. ${Number(s.netAmount).toLocaleString()}`,
                    badge: Number(s.remainingBalance) > 0 ? `Credit: Rs. ${Number(s.remainingBalance).toLocaleString()}` : 'PAID',
                    badgeColor: Number(s.remainingBalance) > 0 ? '#b45309' : '#15803d',
                  }))}
                />
              )}
              {results.purchases?.length > 0 && (
                <ResultGroup
                  icon={<ShoppingBag size={13} color="#2563eb" />}
                  title={`Purchases / Inward (${results.purchases.length})`}
                  linkTo="/purchases"
                  rows={results.purchases.map((p: any) => ({
                    key: p.id,
                    primary: `#${p.invoiceNumber} — ${p.supplierName}`,
                    secondary: `${new Date(p.date).toLocaleDateString()} • ${p.productsPreview || ''}`,
                    right: `Rs. ${Number(p.netAmount).toLocaleString()}`,
                    badge: Number(p.remainingAmount) > 0 ? `Payable: Rs. ${Number(p.remainingAmount).toLocaleString()}` : 'PAID',
                    badgeColor: Number(p.remainingAmount) > 0 ? '#dc2626' : '#15803d',
                  }))}
                />
              )}
              {results.products?.length > 0 && (
                <ResultGroup
                  icon={<Package size={13} color="#059669" />}
                  title={`Products & Stock (${results.products.length})`}
                  linkTo="/products"
                  rows={results.products.map((p: any) => {
                    const stk = Number(p.currentStock);
                    const statusLabel = stk < 0 ? `NEG: ${stk} ${p.unitSymbol}` : stk === 0 ? 'OUT OF STOCK' : `Stock: ${stk} ${p.unitSymbol}`;
                    return {
                      key: p.id,
                      primary: `${p.name} (${p.sku})`,
                      secondary: `${p.brand} • ${p.categoryName} • Cost: Rs. ${Number(p.purchasePrice).toLocaleString()}`,
                      right: `Sale: Rs. ${Number(p.salePrice).toLocaleString()}`,
                      badge: statusLabel,
                      badgeColor: stk <= 0 ? '#dc2626' : '#0284c7',
                    };
                  })}
                />
              )}
              {results.customers?.length > 0 && (
                <ResultGroup
                  icon={<Users size={13} color="#7c3aed" />}
                  title={`Customers (${results.customers.length})`}
                  linkTo="/customers"
                  rows={results.customers.map((c: any) => ({
                    key: c.id,
                    primary: c.shopName,
                    secondary: `${c.ownerName || ''} • ${c.phone || ''}`,
                    right: `Rs. ${Number(c.currentReceivable).toLocaleString()}`,
                    badge: 'Receivable',
                    badgeColor: '#b45309',
                  }))}
                />
              )}
              {results.suppliers?.length > 0 && (
                <ResultGroup
                  icon={<Building2 size={13} color="#0f172a" />}
                  title={`Suppliers (${results.suppliers.length})`}
                  linkTo="/suppliers"
                  rows={results.suppliers.map((s: any) => ({
                    key: s.id,
                    primary: s.companyName,
                    secondary: `${s.contactPerson || ''} • ${s.phone || ''}`,
                    right: `Rs. ${Number(s.currentPayable).toLocaleString()}`,
                    badge: 'Payable',
                    badgeColor: '#dc2626',
                  }))}
                />
              )}
              {results.salesReturns?.length > 0 && (
                <ResultGroup
                  icon={<RotateCcw size={13} color="#b45309" />}
                  title={`Sales Returns (${results.salesReturns.length})`}
                  linkTo="/sales"
                  rows={results.salesReturns.map((r: any) => ({
                    key: r.id,
                    primary: `${r.returnNumber} — ${r.customerName} (Inv #${r.invoiceNumber})`,
                    secondary: `${new Date(r.date).toLocaleDateString()} • ${r.productsPreview || r.reason || ''}`,
                    right: `Rs. ${Number(r.totalAmount).toLocaleString()}`,
                    badge: 'RETURN',
                    badgeColor: '#b45309',
                  }))}
                />
              )}
              {results.purchaseReturns?.length > 0 && (
                <ResultGroup
                  icon={<RotateCcw size={13} color="#7c2d12" />}
                  title={`Purchase Returns (${results.purchaseReturns.length})`}
                  linkTo="/purchases"
                  rows={results.purchaseReturns.map((r: any) => ({
                    key: r.id,
                    primary: `${r.returnNumber} — ${r.supplierName} (Bill #${r.invoiceNumber})`,
                    secondary: `${new Date(r.date).toLocaleDateString()} • ${r.productsPreview || r.reason || ''}`,
                    right: `Rs. ${Number(r.totalAmount).toLocaleString()}`,
                    badge: 'PUR RET',
                    badgeColor: '#991b1b',
                  }))}
                />
              )}
              {results.stockMovements?.length > 0 && (
                <ResultGroup
                  icon={<ArrowLeftRight size={13} color="#0369a1" />}
                  title={`Stock Movements (${results.stockMovements.length})`}
                  linkTo="/products"
                  rows={results.stockMovements.map((m: any) => ({
                    key: m.id,
                    primary: `${m.productName} (${m.sku})`,
                    secondary: `${new Date(m.date).toLocaleDateString()} • ${m.prevStock ?? m.previousStock} → ${m.newStock} ${m.unitSymbol} • ${m.description || ''}`,
                    right: `${m.quantity > 0 ? '+' : ''}${m.quantity} ${m.unitSymbol}`,
                    badge: m.movementType,
                    badgeColor: '#0369a1',
                  }))}
                />
              )}
              {results.payments?.length > 0 && (
                <ResultGroup
                  icon={<Wallet size={13} color="#16a34a" />}
                  title={`Payments / Ledger Vouchers (${results.payments.length})`}
                  linkTo="/ledgers"
                  rows={results.payments.map((p: any) => ({
                    key: p.id,
                    primary: `${p.receiptNumber} — ${p.partyName}`,
                    secondary: `${new Date(p.date).toLocaleDateString()} • ${p.paymentMethod} ${p.reference ? `• Ref: ${p.reference}` : ''}`,
                    right: `Rs. ${Number(p.amount).toLocaleString()}`,
                    badge: p.partyType,
                    badgeColor: '#0369a1',
                  }))}
                />
              )}
              {results.expenses?.length > 0 && (
                <ResultGroup
                  icon={<Receipt size={13} color="#dc2626" />}
                  title={`Expenses (${results.expenses.length})`}
                  linkTo="/expenses"
                  rows={results.expenses.map((ex: any) => ({
                    key: ex.id,
                    primary: `${ex.category}`,
                    secondary: `${new Date(ex.date).toLocaleDateString()} • ${ex.paymentMethod} • ${ex.description || ''}`,
                    right: `Rs. ${Number(ex.amount).toLocaleString()}`,
                    badge: 'EXPENSE',
                    badgeColor: '#dc2626',
                  }))}
                />
              )}
              {isAdmin && results.employees?.length > 0 && (
                <ResultGroup
                  icon={<UserCheck size={13} color="#4f46e5" />}
                  title={`Employees (${results.employees.length})`}
                  linkTo="/employees"
                  rows={results.employees.map((e: any) => ({
                    key: e.id,
                    primary: e.fullName,
                    secondary: `${e.role} • ${e.phone || ''}`,
                    right: e.isActive ? 'ACTIVE' : 'INACTIVE',
                    badge: 'STAFF',
                    badgeColor: '#4f46e5',
                  }))}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

interface ResultRow {
  key: string;
  primary: string;
  secondary: string;
  right: string;
  badge: string;
  badgeColor: string;
}

const ResultGroup: React.FC<{ icon: React.ReactNode; title: string; linkTo: string; rows: ResultRow[] }> = ({
  icon,
  title,
  linkTo,
  rows,
}) => (
  <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 12px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
        {icon} {title}
      </span>
      <Link to={linkTo} style={{ fontSize: '0.72rem', fontWeight: 600, color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
        Open <ExternalLink size={11} />
      </Link>
    </div>
    {rows.map((r) => (
      <div
        key={r.key}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          padding: '7px 12px',
          borderBottom: '1px solid #f1f5f9',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ minWidth: 0, flex: '1 1 200px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }}>{r.primary}</div>
          <div style={{ fontSize: '0.72rem', color: '#64748b', overflowWrap: 'anywhere' }}>{r.secondary}</div>
        </div>
        <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: r.badgeColor, backgroundColor: '#f8fafc', border: `1px solid ${r.badgeColor}33`, padding: '2px 6px', borderRadius: '4px' }}>
            {r.badge}
          </span>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>{r.right}</span>
        </div>
      </div>
    ))}
  </div>
);
