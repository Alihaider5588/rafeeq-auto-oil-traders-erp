/**
 * Global date formatter: DD-MM-YYYY (e.g., 29-12-2026)
 * Uses Pakistan Standard Time (Asia/Karachi) when valid.
 */
export function formatDateDMY(input?: string | number | Date | null, fallback = '-'): string {
  if (input === null || input === undefined || input === '') return fallback;
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return fallback;
  const pkt = new Date(d.getTime() + 5 * 60 * 60 * 1000);
  const dd = String(pkt.getUTCDate()).padStart(2, '0');
  const mm = String(pkt.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = pkt.getUTCFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Formats date + time as DD-MM-YYYY hh:mm AM/PM (PKT)
 */
export function formatDateTimeDMY(input?: string | number | Date | null, fallback = '-'): string {
  if (input === null || input === undefined || input === '') return fallback;
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return fallback;
  const datePart = formatDateDMY(d, fallback);
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  });
  return `${datePart} ${timePart}`;
}
