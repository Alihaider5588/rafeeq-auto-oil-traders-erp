import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, ScanBarcode, X } from 'lucide-react';
import api from '../services/api';
import type { Product } from '../types';
import './ProductScanner.css';

export function useScannerEnabled() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    let active = true;
    api.get('/settings').then(({ data }) => {
      if (active) setEnabled(data.settings?.enableBarcodeScanner !== false);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return enabled;
}

type Props = {
  label: string;
  value?: string;
  onChange?: (value: string) => void;
  onProduct?: (product: Product) => void;
  products?: Product[];
  action?: string;
  onBusy?: (busy: boolean) => void;
};

export function ProductScanner({ label, value, onChange, onProduct, products, onBusy, action = 'Add' }: Props) {
  const [text, setText] = useState('');
  const [camera, setCamera] = useState(false);
  const [status, setStatus] = useState({ error: false, message: '' });
  const input = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const pending = useRef(0);
  const queue = useRef(Promise.resolve());
  const latest = useRef({ onProduct, onChange });
  latest.current = { onProduct, onChange };
  const fail = (message: string) => setStatus({ error: true, message });
  const submit = (raw: string) => {
    setCamera(false);
    const code = raw.trim();
    if (!code || code.length > 512 || /[\x00-\x1f\x7f]/.test(code)) {
      fail('Invalid code · درست کوڈ درج کریں');
      return;
    }
    if (latest.current.onChange) {
      latest.current.onChange(code);
      setStatus({ error: false, message: '' });
      return;
    }
    setText('');
    input.current?.focus();
    setStatus({ error: false, message: 'Checking…' });
    // Keep rapid USB scans in order and use the latest basket after each addition.
    pending.current++;
    onBusy?.(true);
    queue.current = queue.current.then(async () => {
      if (!input.current) return;
      let matches: Product[];
      try {
        const response = await api.get('/products', { params: { scan: code, limit: 2 } });
        matches = response.data.data;
      } catch (err: any) {
        if (err.response) throw err;
        matches = (products || []).filter(p => [p.sku, p.barcode, p.qrCode].includes(code));
        if (!matches.length) return fail('Offline · کوڈ دستیاب نہیں');
      }
      if (!input.current) return;
      if (!matches.length) return fail('Not found · پروڈکٹ نہیں ملی');
      if (matches.length !== 1 || ![matches[0].sku, matches[0].barcode, matches[0].qrCode].includes(code)) {
        return fail('Check code · کوڈ چیک کریں');
      }
      const product = matches[0];
      if (product.isActive === false && action === 'Add') return fail('Inactive product · غیر فعال پروڈکٹ');
      latest.current.onProduct?.(product);
      setStatus({ error: false, message: '✓ ' + product.name });
      await new Promise(resolve => setTimeout(resolve, 20));
    }).catch(() => fail('Scan failed · دوبارہ کوشش کریں')).finally(() => {
      if (--pending.current === 0) onBusy?.(false);
    });
  };
  const handleCode = useRef(submit);
  handleCode.current = submit;

  useEffect(() => {
    if (!camera || !video.current) return;
    const preview = video.current;
    let closed = false;
    let stream: MediaStream | undefined;
    let stop: (() => void) | undefined;
    const close = () => {
      closed = true;
      stop?.();
      stream?.getTracks().forEach(track => track.stop());
      preview.srcObject = null;
    };
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (closed) return close();
      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      if (closed) return;
      const controls = await new BrowserMultiFormatReader().decodeFromStream(stream, preview, result => {
        if (!closed && result) {
          closed = true;
          handleCode.current(result.getText());
        }
      });
      stop = () => controls.stop();
      if (closed) close();
    };
    start().catch(() => {
      if (!closed) {
        setCamera(false);
        fail(window.isSecureContext ? 'Allow camera access or choose an image · کیمرا دستیاب نہیں' : 'Camera needs HTTPS or localhost · تصویر منتخب کریں');
      }
      close();
    });
    return close;
  }, [camera]);

  return (
    <div className="pos-scan">
      <label>
        <span>{label}</span>
        <input ref={input} className="form-control" autoComplete="off" spellCheck={false}
          placeholder={onChange ? 'Scan or enter code' : 'Barcode / QR / SKU'}
          value={value ?? text}
          onChange={e => { (onChange ?? setText)(e.target.value); setStatus({ error: false, message: '' }); }}
          onKeyDown={e => {
            if (e.key === 'Enter' || (e.key === 'Tab' && !onChange && e.currentTarget.value)) {
              e.preventDefault();
              e.stopPropagation();
              if (e.currentTarget.value) submit(e.currentTarget.value);
            }
          }} />
      </label>
      <div className="pos-scan-actions">
        {!onChange && <button type="button" disabled={!text.trim()} onClick={() => submit(text)}><ScanBarcode size={16} /> {action}</button>}
        <button type="button" aria-label={label + ' camera'} onClick={() => { setStatus({error:false,message:''}); setCamera(!camera); }}>
          {camera ? <X size={16} /> : <Camera size={16} />} {camera ? 'Close' : 'Scan'}
        </button>
        <button type="button" aria-label={label + ' image'} title="Scan from image" onClick={() => file.current?.click()}><ImagePlus size={16} /></button>
        <input hidden ref={file} type="file" accept="image/*" onChange={async e => {
          const image = e.target.files?.[0];
          e.target.value = '';
          if (!image) return;
          setCamera(false);
          const url = URL.createObjectURL(image);
          try {
            const { BrowserMultiFormatReader } = await import('@zxing/browser');
            const result = await new BrowserMultiFormatReader().decodeFromImageUrl(url);
            if (input.current) handleCode.current(result.getText());
          } catch { fail('No clear code · واضح تصویر منتخب کریں'); }
          finally { URL.revokeObjectURL(url); }
        }} />
      </div>
      {camera && <video ref={video} muted autoPlay playsInline aria-label="Scanner preview" />}
      {status.message && <small role="status" style={{ color: status.error ? '#b91c1c' : '#047857' }}>{status.message}</small>}
    </div>
  );
}
