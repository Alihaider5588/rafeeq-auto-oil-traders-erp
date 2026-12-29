import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Download,
  Copy,
  Check,
  MessageSquare,
  MessageCircle,
  Users,
  Search,
  CheckCircle2,
  Send,
} from 'lucide-react';
import api from '../services/api';
import { formatPhoneForWhatsApp } from '../utils/whatsappInvoice';

interface PartyRecord {
  id: string;
  partyType: 'CUSTOMER' | 'SUPPLIER';
  name: string;
  contactName: string;
  phone: string;
  route: string;
  balance: number;
  hasValidPhone: boolean;
}

interface PartyGroupMessagingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType: 'CUSTOMERS' | 'SUPPLIERS';
}

const isValidPhone = (phone?: string | null): boolean => {
  if (!phone) return false;
  const digits = String(phone).replace(/\D/g, '');
  if (!digits || digits === '00000000000' || digits.length < 10) return false;
  return true;
};

const normalizeLocalPhone = (phone?: string | null): string => {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length === 12) return `0${digits.slice(2)}`;
  if (digits.startsWith('0092') && digits.length === 14) return `0${digits.slice(4)}`;
  return digits;
};

const suggestPrefix = (route: string, partyType: string): string => {
  if (route && route !== 'ALL' && route !== 'NO_AREA') {
    return route
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'GRP';
  }
  if (partyType === 'SUPPLIERS') return 'SUP';
  return 'CUST';
};

const escapeVCard = (val: string) =>
  String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');

const TEMPLATES = [
  {
    label: 'Rate List / Stock Update',
    text: 'Assalam-o-Alaikum {name}, Rafiq Auto & Oil Traders ki taraf se naya stock aur fresh rates available hain. Order ke liye rabta karein. Shukriya!',
  },
  {
    label: 'Route Van Visit',
    text: 'Assalam-o-Alaikum {name}, aaj hamari delivery van aapke route par aa rahi hai. Agar koi oil/filter order ho to bata dein. Rafiq Auto & Oil Traders.',
  },
  {
    label: 'Payment Reminder',
    text: 'Assalam-o-Alaikum {name}, Rafiq Auto & Oil Traders ki taraf se yaad-dihani: aapka mojooda baqi balance Rs. {balance} hai. Meherbani farma kar payment clear karwa dein. Shukriya!',
  },
];

export const PartyGroupMessagingModal: React.FC<PartyGroupMessagingModalProps> = ({
  isOpen,
  onClose,
  initialType,
}) => {
  const [scope, setScope] = useState<'CUSTOMERS' | 'SUPPLIERS' | 'BOTH'>(initialType);
  const [loading, setLoading] = useState(false);
  const [allParties, setAllParties] = useState<PartyRecord[]>([]);
  const [routeFilter, setRouteFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyWithBalance, setOnlyWithBalance] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [prefix, setPrefix] = useState(initialType === 'SUPPLIERS' ? 'SUP' : 'CUST');
  const [message, setMessage] = useState(TEMPLATES[0].text);
  const [copied, setCopied] = useState(false);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [activeQueueMode, setActiveQueueMode] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setScope(initialType);
    setRouteFilter('ALL');
    setSearchTerm('');
    setOnlyWithBalance(false);
    setActiveQueueMode(false);
    setSentIds(new Set());

    const loadAll = async () => {
      try {
        setLoading(true);
        const [cRes, sRes] = await Promise.all([
          api.get('/partners/customers'),
          api.get('/partners/suppliers'),
        ]);
        const custs: PartyRecord[] = (cRes.data?.customers || [])
          .filter((c: any) => c?.shopName && !String(c.shopName).toLowerCase().includes('walk-in'))
          .map((c: any) => ({
            id: `C:${c.id}`,
            partyType: 'CUSTOMER' as const,
            name: c.shopName,
            contactName: c.ownerName || '',
            phone: normalizeLocalPhone(c.phone),
            route: (c.area || '').trim(),
            balance: Number(c.currentReceivable || 0),
            hasValidPhone: isValidPhone(c.phone),
          }));

        const supps: PartyRecord[] = (sRes.data?.suppliers || []).map((s: any) => ({
          id: `S:${s.id}`,
          partyType: 'SUPPLIER' as const,
          name: s.companyName,
          contactName: s.contactPerson || '',
          phone: normalizeLocalPhone(s.phone),
          route: (s.address || '').trim(),
          balance: Number(s.currentPayable || 0),
          hasValidPhone: isValidPhone(s.phone),
        }));

        const combined = [...custs, ...supps];
        setAllParties(combined);

        const defaultSet = new Set(
          combined
            .filter((p) =>
              p.hasValidPhone &&
              (initialType === 'CUSTOMERS' ? p.partyType === 'CUSTOMER' : p.partyType === 'SUPPLIER')
            )
            .map((p) => p.id)
        );
        setSelectedIds(defaultSet);
      } catch (err) {
        console.error('Failed to load parties for group messaging:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [isOpen, initialType]);

  // Unique routes (from customer areas)
  const routeOptions = useMemo(() => {
    const map = new Map<string, number>();
    allParties.forEach((p) => {
      if (scope === 'CUSTOMERS' && p.partyType !== 'CUSTOMER') return;
      if (scope === 'SUPPLIERS' && p.partyType !== 'SUPPLIER') return;
      if (p.route) {
        const key = p.route;
        map.set(key, (map.get(key) || 0) + 1);
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allParties, scope]);

  const filteredParties = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allParties.filter((p) => {
      if (scope === 'CUSTOMERS' && p.partyType !== 'CUSTOMER') return false;
      if (scope === 'SUPPLIERS' && p.partyType !== 'SUPPLIER') return false;
      if (routeFilter === 'NO_AREA' && p.route) return false;
      if (routeFilter !== 'ALL' && routeFilter !== 'NO_AREA' && p.route !== routeFilter) return false;
      if (onlyWithBalance && p.balance <= 0) return false;
      if (q) {
        const hay = `${p.name} ${p.contactName} ${p.phone} ${p.route}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allParties, scope, routeFilter, onlyWithBalance, searchTerm]);

  // Auto-suggest prefix when scope or route changes
  useEffect(() => {
    setPrefix(suggestPrefix(routeFilter, scope));
  }, [routeFilter, scope]);

  const selectedParties = useMemo(
    () => filteredParties.filter((p) => selectedIds.has(p.id) && p.hasValidPhone),
    [filteredParties, selectedIds]
  );

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredParties.forEach((p) => {
        if (p.hasValidPhone) next.add(p.id);
      });
      return next;
    });
  };

  const clearAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredParties.forEach((p) => next.delete(p.id));
      return next;
    });
  };

  const personalizeMessage = (p: PartyRecord) =>
    message
      .replace(/\{name\}/gi, p.name)
      .replace(/\{balance\}/gi, Math.round(p.balance).toLocaleString());

  // 1. Download RFC vCard (.vcf) file for 1-tap phone import -> WhatsApp Group / Broadcast ready
  const handleDownloadVCF = () => {
    if (selectedParties.length === 0) {
      alert('Kam az kam 1 valid phone number wala contact select karein.');
      return;
    }
    const cleanPrefix = prefix.trim();
    const lines: string[] = [];
    for (const p of selectedParties) {
      const fullName = cleanPrefix ? `${cleanPrefix} - ${p.name}` : p.name;
      const waPhone = formatPhoneForWhatsApp(p.phone);
      const tel = waPhone ? `+${waPhone}` : p.phone;
      const note = `${p.partyType === 'CUSTOMER' ? 'Customer' : 'Supplier'}${p.route ? ` | Route: ${p.route}` : ''}${p.contactName ? ` | Contact: ${p.contactName}` : ''}`;
      lines.push('BEGIN:VCARD');
      lines.push('VERSION:3.0');
      lines.push(`FN:${escapeVCard(fullName)}`);
      lines.push(`N:;${escapeVCard(fullName)};;;`);
      if (p.contactName) lines.push(`ORG:${escapeVCard(p.name)}`);
      lines.push(`TEL;TYPE=CELL:${tel}`);
      lines.push(`NOTE:${escapeVCard(note)}`);
      lines.push('END:VCARD');
    }

    const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (cleanPrefix || 'Rafiq_Group').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `${safeName}_Contacts_${selectedParties.length}.vcf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 2. Copy comma-separated numbers for SMS group
  const handleCopyNumbers = async () => {
    if (selectedParties.length === 0) {
      alert('Kam az kam 1 valid phone number select karein.');
      return;
    }
    const nums = selectedParties.map((p) => p.phone).join(', ');
    try {
      await navigator.clipboard.writeText(nums);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Numbers copy karein (Ctrl+C):', nums);
    }
  };

  // 3. Open native SMS app with all selected numbers (uses shop's own SIM package)
  const handleOpenGroupSMS = () => {
    if (selectedParties.length === 0) {
      alert('Kam az kam 1 valid phone number select karein.');
      return;
    }
    const nums = selectedParties.map((p) => p.phone).join(',');
    const body = message.replace(/\{name\}/gi, 'Customer').replace(/\{balance\}/gi, '').trim();
    window.location.href = `sms:${nums}?body=${encodeURIComponent(body)}`;
  };

  // 4. Open individual WhatsApp chat with personalized message & mark as sent
  const handleSendWhatsAppOne = (p: PartyRecord) => {
    const waPhone = formatPhoneForWhatsApp(p.phone);
    if (!waPhone) return;
    const text = personalizeMessage(p);
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    setSentIds((prev) => new Set(prev).add(p.id));
  };

  const nextUnsent = selectedParties.find((p) => !sentIds.has(p.id));

  if (!isOpen) return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '12px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          maxWidth: '920px',
          width: '100%',
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 18px',
            backgroundColor: '#102138',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 129, 43, 0.2)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Users size={18} color="#ff812b" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '1rem', lineHeight: 1.2 }}>
                Route Groups — WhatsApp & SMS
              </div>
              <div style={{ fontSize: '0.73rem', color: '#cbd5e1' }}>
                Export contacts (.vcf) for WhatsApp Group/Broadcast, copy numbers, or send free SMS / WhatsApp
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.28)',
              borderRadius: '8px',
              color: '#fff',
              cursor: 'pointer',
              padding: '5px',
              display: 'inline-flex',
              flexShrink: 0,
            }}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ padding: '14px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Filters Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'end', backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ flex: '0 1 150px', minWidth: '130px' }}>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Group Type</label>
              <select className="form-control" value={scope} onChange={(e) => { setScope(e.target.value as any); setRouteFilter('ALL'); }} style={{ height: '35px', fontSize: '0.8rem' }}>
                <option value="CUSTOMERS">Customers Only</option>
                <option value="SUPPLIERS">Suppliers Only</option>
                <option value="BOTH">Customers + Suppliers</option>
              </select>
            </div>

            <div style={{ flex: '1 1 180px', minWidth: '150px' }}>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>
                {scope === 'SUPPLIERS' ? 'Area / City' : 'Route / Area Group'}
              </label>
              <select className="form-control" value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)} style={{ height: '35px', fontSize: '0.8rem' }}>
                <option value="ALL">All Routes / Areas</option>
                <option value="NO_AREA">No Route / Area Set</option>
                {routeOptions.map(([r, count]) => (
                  <option key={r} value={r}>{r} ({count})</option>
                ))}
              </select>
            </div>

            <div style={{ flex: '0 1 120px', minWidth: '100px' }}>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Contact Prefix</label>
              <input
                type="text"
                className="form-control"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="e.g. DIP"
                style={{ height: '35px', fontSize: '0.8rem', fontWeight: 700 }}
              />
            </div>

            <div style={{ flex: '1 1 180px', minWidth: '140px', position: 'relative' }}>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>Quick Search</label>
              <Search size={13} style={{ position: 'absolute', left: '9px', bottom: '11px', color: '#94a3b8' }} />
              <input
                type="text"
                className="form-control"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Name or phone..."
                style={{ paddingLeft: '28px', height: '35px', fontSize: '0.8rem' }}
              />
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', fontWeight: 700, color: '#334155', cursor: 'pointer', height: '35px', padding: '0 4px' }}>
              <input type="checkbox" checked={onlyWithBalance} onChange={(e) => setOnlyWithBalance(e.target.checked)} />
              Balance Only
            </label>
          </div>

          {/* Action Toolbar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', fontSize: '0.78rem' }}>
              <span className="badge badge-info" style={{ fontWeight: 700 }}>
                {selectedParties.length} Selected (Valid Phone)
              </span>
              <button type="button" onClick={selectAllVisible} className="btn btn-outline btn-sm" style={{ padding: '3px 8px', fontSize: '0.72rem' }}>
                Select All Visible
              </button>
              <button type="button" onClick={clearAllVisible} className="btn btn-outline btn-sm" style={{ padding: '3px 8px', fontSize: '0.72rem' }}>
                Clear Visible
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                type="button"
                onClick={handleDownloadVCF}
                className="btn btn-sm"
                style={{ backgroundColor: '#102138', color: '#fff', border: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
                title="Save all selected contacts on your phone with 1 tap to build a WhatsApp Group or Broadcast List"
              >
                <Download size={13} /> Save Contacts (.vcf)
              </button>
              <button
                type="button"
                onClick={handleCopyNumbers}
                className="btn btn-outline btn-sm"
                style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
              >
                {copied ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                {copied ? 'Copied!' : 'Copy Numbers'}
              </button>
              <button
                type="button"
                onClick={handleOpenGroupSMS}
                className="btn btn-sm"
                style={{ backgroundColor: '#0284c7', color: '#fff', border: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
                title="Open phone SMS app with all selected numbers pre-loaded"
              >
                <MessageSquare size={13} /> Group SMS
              </button>
              <button
                type="button"
                onClick={() => setActiveQueueMode((v) => !v)}
                className="btn btn-sm"
                style={{ backgroundColor: '#16a34a', color: '#fff', border: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
              >
                <MessageCircle size={13} /> WhatsApp Sender
              </button>
            </div>
          </div>

          {/* Message Composer */}
          <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#166534' }}>
                Message Template (use {'{name}'} &amp; {'{balance}'})
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setMessage(tpl.text)}
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '4px',
                      border: '1px solid #86efac',
                      backgroundColor: '#ffffff',
                      color: '#15803d',
                      cursor: 'pointer',
                    }}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              className="form-control"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              style={{ fontSize: '0.8rem', resize: 'vertical' }}
            />
            {activeQueueMode && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #86efac' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534' }}>
                  Sent: {Array.from(sentIds).filter((id) => selectedParties.some((p) => p.id === id)).length} / {selectedParties.length}
                </span>
                {nextUnsent ? (
                  <button
                    type="button"
                    onClick={() => handleSendWhatsAppOne(nextUnsent)}
                    className="btn btn-sm"
                    style={{ backgroundColor: '#15803d', color: '#fff', border: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem' }}
                  >
                    <Send size={13} /> Send Next: {nextUnsent.name}
                  </button>
                ) : (
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#15803d', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={14} /> All selected contacts opened!
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Party List Table */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflowX: 'auto', maxHeight: '300px', overflowY: 'auto' }}>
            <table className="table" style={{ marginBottom: 0, fontSize: '0.79rem', minWidth: '580px' }}>
              <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f8fafc', zIndex: 2 }}>
                <tr>
                  <th style={{ width: '36px', textAlign: 'center' }}>✓</th>
                  <th>Shop / Company Name</th>
                  <th>Type</th>
                  <th>Route / Area</th>
                  <th>Phone</th>
                  <th style={{ textAlign: 'right' }}>Balance</th>
                  <th style={{ textAlign: 'center' }}>Quick WA</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Loading contacts...</td></tr>
                ) : filteredParties.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No contacts match the selected filter.</td></tr>
                ) : (
                  filteredParties.map((p) => {
                    const checked = selectedIds.has(p.id) && p.hasValidPhone;
                    const isSent = sentIds.has(p.id);
                    return (
                      <tr key={p.id} style={{ opacity: p.hasValidPhone ? 1 : 0.55, backgroundColor: isSent ? '#f0fdf4' : undefined }}>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!p.hasValidPhone}
                            onChange={() => toggleOne(p.id)}
                          />
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name}</div>
                          {p.contactName ? <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{p.contactName}</div> : null}
                        </td>
                        <td>
                          <span style={{
                            fontSize: '0.67rem',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: p.partyType === 'CUSTOMER' ? '#eff6ff' : '#f5f3ff',
                            color: p.partyType === 'CUSTOMER' ? '#1d4ed8' : '#6d28d9',
                          }}>
                            {p.partyType === 'CUSTOMER' ? 'Customer' : 'Supplier'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.75rem', color: '#475569' }}>{p.route || '—'}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.76rem', color: p.hasValidPhone ? '#0f172a' : '#dc2626' }}>
                          {p.phone || 'No Phone'}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: p.balance > 0 ? '#dc2626' : '#64748b' }}>
                          Rs. {Math.round(p.balance).toLocaleString()}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {p.hasValidPhone ? (
                            <button
                              type="button"
                              onClick={() => handleSendWhatsAppOne(p)}
                              style={{
                                backgroundColor: isSent ? '#16a34a' : '#dcfce7',
                                color: isSent ? '#ffffff' : '#15803d',
                                border: '1px solid #86efac',
                                borderRadius: '6px',
                                padding: '3px 8px',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              {isSent ? <Check size={11} /> : <MessageCircle size={11} />}
                              {isSent ? 'Sent' : 'Send'}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div style={{ fontSize: '0.72rem', color: '#64748b', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '7px 10px' }}>
            <strong>Tip:</strong> WhatsApp Group / Broadcast banane ke liye <strong>Save Contacts (.vcf)</strong> dabayein → mobile par open karke saare contacts save karein → WhatsApp mein bas <strong>{prefix || 'DIP'}</strong> search karke sab ek click mein group ya broadcast list mein add kar lein! (Broadcast mein customers ko ek dusre ke numbers nazar nahi aate.)
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
