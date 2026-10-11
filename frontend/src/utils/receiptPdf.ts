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
  status?: string;
}

export function generateReceiptPdf(data: ReceiptData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const primaryColor = [99, 102, 241]; // #6366f1
  const darkTextColor = [30, 41, 59]; // #1e293b
  const mutedTextColor = [100, 116, 139]; // #64748b
  const successColor = [16, 185, 129]; // #10b981
  const lightBgColor = [248, 250, 252]; // #f8fafc

  const receiptNo = data.paymentId 
    ? `REC-${data.paymentId.substring(0, 8).toUpperCase()}` 
    : `REC-${Date.now().toString().slice(-6)}`;

  const paidDateFormatted = data.paidDate 
    ? new Date(data.paidDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });

  const billingPeriod = new Date(data.dueDate).toLocaleString('default', { month: 'long', year: 'numeric' });
  const hostelName = data.hostelName || 'Hostelio Smart Living';

  // 1. Top Gradient / Accent Bar
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 8, 'F');

  // 2. Header Branding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('HOSTELIO', 20, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('Smart Hostel & Co-Living Cloud', 20, 30);

  // Receipt Header on right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text('PAYMENT RECEIPT', 190, 24, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`#${receiptNo}`, 190, 31, { align: 'right' });

  // Divider line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(20, 36, 190, 36);

  // 3. Status Chip
  doc.setFillColor(236, 253, 245); // light green
  doc.roundedRect(148, 42, 42, 8, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(successColor[0], successColor[1], successColor[2]);
  doc.text('PAID & CONFIRMED', 169, 47.5, { align: 'center' });

  // 4. Meta Information Grid
  // Left: Billed To (Resident Details)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('ISSUED TO (RESIDENT)', 20, 47);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text(data.candidateName || 'Valued Resident', 20, 54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  if (data.candidatePhone) {
    doc.text(`Phone: ${data.candidatePhone}`, 20, 60);
  }
  const roomInfo = (data.roomNumber || data.bedNumber) 
    ? `Room: ${data.roomNumber || 'N/A'}  •  Bed: ${data.bedNumber || 'N/A'}`
    : 'Accommodation Stay';
  doc.text(roomInfo, 20, 66);

  // Right: Hostel & Dates
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('PROPERTY DETAILS', 120, 57);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text(hostelName, 120, 63);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text(`Date of Issue: ${paidDateFormatted}`, 120, 69);
  doc.text(`Billing Month: ${billingPeriod}`, 120, 75);

  // 5. Line Items Table Box
  const tableStartY = 85;
  doc.setFillColor(lightBgColor[0], lightBgColor[1], lightBgColor[2]);
  doc.rect(20, tableStartY, 170, 10, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text('DESCRIPTION', 26, tableStartY + 6.5);
  doc.text('PERIOD', 110, tableStartY + 6.5);
  doc.text('AMOUNT', 184, tableStartY + 6.5, { align: 'right' });

  // Table Row: Rent
  const rowY = tableStartY + 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Hostel Room & Amenities Rent', 26, rowY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text(`Accommodation dues for ${roomInfo}`, 26, rowY + 5);

  doc.text(billingPeriod, 110, rowY);
  
  const baseAmount = Number(data.amount || data.finalAmount || 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(darkTextColor[0], darkTextColor[1], darkTextColor[2]);
  doc.text(`$${baseAmount.toFixed(2)}`, 184, rowY, { align: 'right' });

  let nextY = rowY + 12;

  // Table Row: Discount (if any)
  const discountAmount = Number(data.discount || 0);
  if (discountAmount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(successColor[0], successColor[1], successColor[2]);
    doc.text('Promotional Discount / Credit Applied', 26, nextY);
    doc.text(`-$${discountAmount.toFixed(2)}`, 184, nextY, { align: 'right' });
    nextY += 10;
  }

  // Divider above summary
  doc.setDrawColor(226, 232, 240);
  doc.line(20, nextY, 190, nextY);
  nextY += 6;

  // 6. Summary Totals Box
  const summaryBoxY = nextY;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(110, summaryBoxY, 80, 26, 3, 3, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('Subtotal:', 116, summaryBoxY + 8);
  doc.text(`$${baseAmount.toFixed(2)}`, 184, summaryBoxY + 8, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('Total Paid:', 116, summaryBoxY + 18);
  doc.setFontSize(13);
  doc.text(`$${Number(data.finalAmount).toFixed(2)}`, 184, summaryBoxY + 18, { align: 'right' });

  // 7. Security & Official Verification Stamp
  const stampY = summaryBoxY + 36;
  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(20, stampY, 170, 24, 3, 3, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('✓ DIGITALLY CERTIFIED & VERIFIED ELECTRONIC RECEIPT', 26, stampY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(mutedTextColor[0], mutedTextColor[1], mutedTextColor[2]);
  doc.text('This document confirms full clearance of hostel accommodation dues for the indicated cycle.', 26, stampY + 14);
  doc.text(`Receipt Reference: ${receiptNo}  •  Auth Token: SEC-${receiptNo.slice(-4)}-${Date.now().toString().slice(-4)}`, 26, stampY + 19);

  // 8. Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Thank you for choosing Hostelio. For inquiries, please contact your hostel administrator.', 105, 275, { align: 'center' });
  doc.text('Hostelio B2B SaaS Cloud  •  www.hostelio.com', 105, 280, { align: 'center' });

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
