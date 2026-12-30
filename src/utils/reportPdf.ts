import { PDFDocument } from 'pdf-lib';

// Browser text shaping keeps the rupee sign and Devanagari ligatures intact.
export async function reportPdf(title: string, rows: string[][], note: string) {
  await document.fonts.ready;
  const doc = await PDFDocument.create();
  doc.setTitle('SA Services • ' + title);
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const context = canvas.getContext('2d');
  if (!context) throw Error('Canvas unavailable');
  const ctx = context;
  ctx.scale(2,2);
  const draw = (text: string, x: number, y: number, size = 13, bold = false, color = '#182c23') => {
    ctx.fillStyle = color;
    ctx.font = (bold ? '600 ' : '400 ') + size + 'px Inter, sans-serif';
    ctx.fillText(text, x, y, 540);
  };
  const lines = (text:string, width:number) => {
    ctx.font = '600 13px Inter, sans-serif';
    const out = [''];
    for (const word of text.split(' ')) {
      const i = out.length - 1;
      const next = (out[i] + ' ' + word).trim();
      if (out[i] && ctx.measureText(next).width > width) out.push(word);
      else out[i] = next;
    }
    return out;
  };
  let top = 0;
  function header() {
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,620,877);
    ctx.fillStyle = '#142e23';
    ctx.fillRect(0,0,620,134);
    draw('SA SERVICES',38,43,17,true,'#8cebb8');
    draw(new Date().toLocaleDateString('en-IN'),475,43,12,false,'#ffffff');
    draw(title,38,97,26,true,'#ffffff');
    top = 158;
  }
  async function finish() {
    lines(note,480).forEach((line,i) => draw(line,38,801+17*i,11,false,'#406353'));
    draw('SA Services   /   ' + (doc.getPageCount()+1),38,853,11,true);
    const jpg = await doc.embedJpg(canvas.toDataURL('image/jpeg',.93));
    doc.addPage([620,877]).drawImage(jpg,{x:0,y:0,width:620,height:877});
  }
  header();
  for (const [i, [label,value]] of rows.entries()) {
    const left = lines(label,300);
    const right = lines(value,180);
    const height = Math.max(left.length,right.length)*19+24;
    if (top + height > 775) { await finish(); header(); }
    ctx.fillStyle = i === 0 ? '#c8f3db' : i%2 ? '#f3f8f5' : '#ffffff';
    ctx.fillRect(32,top,556,height);
    left.forEach((s,j) => draw(s,46,top+26+j*19,13,i===0));
    ctx.textAlign = 'right';
    right.forEach((s,j) => draw(s,574,top+26+j*19,13,true));
    ctx.textAlign = 'left';
    top += height;
  }
  await finish();
  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], {type:'application/pdf'});
}
