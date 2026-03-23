/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import './index.css';

console.log('Bill Generator Script Loading...');

const billItems = document.getElementById('bill-items') as HTMLTableSectionElement;
const addRowBtn = document.getElementById('add-row-btn') as HTMLButtonElement;
const printBtn = document.getElementById('print-btn') as HTMLButtonElement;
const resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
const grossTotalEl = document.getElementById('gross-total') as HTMLSpanElement;
const totalGstEl = document.getElementById('total-gst') as HTMLSpanElement;
const netPayEl = document.getElementById('net-pay') as HTMLSpanElement;
const amountInWordsEl = document.getElementById('amount-in-words') as HTMLDivElement;
const companyNameInput = document.getElementById('company-name') as HTMLInputElement;
const billDateInput = document.getElementById('bill-date') as HTMLInputElement;
const billContainer = document.getElementById('bill-container') as HTMLDivElement;

if (!billItems || !addRowBtn || !printBtn || !resetBtn || !billContainer) {
  console.error('Required elements not found in DOM');
} else {
  console.log('All required elements found');
}

// Set default date to today
const today = new Date().toISOString().split('T')[0];
if (billDateInput) billDateInput.value = today;

function createRow() {
  const tr = document.createElement('tr');
  tr.className = 'border-b border-black row-hover';
  tr.innerHTML = `
    <td class="border-r border-black"><input type="text" class="bill-input hsn-id" placeholder="HSN"></td>
    <td class="border-r border-black"><input type="text" class="bill-input bill-input-left product-name" placeholder="Product Name"></td>
    <td class="border-r border-black">
      <div class="flex items-center justify-center px-1">
        <span class="text-[10px] mr-0.5">₹</span>
        <input type="number" class="bill-input mrp !w-auto flex-1" step="0.01" placeholder="0.00">
      </div>
    </td>
    <td class="border-r border-black"><input type="number" class="bill-input discount-pct" step="0.1" placeholder="0"></td>
    <td class="border-r border-black"><input type="number" class="bill-input qty" placeholder="0"></td>
    <td class="border-r border-black"><input type="number" class="bill-input gst-pct" step="0.1" placeholder="0"></td>
    <td class="text-center font-bold net-amount">₹0.00</td>
    <td class="text-center print:hidden">
      <button class="delete-btn" title="Remove row">×</button>
    </td>
  `;

  const inputs = tr.querySelectorAll('input');
  inputs.forEach(input => {
    input.addEventListener('input', calculateTotals);
  });

  const deleteBtn = tr.querySelector('.delete-btn') as HTMLButtonElement;
  deleteBtn.addEventListener('click', () => {
    tr.remove();
    calculateTotals();
  });

  billItems.appendChild(tr);
}

function calculateTotals() {
  let grossTotal = 0;
  let totalGst = 0;
  let netPay = 0;

  const rows = billItems.querySelectorAll('tr');
  rows.forEach(row => {
    const mrp = parseFloat((row.querySelector('.mrp') as HTMLInputElement).value) || 0;
    const discountPct = parseFloat((row.querySelector('.discount-pct') as HTMLInputElement).value) || 0;
    const qty = parseFloat((row.querySelector('.qty') as HTMLInputElement).value) || 0;
    const gstPct = parseFloat((row.querySelector('.gst-pct') as HTMLInputElement).value) || 0;
    const netAmountEl = row.querySelector('.net-amount') as HTMLTableCellElement;

    const discountAmount = (mrp * qty * discountPct) / 100;
    const taxableValue = (mrp * qty) - discountAmount;
    const gstAmount = (taxableValue * gstPct) / 100;
    const rowNetAmount = taxableValue + gstAmount;

    netAmountEl.textContent = `₹${rowNetAmount.toFixed(2)}`;

    grossTotal += taxableValue;
    totalGst += gstAmount;
    netPay += rowNetAmount;
  });

  grossTotalEl.textContent = `₹${grossTotal.toFixed(2)}`;
  totalGstEl.textContent = `₹${totalGst.toFixed(2)}`;
  netPayEl.textContent = `₹${Math.round(netPay).toFixed(2)}`;

  const words = numberToWords(Math.round(netPay));
  amountInWordsEl.textContent = words ? `Rupees ${words} Only` : '';
}

function numberToWords(num: number): string {
  if (num === 0) return 'Zero';
  const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
  const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  const n = ('000000000' + num).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return ''; 
  let str = '';
  str += (Number(n[1]) != 0) ? (a[Number(n[1])] || b[Number(n[1][0])] + ' ' + a[Number(n[1][1])]) + 'crore ' : '';
  str += (Number(n[2]) != 0) ? (a[Number(n[2])] || b[Number(n[2][0])] + ' ' + a[Number(n[2][1])]) + 'lakh ' : '';
  str += (Number(n[3]) != 0) ? (a[Number(n[3])] || b[Number(n[3][0])] + ' ' + a[Number(n[3][1])]) + 'thousand ' : '';
  str += (Number(n[4]) != 0) ? (a[Number(n[4])] || b[Number(n[4][0])] + ' ' + a[Number(n[4][1])]) + 'hundred ' : '';
  str += (Number(n[5]) != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[Number(n[5][0])] + ' ' + a[Number(n[5][1])]) : '';
  return str.trim();
}

if (addRowBtn) addRowBtn.addEventListener('click', createRow);

if (printBtn) {
  printBtn.addEventListener('click', async () => {
    console.log('Generating PDF...');
    
    // Change button text to show loading
    const originalText = printBtn.innerHTML;
    printBtn.innerHTML = 'Generating PDF...';
    printBtn.disabled = true;

    try {
      // Temporarily hide elements that shouldn't be in the PDF
      const printHiddenElements = document.querySelectorAll('.print\\:hidden');
      printHiddenElements.forEach(el => (el as HTMLElement).style.display = 'none');

      // Fix for html2canvas not picking up input values
      const inputs = billContainer.querySelectorAll('input, textarea');
      const tempSpans: { input: HTMLElement, span: HTMLElement }[] = [];

      inputs.forEach(input => {
        const el = input as HTMLInputElement | HTMLTextAreaElement;
        const span = document.createElement('span');
        
        // Copy relevant styles
        const style = window.getComputedStyle(el);
        span.style.display = 'inline-block';
        span.style.width = style.width;
        span.style.height = style.height;
        span.style.fontSize = style.fontSize;
        span.style.fontFamily = style.fontFamily;
        span.style.fontWeight = style.fontWeight;
        span.style.textAlign = style.textAlign;
        span.style.padding = style.padding;
        span.style.lineHeight = style.lineHeight;
        span.style.color = '#000000'; // Force black for PDF
        span.style.whiteSpace = 'pre-wrap';
        span.style.wordBreak = 'break-word';
        
        span.textContent = el.value || ' ';
        
        // Hide input and insert span
        el.style.display = 'none';
        el.parentElement?.insertBefore(span, el);
        
        tempSpans.push({ input: el, span });
      });

      // Use html2canvas to capture the bill container
      const canvas = await html2canvas(billContainer, {
        scale: 2, // Higher scale for better quality
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      // Restore inputs and remove spans
      tempSpans.forEach(({ input, span }) => {
        input.style.display = '';
        span.remove();
      });

      // Restore hidden elements
      printHiddenElements.forEach(el => (el as HTMLElement).style.display = '');

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      
      const fileName = `Bill_${(document.getElementById('bill-no') as HTMLInputElement).value || 'Medical'}.pdf`;
      pdf.save(fileName);

      console.log('PDF generated successfully');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      printBtn.innerHTML = originalText;
      printBtn.disabled = false;
    }
  });
}

if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    console.log('Reset button clicked');
    billItems.innerHTML = '';
    const inputs = document.querySelectorAll('input, textarea');
    inputs.forEach(input => {
      if (input.id !== 'bill-date') {
        (input as HTMLInputElement).value = '';
      }
    });
    calculateTotals();
  });
}

// Add initial rows
if (billItems) {
  createRow();
  createRow();
}
