import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';

interface DateInputDMYProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
  required?: boolean;
  title?: string;
  placeholder?: string;
  id?: string;
  name?: string;
  min?: string;
  max?: string;
}

function formatDateInputDisplay(val: string, placeholder = 'DD-MM-YYYY'): string {
  if (!val) return placeholder;
  const datePart = val.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return val;
  const [y, m, d] = parts;
  if (!y || !m || !d) return placeholder;
  return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
}

export const DateInputDMY: React.FC<DateInputDMYProps> = ({
  value,
  onChange,
  className = 'form-control',
  style,
  disabled,
  required,
  title,
  placeholder = 'DD-MM-YYYY',
  id,
  name,
  min,
  max,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    if (disabled) return;
    const el = inputRef.current;
    if (!el) return;
    try {
      if (typeof (el as any).showPicker === 'function') {
        (el as any).showPicker();
      } else {
        el.focus();
        el.click();
      }
    } catch {
      el.focus();
      el.click();
    }
  };

  return (
    <div
      className={className}
      onClick={openPicker}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPicker();
        }
      }}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        userSelect: 'none',
        backgroundColor: disabled ? '#f1f5f9' : '#ffffff',
        paddingRight: '10px',
        minWidth: '132px',
        boxSizing: 'border-box',
        ...style,
      }}
      title={title || 'Select date (DD-MM-YYYY)'}
    >
      <span
        style={{
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          color: value ? '#0f172a' : '#94a3b8',
          fontSize: 'inherit',
          fontWeight: 'inherit',
          lineHeight: 1.2,
        }}
      >
        {formatDateInputDisplay(value, placeholder)}
      </span>
      <Calendar size={14} color="#475569" style={{ flexShrink: 0 }} />
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        required={required}
        tabIndex={-1}
        aria-label={title || 'Date picker'}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0,
          cursor: disabled ? 'not-allowed' : 'pointer',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
