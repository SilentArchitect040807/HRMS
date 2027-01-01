import test from 'node:test';
import assert from 'node:assert/strict';
import { makePayslipPDF } from '../src/features/payroll/payslip-pdf.js';
test('payslip generator returns a labelled PDF with valid cross-reference offset',()=>{
  const pdf=makePayslipPDF('2026-11',{name:'Demo Employee',employeeId:'EMP001',basic:32000,housing:9000,other:4500,deductions:3150});
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.ok(pdf.includes('Demonstration only'));
  assert.match(pdf,/42,350\.00/);
  const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(xref,xref+4),'xref');
});
