import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { formatCurrency, formatDate } from './format';
import { showAlert } from './alerts';

export async function generateAndShareReceiptPDF(payment, landlordName = 'RentRoost Landlord') {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Helvetica, Arial, sans-serif; color: #0B1F3A; padding: 32px; }
        .header { background: #0B1F3A; color: #FFFFFF; padding: 24px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; }
        .brand { font-size: 26px; font-weight: bold; }
        .brand span { color: #10B981; }
        .badge { background: #10B981; color: #FFFFFF; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
        .section { margin-top: 24px; border: 1px solid #E2E8F0; border-radius: 10px; padding: 20px; }
        .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #F1F5F9; font-size: 14px; }
        .row:last-child { border-bottom: none; }
        .label { color: #64748B; }
        .value { font-weight: 600; color: #0B1F3A; }
        .total { background: #EBF0F7; padding: 14px; border-radius: 8px; margin-top: 16px; display: flex; justify-content: space-between; font-size: 18px; font-weight: bold; }
        .footer { margin-top: 32px; text-align: center; color: #94A3B8; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="brand">Rent<span>Roost</span></div>
          <div style="font-size:12px; opacity:0.8; margin-top:4px;">Official Rent Payment Receipt</div>
        </div>
        <div class="badge">${(payment.status || 'paid').toUpperCase()}</div>
      </div>

      <div class="section">
        <div class="row"><span class="label">Receipt Number</span><span class="value">${payment.receiptNumber || payment.id}</span></div>
        <div class="row"><span class="label">Payment Date</span><span class="value">${formatDate(payment.paidDate || payment.createdAt)}</span></div>
        <div class="row"><span class="label">Rent Month</span><span class="value">${payment.month || '—'}</span></div>
        <div class="row"><span class="label">Payment Mode</span><span class="value">${payment.paymentMethod || 'UPI / Bank Transfer'}</span></div>
      </div>

      <div class="section">
        <div class="row"><span class="label">Tenant Name</span><span class="value">${payment.tenantName || '—'}</span></div>
        <div class="row"><span class="label">Property</span><span class="value">${payment.propertyName || '—'}</span></div>
        <div class="row"><span class="label">Flat Number</span><span class="value">${payment.flatNumber || '—'}</span></div>
        <div class="row"><span class="label">Received By</span><span class="value">${landlordName}</span></div>
      </div>

      <div class="section">
        <div class="row"><span class="label">Monthly Rent Due</span><span class="value">${formatCurrency(payment.totalDue || payment.amountPaid)}</span></div>
        <div class="row"><span class="label">Amount Paid</span><span class="value" style="color:#059669;">${formatCurrency(payment.amountPaid)}</span></div>
        <div class="row"><span class="label">Balance Remaining</span><span class="value">${formatCurrency(Math.max(0, (payment.totalDue || 0) - (payment.amountPaid || 0)))}</span></div>
        <div class="total"><span>Total Received</span><span style="color:#059669;">${formatCurrency(payment.amountPaid)}</span></div>
      </div>

      ${payment.notes ? `<div class="section"><strong>Notes:</strong><p style="margin:6px 0 0; color:#475569;">${payment.notes}</p></div>` : ''}

      <div class="footer">
        Generated digitally by RentRoost Property Management. This is a computer-generated receipt and requires no physical signature.
      </div>
    </body>
    </html>
  `;

  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Share Receipt ${payment.receiptNumber || ''}`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    showAlert('Receipt Generated', `Saved to: ${uri}`);
  }
  return uri;
}

export async function exportReportPDF({ title, summaryRows, tableHeaders, tableRows }) {
  const summaryHtml = summaryRows
    .map(
      (r) => `<div class="card"><div class="lbl">${r.label}</div><div class="val">${r.value}</div></div>`
    )
    .join('');

  const thHtml = tableHeaders.map((h) => `<th>${h}</th>`).join('');
  const trHtml = tableRows
    .map(
      (row) => `<tr>${row.map((cell) => `<td>${cell ?? ''}</td>`).join('')}</tr>`
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Helvetica, Arial, sans-serif; color: #0B1F3A; padding: 24px; }
        h1 { margin: 0; color: #0B1F3A; }
        .sub { color: #64748B; font-size: 12px; margin-bottom: 20px; }
        .grid { display: flex; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
        .card { flex: 1; min-width: 140px; background: #F4F7FB; border-left: 4px solid #10B981; padding: 12px; border-radius: 6px; }
        .lbl { font-size: 11px; color: #64748B; text-transform: uppercase; }
        .val { font-size: 18px; font-weight: bold; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th { background: #0B1F3A; color: #FFFFFF; padding: 10px 8px; text-align: left; }
        td { border-bottom: 1px solid #E2E8F0; padding: 8px; }
        tr:nth-child(even) { background: #F8FAFC; }
      </style>
    </head>
    <body>
      <h1>RentRoost — ${title}</h1>
      <div class="sub">Generated on ${formatDate(new Date())}</div>
      <div class="grid">${summaryHtml}</div>
      <table>
        <thead><tr>${thHtml}</tr></thead>
        <tbody>${trHtml}</tbody>
      </table>
    </body>
    </html>
  `;

  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: title,
      UTI: 'com.adobe.pdf',
    });
  }
  return uri;
}

export async function exportCSV({ filename, headers, rows }) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  if (Platform.OS === 'web') {
    showAlert('CSV Ready', `Prepared ${rows.length} rows for ${filename}.`);
    return csv;
  }

  const fileUri = `${FileSystem.documentDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(fileUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: `Export ${filename}`,
    });
  }
  return fileUri;
}
