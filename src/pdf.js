import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { parseLines } from './pdf-lines.js';
GlobalWorkerOptions.workerSrc = workerUrl;
export async function readStatement(file) {
  const document = await getDocument({data:await file.arrayBuffer()}).promise;
  try {
    const lines = [];
    for (let n=1;n<=document.numPages;n++) {
      const page=await document.getPage(n), content=await page.getTextContent();
      const groups=new Map();
      for(const item of content.items) {
        if(!('str' in item))continue;
        const y=Math.round(item.transform[5]/3)*3;
        if(!groups.has(y))groups.set(y,[]);
        groups.get(y).push({x:item.transform[4],str:item.str});
      }
      for(const [,parts] of [...groups].sort((a,b)=>b[0]-a[0]))
        lines.push(parts.sort((a,b)=>a.x-b.x).map(x=>x.str).join(' '));
    }
    return parseLines(lines);
  } finally { await document.destroy(); }
}
