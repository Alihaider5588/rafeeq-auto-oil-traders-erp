import React, { useEffect, useRef, useState } from 'react';
import { Download, ChevronDown, FileText, FileSpreadsheet, FileType2, Loader2 } from 'lucide-react';

export interface ExportDropdownProps {
  label?: string;
  size?: 'sm' | 'md';
  variant?: 'default' | 'outline' | 'primary' | 'success' | 'danger';
  disabled?: boolean;
  onExportPDF: () => unknown | Promise<unknown>;
  onExportExcel?: () => unknown | Promise<unknown>;
  onExportWord?: () => unknown | Promise<unknown>;
}

const VARIANT_STYLES: Record<NonNullable<ExportDropdownProps['variant']>, React.CSSProperties> = {
  default: { backgroundColor: '#0f172a', borderColor: '#0f172a', color: '#ffffff' },
  primary: { backgroundColor: '#1d4ed8', borderColor: '#1d4ed8', color: '#ffffff' },
  success: { backgroundColor: '#047857', borderColor: '#047857', color: '#ffffff' },
  danger: { backgroundColor: '#dc2626', borderColor: '#dc2626', color: '#ffffff' },
  outline: { backgroundColor: '#ffffff', borderColor: '#cbd5e1', color: '#0f172a' },
};

export const ExportDropdown: React.FC<ExportDropdownProps> = ({
  label = 'Download',
  size = 'sm',
  variant = 'default',
  disabled = false,
  onExportPDF,
  onExportExcel,
  onExportWord,
}) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<'pdf' | 'xlsx' | 'docx' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleAction = async (type: 'pdf' | 'xlsx' | 'docx', fn?: () => unknown | Promise<unknown>) => {
    if (!fn || busy) return;
    try {
      setBusy(type);
      await fn();
      setOpen(false);
    } catch (err) {
      console.error(`Export ${type} failed:`, err);
      alert(`Export failed (${type.toUpperCase()}). Please try again.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        disabled={disabled || busy !== null}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`btn btn-primary ${size === 'sm' ? 'btn-sm' : ''}`}
        style={{
          ...VARIANT_STYLES[variant],
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontWeight: 700,
          borderRadius: '6px',
        }}
      >
        {busy ? <Loader2 size={14} className="spin" /> : <Download size={14} />}
        <span>{busy ? 'Exporting...' : label}</span>
        <ChevronDown size={13} />
      </button>

      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            right: 0,
            minWidth: '210px',
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.18)',
            padding: '4px',
            zIndex: 9999,
          }}
        >
          <button
            type="button"
            role="menuitem"
            disabled={busy !== null}
            onClick={() => handleAction('pdf', onExportPDF)}
            style={menuItemStyle}
          >
            <FileText size={15} color="#dc2626" />
            <span style={{ flex: 1, textAlign: 'left' }}>PDF Document</span>
            <span style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'monospace' }}>.pdf</span>
          </button>

          {onExportExcel && (
            <button
              type="button"
              role="menuitem"
              disabled={busy !== null}
              onClick={() => handleAction('xlsx', onExportExcel)}
              style={menuItemStyle}
            >
              <FileSpreadsheet size={15} color="#16a34a" />
              <span style={{ flex: 1, textAlign: 'left' }}>Microsoft Excel</span>
              <span style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'monospace' }}>.xlsx</span>
            </button>
          )}

          {onExportWord && (
            <button
              type="button"
              role="menuitem"
              disabled={busy !== null}
              onClick={() => handleAction('docx', onExportWord)}
              style={menuItemStyle}
            >
              <FileType2 size={15} color="#2563eb" />
              <span style={{ flex: 1, textAlign: 'left' }}>Microsoft Word</span>
              <span style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'monospace' }}>.docx</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const menuItemStyle: React.CSSProperties = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 10px',
  border: 'none',
  borderRadius: '6px',
  backgroundColor: 'transparent',
  color: '#0f172a',
  fontSize: '0.82rem',
  fontWeight: 600,
  cursor: 'pointer',
};
