// Generate a labelled demonstration PDF, not an official payroll statement.
export function makePayslipPDF(month,p){
  const safe=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'?').replace(/([\\()])/g,'\\$1');
  const money=v=>'INR '+Number(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const gross=Number(p.basic)+Number(p.housing)+Number(p.other),net=gross-Number(p.deductions);
  let content='0.07 0.10 0.11 rg 0 698 595 144 re f\n';
  const add=(x,y,size,v,font='F1',color='0.10 0.14 0.16')=>{content+=color+' rg BT /'+font+' '+size+' Tf 1 0 0 1 '+x+' '+y+' Tm ('+safe(v)+') Tj ET\n'};
  add(40,797,23,'SPICARTS HRMS','F2','1 1 1');add(40,768,12,'PAYSLIP  |  '+month,'F2','0.0 0.8 0.88');
  add(40,724,10,'Demonstration only - not an official payroll document.','F1','1 1 1');
  add(40,665,11,'Employee: '+p.name,'F2');add(40,642,11,'Employee ID: '+p.employeeId);
  const rows=[['Basic salary',p.basic],['Housing allowance',p.housing],['Other allowance',p.other],['Gross earnings',gross],['Deductions',p.deductions]];
  rows.forEach(([k,v],i)=>{const y=590-i*43;add(40,y,11,k);add(365,y,11,money(v),'F2');content+='0.85 0.88 0.89 RG 40 '+(y-13)+' m 555 '+(y-13)+' l S\n'});
  content+='0.91 0.97 0.96 rg 40 325 515 47 re f\n';add(55,344,13,'NET SALARY','F2');add(365,344,13,money(net),'F2');
  add(40,270,10,'Generated from the HRMS design preview.');add(40,252,10,'This is sample data and is not evidence of payment.');
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>','<< /Length '+content.length+' >>\nstream\n'+content+'endstream'];
  let pdf='%PDF-1.4\n',offsets=[0];objs.forEach((v,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+v+'\nendobj\n'});const xref=pdf.length;
  pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return pdf;
}
