import { entryLines, type HistoryEntry } from './history';
const ascii=(s:string)=>s.replace(/[^\x20-\x7e]/g,'-');
const escape=(s:string)=>ascii(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
function wrap(text:string,limit=88):string[]{
 const words=ascii(text).split(/\s+/); const lines:string[]=[];let line='';
 for(const word of words){if(line&&line.length+word.length+1>limit){lines.push(line);line='';}line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;
}
export function reportPdf(entries:HistoryEntry[],completed:number,now=new Date()):Uint8Array{
 const lines=['TRADETWIN AI | PRACTICE REPORT','Generated: '+now.toISOString(),'Source: saved deterministic simulation results. No live market data.','Educational use only. Not investment advice or a verified fraud verdict.','', 'Saved runs: '+entries.length+' | Learning modules completed: '+completed,'',...entries.flatMap(e=>[...entryLines(e).flatMap(s=>wrap(s)),'']), 'VERIFICATION AND LIMITATIONS','Check the intermediary by visiting official resources independently:','SEBI investor portal: https://investor.sebi.gov.in/','SEBI: https://www.sebi.gov.in/','AI explanations are not included in this report and are not evidence of authenticity.','Raw messages, URLs and credentials are not stored in the saved history.'];
 const pages:string[][]=[];for(let i=0;i<lines.length;i+=42)pages.push(lines.slice(i,i+42));
 const objs:string[]=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
 const pageIds:number[]=[];
 pages.forEach((p,i)=>{
   const pid=objs.length+1,cid=pid+1;pageIds.push(pid);
   const body=['0.07 0.27 0.25 rg 0 780 595 62 re f','BT /F2 16 Tf 1 1 1 rg 45 800 Td (TradeTwin AI) Tj ET','BT /F1 9 Tf 0.75 0.9 0.87 rg 45 786 Td (Learning report - hypothetical scenarios) Tj ET',...p.map((line,j)=>`BT /F${j===0&&i===0?'2':'1'} ${j===0&&i===0?12:10} Tf 0.12 0.18 0.23 rg 45 ${750-j*16} Td (${escape(line)}) Tj ET`),`BT /F1 9 Tf 0.35 0.4 0.45 rg 45 35 Td (Page ${i+1} / ${pages.length}) Tj ET`].join('\n');
   objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`,`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
 });
 objs[1]=`<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(id=>id+' 0 R').join(' ')}] >>`;
 let pdf='%PDF-1.4\n';const offsets=[0];
 objs.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});
 const xref=pdf.length;
 pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return new TextEncoder().encode(pdf);
}
export function downloadPdf(entries:HistoryEntry[],completed:number){
 const data=reportPdf(entries,completed);
 const url=URL.createObjectURL(new Blob([data.buffer as ArrayBuffer],{type:'application/pdf'}));
 const a=document.createElement('a');a.href=url;a.download='TradeTwin-AI-Practice-Report.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
