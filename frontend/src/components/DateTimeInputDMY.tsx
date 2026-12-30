import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';

interface DateTimeInputDMYProps {
  value: string; // YYYY-MM-DDTHH:mm
  onChange: (value: string) => void;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
  required?: boolean;
}

function formatDisplayDMY(val: string): string {
  if (!val) return 'DD-MM-YYYY --:--';
  const [datePart, timePart] = val.split('T');
  if (!datePart) return 'DD-MM-YYYY --:--';
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return val;
  if (!timePart) return `${d}-${m}-${y}`;
  const [hhRaw, mmRaw] = timePart.split(':');
  const hh = parseInt(hhRaw || '0', 10);
  const mm = (mmRaw || '00').slice(0, 2);
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = String(hh % 12 === 0 ? 12 : hh % 12).padStart(2, '0');
  return `${d}-${m}-${y} ${h12}:${mm} ${ampm}`;
}

export const DateTimeInputDMY: React.FC<DateTimeInputDMYProps> = ({
  value,
  onChange,
  className = 'form-control',
  style,
  disabled,
  required,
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
    }
  };

  return (
    <div
      className={className}
      onClick={openPicker}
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
        ...style,
      }}
      title="Click to change date & time (DD-MM-YYYY)"
    >
      <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: value ? '#0f172a' : '#94a3b8' }}>
        {formatDisplayDMY(value)}
      </span>
      <Calendar size={15} color="#475569" style={{ flexShrink: 0 }} />
      <input
        ref={inputRef}
        type="datetime-local"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        required={required}
        tabIndex={-1}
        aria-label="Date and time picker"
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
