import { jsPDF } from 'jspdf';

export interface ReceiptData {
  paymentId?: string;
  candidateName: string;
  candidatePhone?: string;
  roomNumber?: string;
  bedNumber?: string;
  hostelName?: string;
  amount?: number;
  discount?: number;
  finalAmount: number;
  paidDate?: string;
  dueDate: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  status?: string;
}

export function generateReceiptPdf(data: ReceiptData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const primaryColor: [number, number, number] = [79, 70, 229]; // #4f46e5
  const darkTextColor: [number, number, number] = [15, 23, 42]; // #0f172a
  const mutedTextColor: [number, number, number] = [100, 116, 139]; // #64748b
  const successColor: [number, number, number] = [5, 150, 105]; // #059669
  const lightBgColor: [number, number, number] = [248, 250, 252]; // #f8fafc

  const receiptNo = data.paymentId
    ? `REC-${data.paymentId.substring(0, 8).toUpperCase()}`
    : `REC-${Date.now().toString().slice(-6)}`;

  const paidDateFormatted = data.paidDate
    ? new Date(data.paidDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });

  const fmtDate = (d: Date) =>
    d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const periodStart = data.billingPeriodStart ? new Date(data.billingPeriodStart) : new Date(data.dueDate);
  const periodEnd = data.billingPeriodEnd
    ? new Date(data.billingPeriodEnd)
    : (() => {
        const d = new Date(periodStart);
        const anchorDay = d.getUTCDate() || d.getDate();
        const nextFirst = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
        const maxDays = new Date(Date.UTC(nextFirst.getUTCFullYear(), nextFirst.getUTCMonth() + 1, 0)).getUTCDate();
        return new Date(Date.UTC(nextFirst.getUTCFullYear(), nextFirst.getUTCMonth(), Math.min(anchorDay, maxDays)));
      })();
  const billingPeriod = `${fmtDate(periodStart)} to ${fmtDate(periodEnd)}`;
  const hostelName = (data.hostelName || 'Hostel Residence').trim();

  // 1. Top Accent Bar
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 8, 'F');

  // 2. Highlighted Hostel Name (Primary Issuer) on Left + Hostelio Brand Pill on Right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text(hostelName.toUpperCase(), 20, 23, { maxWidth: 118 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('Official Accommodation Payment Receipt', 20, 30);

  // Right side: Hostelio Brand Badge + Receipt Title & Reference
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(148, 15, 42, 7.5, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('POWERED BY HOSTELIO', 169, 20, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text('PAYMENT RECEIPT', 190, 29, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`#${receiptNo}`, 190, 35, { align: 'right' });

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.6);
  doc.line(20, 41, 190, 41);

  // 3. Resident & Stay Info Cards
  doc.setFillColor(lightBgColor[0], lightBgColor[1], lightBgColor[2]);
  doc.roundedRect(20, 47, 82, 34, 3, 3, 'F');
  doc.roundedRect(108, 47, 82, 34, 3, 3, 'F');

  // Left card: Issued To
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('ISSUED TO (RESIDENT)', 25, 54);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text(data.candidateName || 'Valued Resident', 25, 62, { maxWidth: 72 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  if (data.candidatePhone) {
    doc.text(`Phone: ${data.candidatePhone}`, 25, 69);
  }
  const roomInfo = (data.roomNumber || data.bedNumber)
    ? `Room ${data.roomNumber || 'N/A'}  •  Bed ${data.bedNumber || 'N/A'}`
    : 'Accommodation Stay';
  doc.text(roomInfo, 25, 75);

  // Right card: Hostel & Billing Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('PROPERTY & BILLING INFO', 113, 54);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(hostelName, 113, 62, { maxWidth: 72 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text(`Paid Date: ${paidDateFormatted}`, 113, 69);
  doc.setFontSize(8.5);
  doc.text(`Stay Period: ${billingPeriod}`, 113, 75, { maxWidth: 74 });

  // 4. Line Items Table
  const tableStartY = 90;
  doc.setFillColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.roundedRect(20, tableStartY, 170, 10, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('DESCRIPTION', 26, tableStartY + 6.5);
  doc.text('PERIOD', 112, tableStartY + 6.5);
  doc.text('AMOUNT', 184, tableStartY + 6.5, { align: 'right' });

  const rowY = tableStartY + 19;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text('Hostel Accommodation & Mess / Amenities', 26, rowY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text(`${hostelName} — ${roomInfo}`, 26, rowY + 5);
  doc.setFontSize(8.5);
  doc.text(billingPeriod, 112, rowY, { maxWidth: 42 });

  const baseAmount = Number(data.amount || data.finalAmount || 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text(`Rs. ${baseAmount.toFixed(2)}`, 184, rowY, { align: 'right' });

  let nextY = rowY + 13;

  const discountAmount = Number(data.discount || 0);
  if (discountAmount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(successColor[0], successColor[1], successColor[2]);
    doc.text('Discount / Credit Applied', 26, nextY);
    doc.text(`-Rs. ${discountAmount.toFixed(2)}`, 184, nextY, { align: 'right' });
    nextY += 10;
  }

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(20, nextY, 190, nextY);
  nextY += 8;

  // 5. Round "PAID" Seal Stamp (Left) + Summary Totals Box (Right)
  const summaryBoxY = nextY;

  // Round Seal Stamp centered at (52, summaryBoxY + 17)
  const sealX = 52;
  const sealY = summaryBoxY + 17;
  doc.setDrawColor(successColor[0], successColor[1], successColor[2]);
  doc.setLineWidth(1.2);
  doc.circle(sealX, sealY, 17, 'S');
  doc.setLineWidth(0.4);
  doc.circle(sealX, sealY, 14.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(successColor[0], successColor[1], successColor[2]);
  doc.text('OFFICIALLY VERIFIED', sealX, sealY - 8.5, { align: 'center', angle: 12 });

  doc.setFontSize(15);
  doc.text('PAID', sealX, sealY + 2, { align: 'center', angle: 12 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(paidDateFormatted, sealX, sealY + 9, { align: 'center', angle: 12 });

  // Summary Totals Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(108, summaryBoxY, 82, 32, 3, 3, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('Subtotal:', 115, summaryBoxY + 9);
  doc.text(`Rs. ${baseAmount.toFixed(2)}`, 184, summaryBoxY + 9, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Status:', 115, summaryBoxY + 16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(successColor[0], successColor[1], successColor[2]);
  doc.text('PAID & CONFIRMED', 184, summaryBoxY + 16, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('Total Paid:', 115, summaryBoxY + 26);
  doc.setFontSize(13.5);
  doc.text(`Rs. ${Number(data.finalAmount).toFixed(2)}`, 184, summaryBoxY + 26, { align: 'right' });

  // 6. Certification Box
  const stampY = summaryBoxY + 42;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(20, stampY, 170, 22, 3, 3, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`CERTIFIED ELECTRONIC RECEIPT — ${hostelName.toUpperCase()}`, 26, stampY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text(`Receipt Reference: #${receiptNo}  •  Issued on ${paidDateFormatted}`, 26, stampY + 15);

  // 7. Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Issued by ${hostelName}. Powered by Hostelio.`, 105, 276, { align: 'center' });

  return doc;
}

export function downloadReceiptPdf(data: ReceiptData): string {
  const doc = generateReceiptPdf(data);
  const receiptNo = data.paymentId
    ? `REC-${data.paymentId.substring(0, 8).toUpperCase()}`
    : `REC-${Date.now().toString().slice(-6)}`;

  const filename = `Receipt_${receiptNo}_${(data.candidateName || 'Resident').replace(/\s+/g, '_')}.pdf`;
  doc.save(filename);
  return filename;
}
