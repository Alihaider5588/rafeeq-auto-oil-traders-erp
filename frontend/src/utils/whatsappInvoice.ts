export function formatPhoneForWhatsApp(phone?: string | null): string {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  if (!digits || digits === '00000000000' || digits.length < 7) return '';
  if (digits.startsWith('0092')) return digits.slice(2);
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  return digits;
}

export function buildWhatsAppInvoiceMessage(sale: any, settings?: any): string {
  const companyName = settings?.companyName || 'Rafiq Auto & Oil Traders';
  const companyPhone = settings?.phone || '';
  const invoiceNumber = sale?.invoiceNumber || '-';
  const dateObj = new Date(sale?.saleDate || sale?.createdAt || Date.now());
  const dateStr = isNaN(dateObj.getTime())
    ? ''
    : dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const customerName = sale?.customer?.shopName || 'Walk-in Customer';
  const channelLabel = sale?.saleType === 'COUNTER' ? 'Shop / Counter' : 'Van Delivery';

  const items: any[] = Array.isArray(sale?.items) ? sale.items : [];
  const itemLines = items.map((item, idx) => {
    const name = item?.product?.name || item?.productName || 'Item';
    const qty = Number(item?.quantity || 0);
    const unit = item?.unitType || item?.unit || item?.product?.unit || 'Pcs';
    const rate = Number(item?.unitPrice ?? item?.rate ?? 0);
    const total = Number(item?.totalPrice ?? item?.total ?? qty * rate);
    return `${idx + 1}. ${name} (${qty} ${unit} x ${rate.toLocaleString()}) = Rs. ${total.toLocaleString()}`;
  });

  const totalAmount = Number(sale?.totalAmount ?? 0);
  const discount = Number(sale?.discount ?? 0);
  const netAmount = Number(sale?.netAmount ?? Math.max(0, totalAmount - discount));
  const receivedAmount = Number(sale?.receivedAmount ?? 0);
  const remainingBalance = Number(sale?.currentOutstanding ?? sale?.remainingBalance ?? Math.max(0, netAmount - receivedAmount));

  const lines: string[] = [
    `*${companyName}*`,
    `Invoice #: *${invoiceNumber}*`,
    dateStr ? `Date: ${dateStr}` : '',
    `Customer: ${customerName}`,
    `Channel: ${channelLabel}`,
    `--------------------------------`,
    ...itemLines,
    `--------------------------------`,
  ].filter(Boolean);

  if (discount > 0) {
    lines.push(`Gross Total: Rs. ${totalAmount.toLocaleString()}`);
    lines.push(`Discount: - Rs. ${discount.toLocaleString()}`);
  }

  lines.push(`*Net Bill: Rs. ${netAmount.toLocaleString()}*`);
  lines.push(`Received: Rs. ${receivedAmount.toLocaleString()}`);
  if (remainingBalance > 0) {
    lines.push(`*Balance Due: Rs. ${remainingBalance.toLocaleString()}*`);
  } else {
    lines.push(`Status: *PAID*`);
  }

  lines.push(`--------------------------------`);
  lines.push(`Thank you for your business!`);
  if (companyPhone) {
    lines.push(`Contact: ${companyPhone}`);
  }

  return lines.join('\n');
}

export function sendInvoiceOnWhatsApp(sale: any, settings?: any): void {
  const text = buildWhatsAppInvoiceMessage(sale, settings);
  const phone = formatPhoneForWhatsApp(sale?.customer?.phone);
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
