import React, { useEffect, useRef, useState } from 'react';
import { Search, X, Loader2, ExternalLink, Eye, Filter, ChevronDown, ChevronUp, Package } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import { ExportDropdown } from './ExportDropdown';
import { exportDatasetToExcel, exportDatasetToWord, MultiFormatExportDataset } from '../utils/multiFormatExport';
import { COMPANY_HEADER } from '../utils/pdfExportUtils';

export interface LedgerSearchResultItem {
  productId: string;
  name: string;
  sku: string;
  brand: string;
  category: string;
  unit: string;
  quantity: number;
  rate: number;
  total: number;
  isMatch: boolean;
}

export interface LedgerSearchResultRow {
  id: string;
  entryId: string;
  referenceId: string;
  invoiceNumber: string;
  partyType: 'CUSTOMER' | 'SUPPLIER';
  partyId: string;
  partyName: string;
  ownerName: string;
  phone: string;
  date: string;
  transactionType: string;
  channel: 'COUNTER' | 'VAN';
  channelLabel: string;
  description: string;
  status: string;
  debit: number;
  credit: number;
  currentBalance: number;
  items: LedgerSearchResultItem[];
  matchedItems: LedgerSearchResultItem[];
  matchedQty: number;
}

interface LedgerSearchSummary {
  totalMatches: number;
  uniqueParties: number;
  totalDebit: number;
  totalCredit: number;
  totalMatchedQty: number;
}

export interface LedgerUniversalSearchProps {
  selectedEntityId?: string;
  selectedEntityName?: string;
  selectedPartyType?: 'CUSTOMER' | 'SUPPLIER' | null;
  onOpenLedger: (partyType: 'CUSTOMER' | 'SUPPLIER', partyId: string) => void;
  onViewDetail: (row: LedgerSearchResultRow) => void;
}

const fmtDate = (d: string) => {
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? '-' : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const fmtNum = (n: number) => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

const typeBadgeStyle = (txType: string): React.CSSProperties => {
  switch (txType) {
    case 'SALE_INVOICE':
      return { backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' };
    case 'SALE_RETURN':
      return { backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' };
    case 'PURCHASE_INVOICE':
      return { backgroundColor: '#f5f3ff', color: '#6d28d9', border: '1px solid #ddd6fe' };
    case 'PURCHASE_RETURN':
      return { backgroundColor: '#fce7f3', color: '#be185d', border: '1px solid #fbcfe8' };
    default:
      return { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' };
  }
};

const typeShortLabel = (txType: string): string => {
  switch (txType) {
    case 'SALE_INVOICE':
      return 'Sale Invoice';
    case 'SALE_RETURN':
      return 'Sale Return';
    case 'PURCHASE_INVOICE':
      return 'Purchase';
    case 'PURCHASE_RETURN':
      return 'Purch. Return';
    case 'CUSTOMER_PAYMENT':
      return 'Cust. Payment';
    case 'SUPPLIER_PAYMENT':
      return 'Supp. Payment';
    default:
      return txType.replace(/_/g, ' ');
  }
};

export const LedgerUniversalSearch: React.FC<LedgerUniversalSearchProps> = ({
  selectedEntityId,
  selectedEntityName,
  selectedPartyType,
  onOpenLedger,
  onViewDetail,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'ALL' | 'CUSTOMERS' | 'SUPPLIERS' | 'CURRENT'>('ALL');
  const [channel, setChannel] = useState<'ALL' | 'COUNTER' | 'VAN'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<LedgerSearchResultRow[]>([]);
  const [summary, setSummary] = useState<LedgerSearchSummary>({
    totalMatches: 0,
    uniqueParties: 0,
    totalDebit: 0,
    totalCredit: 0,
    totalMatchedQty: 0,
  });
  const [hasSearched, setHasSearched] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const reqSeqRef = useRef(0);

  // If user switches off an entity while scope === 'CURRENT', safely fall back to ALL
  useEffect(() => {
    if (scope === 'CURRENT' && !selectedEntityId) {
      setScope('ALL');
    }
  }, [selectedEntityId, scope]);

  const hasActiveFilter = Boolean(query.trim() || startDate || endDate || channel !== 'ALL' || (scope === 'CURRENT' && selectedEntityId));

  useEffect(() => {
    if (!hasActiveFilter) {
      setResults([]);
      setSummary({ totalMatches: 0, uniqueParties: 0, totalDebit: 0, totalCredit: 0, totalMatchedQty: 0 });
      setHasSearched(false);
      setError('');
      setLoading(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');

        const params: Record<string, string> = {};
        if (query.trim()) params.q = query.trim();
        if (scope === 'CURRENT' && selectedEntityId) {
          params.scope = selectedPartyType === 'SUPPLIER' ? 'SUPPLIERS' : selectedPartyType === 'CUSTOMER' ? 'CUSTOMERS' : 'ALL';
          params.entityId = selectedEntityId;
        } else if (scope === 'CUSTOMERS' || scope === 'SUPPLIERS') {
          params.scope = scope;
        } else {
          params.scope = 'ALL';
        }
        if (channel !== 'ALL') params.channel = channel;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
        params.limit = '300';

        const res = await api.get('/ledgers/search', { params });
        if (seq !== reqSeqRef.current) return;

        if (res.data?.success) {
          setResults(res.data.results || []);
          setSummary(
            res.data.summary || {
              totalMatches: 0,
              uniqueParties: 0,
              totalDebit: 0,
              totalCredit: 0,
              totalMatchedQty: 0,
            }
          );
          setHasSearched(true);
          setCollapsed(false);
        } else {
          setError(res.data?.message || 'Search failed.');
        }
      } catch (err: any) {
        if (seq !== reqSeqRef.current) return;
        setError(err?.response?.data?.message || 'Failed to search ledgers.');
      } finally {
        if (seq === reqSeqRef.current) setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, scope, channel, startDate, endDate, selectedEntityId, selectedPartyType, hasActiveFilter]);

  const buildFilterSummaryText = () => {
    const parts: string[] = [];
    if (query.trim()) parts.push(`Keyword: "${query.trim()}"`);
    if (scope === 'CURRENT' && selectedEntityName) {
      parts.push(`Ledger: ${selectedEntityName}`);
    } else {
      parts.push(`Scope: ${scope === 'ALL' ? 'All Ledgers' : scope === 'CUSTOMERS' ? 'Customers' : 'Suppliers'}`);
    }
    if (channel !== 'ALL') parts.push(`Channel: ${channel === 'COUNTER' ? 'Shop / Counter' : 'Van'}`);
    if (startDate || endDate) parts.push(`Date: ${startDate || 'Any'} to ${endDate || 'Any'}`);
    return parts.join(' | ');
  };

  const formatProductsText = (row: LedgerSearchResultRow) => {
    const list = row.matchedItems?.length > 0 ? row.matchedItems : row.items || [];
    if (list.length === 0) return '-';
    return list
      .map((it) => `${it.name} (${fmtNum(it.quantity)} ${it.unit} x ${fmtNum(it.rate)})`)
      .join('; ');
  };

  const buildExportDataset = (): MultiFormatExportDataset => {
    const filterText = buildFilterSummaryText();
    const safeKeyword = (query.trim() || 'all').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    const todayStr = new Date().toISOString().slice(0, 10);

    const rows = results.map((r, idx) => [
      idx + 1,
      fmtDate(r.date),
      r.partyName,
      r.partyType === 'CUSTOMER' ? 'Customer' : 'Supplier',
      typeShortLabel(r.transactionType),
      r.invoiceNumber || r.referenceId || '-',
      r.channel === 'VAN' ? 'Van' : 'Shop',
      formatProductsText(r),
      r.matchedQty > 0 ? Number(r.matchedQty.toFixed(2)) : '',
      r.debit > 0 ? Number(r.debit.toFixed(2)) : 0,
      r.credit > 0 ? Number(r.credit.toFixed(2)) : 0,
      Number(r.currentBalance.toFixed(2)),
    ]);

    // Summary totals row
    rows.push([
      '',
      '',
      `TOTAL (${summary.totalMatches} entries, ${summary.uniqueParties} parties)`,
      '',
      '',
      '',
      '',
      '',
      summary.totalMatchedQty > 0 ? Number(summary.totalMatchedQty.toFixed(2)) : '',
      Number(summary.totalDebit.toFixed(2)),
      Number(summary.totalCredit.toFixed(2)),
      '',
    ]);

    return {
      fileBaseName: `Ledger_Universal_Search_${safeKeyword}_${todayStr}`,
      title: 'Universal Ledger Search Report',
      subtitle: 'Rafiq Auto & Oil Traders — Product & Party Ledger Lookup',
      filtersText: filterText,
      orientation: 'landscape',
      sheets: [
        {
          name: 'Ledger Search',
          headers: ['#', 'Date', 'Party Name', 'Party Type', 'Type', 'Ref / Inv #', 'Channel', 'Products (Qty x Rate)', 'Matched Qty', 'Debit (Rs.)', 'Credit (Rs.)', 'Cur. Balance'],
          rows,
          numericCols: [8, 9, 10, 11],
        },
      ],
    };
  };

  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const filterText = buildFilterSummaryText();

    // Header
    doc.setFillColor(16, 33, 56);
    doc.rect(0, 0, pageWidth, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(COMPANY_HEADER.name, 12, 10);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Universal Ledger Search Report', 12, 16);
    doc.setFontSize(8.5);
    doc.text(`Generated: ${new Date().toLocaleString('en-GB')}`, pageWidth - 12, 10, { align: 'right' });
    doc.text(`Matches: ${summary.totalMatches} | Parties: ${summary.uniqueParties}`, pageWidth - 12, 16, { align: 'right' });

    doc.setTextColor(51, 65, 85);
    doc.setFontSize(8.5);
    doc.text(`Filters: ${filterText}`, 12, 30, { maxWidth: pageWidth - 24 });

    const body = results.map((r, idx) => [
      String(idx + 1),
      fmtDate(r.date),
      r.partyName,
      r.partyType === 'CUSTOMER' ? 'Cust.' : 'Supp.',
      typeShortLabel(r.transactionType),
      r.invoiceNumber || r.referenceId || '-',
      r.channel === 'VAN' ? 'Van' : 'Shop',
      formatProductsText(r),
      r.debit > 0 ? fmtNum(r.debit) : '-',
      r.credit > 0 ? fmtNum(r.credit) : '-',
    ]);

    autoTable(doc, {
      startY: 34,
      head: [['#', 'Date', 'Party Name', 'P.Type', 'Type', 'Ref / Inv #', 'Ch.', 'Products (Qty x Rate)', 'Debit (Rs.)', 'Credit (Rs.)']],
      body,
      foot: [[
        '',
        '',
        `TOTAL (${summary.totalMatches} entries, ${summary.uniqueParties} parties)`,
        '',
        '',
        '',
        '',
        summary.totalMatchedQty > 0 ? `Matched Qty: ${fmtNum(summary.totalMatchedQty)}` : '',
        fmtNum(summary.totalDebit),
        fmtNum(summary.totalCredit),
      ]],
      styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: [16, 33, 56], textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 20 },
        2: { cellWidth: 38 },
        3: { cellWidth: 13 },
        4: { cellWidth: 23 },
        5: { cellWidth: 28 },
        6: { cellWidth: 12 },
        7: { cellWidth: 85 },
        8: { cellWidth: 22, halign: 'right' },
        9: { cellWidth: 22, halign: 'right' },
      },
      didDrawPage: (data) => {
        const totalPages = doc.getNumberOfPages();
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `Page ${data.pageNumber} of ${totalPages}`,
          pageWidth - 12,
          doc.internal.pageSize.getHeight() - 6,
          { align: 'right' }
        );
      },
    });

    const safeKeyword = (query.trim() || 'all').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    doc.save(`Ledger_Universal_Search_${safeKeyword}_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const handleClear = () => {
    setQuery('');
    setStartDate('');
    setEndDate('');
    setChannel('ALL');
    if (scope === 'CURRENT') setScope('ALL');
  };

  return (
    <div
      className="no-print"
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dfe5ec',
        borderRadius: '13px',
        padding: '14px 16px',
        marginBottom: '16px',
        boxShadow: '0 2px 6px rgba(16, 33, 56, 0.04)',
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            backgroundColor: '#fff7ed',
            border: '1px solid #fed7aa',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Search size={15} color="#ea580c" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#162840', lineHeight: 1.2 }}>
              Universal Ledger Search
            </div>
            <div style={{ fontSize: '0.73rem', color: '#63748a' }}>
              Search by product name, SKU, brand, category, invoice #, party or phone across all or specific ledger
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="btn btn-outline btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', fontWeight: 600 }}
          >
            <Filter size={13} />
            Filters
            {(channel !== 'ALL' || startDate || endDate) && (
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#ea580c', display: 'inline-block' }} />
            )}
          </button>

          {hasSearched && results.length > 0 && (
            <ExportDropdown
              label={`Download (${results.length})`}
              variant="default"
              size="sm"
              onExportPDF={handleExportPDF}
              onExportExcel={() => exportDatasetToExcel(buildExportDataset())}
              onExportWord={() => exportDatasetToWord(buildExportDataset())}
            />
          )}
        </div>
      </div>

      {/* Main Search Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 0 }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search product (e.g. Shell, Guard, 20W50), SKU, brand, invoice #, or party..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: '34px', paddingRight: query ? '34px' : '12px', height: '38px', fontSize: '0.84rem' }}
          />
          {loading ? (
            <Loader2 size={15} className="spin" style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#ea580c' }} />
          ) : query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              style={{
                position: 'absolute',
                right: '8px',
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                color: '#64748b',
                cursor: 'pointer',
                padding: '2px',
                display: 'inline-flex',
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>

        <select
          className="form-control"
          value={scope}
          onChange={(e) => setScope(e.target.value as any)}
          style={{ flex: '0 1 195px', minWidth: '165px', height: '38px', fontSize: '0.82rem', fontWeight: 600 }}
        >
          <option value="ALL">All Ledgers (Customers + Suppliers)</option>
          <option value="CUSTOMERS">Customers Only</option>
          <option value="SUPPLIERS">Suppliers Only</option>
          {selectedEntityId && (
            <option value="CURRENT">
              Current: {(selectedEntityName || 'Selected Party').slice(0, 22)}
            </option>
          )}
        </select>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={handleClear}
            className="btn btn-outline btn-sm"
            style={{ height: '38px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', fontWeight: 600 }}
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Expandable Secondary Filters */}
      {showFilters && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #edf1f6' }}>
          <div style={{ flex: '0 1 160px', minWidth: '140px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#63748a', marginBottom: '3px' }}>Channel</label>
            <select
              className="form-control"
              value={channel}
              onChange={(e) => setChannel(e.target.value as any)}
              style={{ height: '34px', fontSize: '0.8rem' }}
            >
              <option value="ALL">All (Shop & Van)</option>
              <option value="COUNTER">Shop / Counter</option>
              <option value="VAN">Van Delivery</option>
            </select>
          </div>
          <div style={{ flex: '0 1 165px', minWidth: '140px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#63748a', marginBottom: '3px' }}>From Date</label>
            <input
              type="date"
              className="form-control"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ height: '34px', fontSize: '0.8rem' }}
            />
          </div>
          <div style={{ flex: '0 1 165px', minWidth: '140px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#63748a', marginBottom: '3px' }}>To Date</label>
            <input
              type="date"
              className="form-control"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ height: '34px', fontSize: '0.8rem' }}
            />
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div style={{ marginTop: '10px', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.8rem', fontWeight: 600 }}>
          {error}
        </div>
      )}

      {/* Results Panel */}
      {hasActiveFilter && hasSearched && (
        <div style={{ marginTop: '12px', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
          {/* Summary Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', fontSize: '0.76rem' }}>
              <span className="badge badge-info" style={{ fontWeight: 700 }}>
                {summary.totalMatches} Matches
              </span>
              <span className="badge badge-neutral" style={{ fontWeight: 700 }}>
                {summary.uniqueParties} Parties
              </span>
              {summary.totalMatchedQty > 0 && (
                <span style={{ backgroundColor: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', borderRadius: '999px', padding: '2px 8px', fontWeight: 700 }}>
                  <Package size={11} style={{ display: 'inline', marginRight: '3px', verticalAlign: '-1px' }} />
                  Qty: {fmtNum(summary.totalMatchedQty)}
                </span>
              )}
              <span style={{ backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '999px', padding: '2px 8px', fontWeight: 700 }}>
                Debit: Rs. {fmtNum(summary.totalDebit)}
              </span>
              <span style={{ backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', borderRadius: '999px', padding: '2px 8px', fontWeight: 700 }}>
                Credit: Rs. {fmtNum(summary.totalCredit)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="btn btn-outline btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.73rem', padding: '3px 8px' }}
            >
              {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              {collapsed ? 'Show Results' : 'Hide'}
            </button>
          </div>

          {!collapsed && (
            results.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: '#64748b', fontSize: '0.84rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                No matching ledger records found for <b>{buildFilterSummaryText()}</b>.
              </div>
            ) : (
              <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <table className="table" style={{ marginBottom: 0, fontSize: '0.79rem', minWidth: '820px' }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 2, backgroundColor: '#f8fafc' }}>
                    <tr>
                      <th>Date</th>
                      <th>Party</th>
                      <th>Type & Ref</th>
                      <th>Products (Qty × Rate)</th>
                      <th>Channel</th>
                      <th style={{ textAlign: 'right' }}>Debit</th>
                      <th style={{ textAlign: 'right' }}>Credit</th>
                      <th style={{ textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => {
                      const itemsToShow = r.matchedItems?.length > 0 ? r.matchedItems : r.items || [];
                      return (
                        <tr key={r.id}>
                          <td style={{ whiteSpace: 'nowrap', fontWeight: 600, color: '#334155' }}>
                            {fmtDate(r.date)}
                          </td>
                          <td>
                            <div style={{ fontWeight: 700, color: '#162840' }}>{r.partyName}</div>
                            <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                              {r.partyType === 'CUSTOMER' ? 'Customer' : 'Supplier'}
                              {r.phone && r.phone !== '00000000000' ? ` • ${r.phone}` : ''}
                            </div>
                          </td>
                          <td>
                            <span style={{
                              ...typeBadgeStyle(r.transactionType),
                              display: 'inline-block',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              whiteSpace: 'nowrap',
                            }}>
                              {typeShortLabel(r.transactionType)}
                            </span>
                            <div style={{ fontSize: '0.7rem', color: '#475569', fontFamily: 'monospace', marginTop: '2px' }}>
                              {r.invoiceNumber || r.referenceId || '-'}
                            </div>
                          </td>
                          <td style={{ maxWidth: '300px' }}>
                            {itemsToShow.length > 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                {itemsToShow.slice(0, 4).map((it, idx) => (
                                  <div
                                    key={`${r.id}-${it.productId}-${idx}`}
                                    style={{
                                      fontSize: '0.73rem',
                                      color: it.isMatch ? '#c2410c' : '#334155',
                                      fontWeight: it.isMatch ? 700 : 500,
                                      backgroundColor: it.isMatch ? '#fff7ed' : 'transparent',
                                      padding: it.isMatch ? '1px 5px' : 0,
                                      borderRadius: '4px',
                                    }}
                                  >
                                    {it.name} <span style={{ color: '#64748b', fontWeight: 600 }}>({fmtNum(it.quantity)} {it.unit} × Rs. {fmtNum(it.rate)})</span>
                                  </div>
                                ))}
                                {itemsToShow.length > 4 && (
                                  <div style={{ fontSize: '0.68rem', color: '#64748b' }}>+{itemsToShow.length - 4} more item(s)</div>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: '#64748b', fontSize: '0.73rem' }}>{r.description}</span>
                            )}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: r.channel === 'VAN' ? '#fef3c7' : '#f1f5f9',
                              color: r.channel === 'VAN' ? '#92400e' : '#475569',
                              border: `1px solid ${r.channel === 'VAN' ? '#fde68a' : '#e2e8f0'}`,
                            }}>
                              {r.channel === 'VAN' ? 'Van' : 'Shop'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: r.debit > 0 ? '#b91c1c' : '#94a3b8', whiteSpace: 'nowrap' }}>
                            {r.debit > 0 ? `Rs. ${fmtNum(r.debit)}` : '-'}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: r.credit > 0 ? '#047857' : '#94a3b8', whiteSpace: 'nowrap' }}>
                            {r.credit > 0 ? `Rs. ${fmtNum(r.credit)}` : '-'}
                          </td>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: '4px' }}>
                              <button
                                type="button"
                                onClick={() => onViewDetail(r)}
                                className="btn btn-outline btn-sm"
                                style={{ padding: '3px 6px', fontSize: '0.71rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                                title="View Transaction Detail"
                              >
                                <Eye size={12} /> Detail
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenLedger(r.partyType, r.partyId)}
                                className="btn btn-sm"
                                style={{
                                  padding: '3px 6px',
                                  fontSize: '0.71rem',
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8',
                                  border: '1px solid #bfdbfe',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                                title="Open this party's full ledger"
                              >
                                <ExternalLink size={12} /> Ledger
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
