import { jsPDF } from 'jspdf';
import { PIANO_MAP, WHITE_MIDIS } from './pianoData';

const SVG_NS = 'http://www.w3.org/2000/svg';

function buildCleanSvgData(svgEl: SVGSVGElement | null): {
  svgStr: string;
  width: number;
  height: number;
} | null {
  if (!svgEl) return null;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', SVG_NS);

  const vb = svgEl.getAttribute('viewBox');
  let x = 0;
  let y = 0;
  let w = 860;
  let h = 500;
  if (vb) {
    const parts = vb.split(/\s+/).map(Number);
    if (parts.length === 4) [x, y, w, h] = parts;
  }
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));

  const bg = document.createElementNS(SVG_NS, 'rect');
  bg.setAttribute('x', String(x));
  bg.setAttribute('y', String(y));
  bg.setAttribute('width', String(w));
  bg.setAttribute('height', String(h));
  bg.setAttribute('fill', '#ffffff');
  clone.insertBefore(bg, clone.firstChild);

  return {
    svgStr: new XMLSerializer().serializeToString(clone),
    width: w,
    height: h,
  };
}

function svgToPngDataUrl(
  svgEl: SVGSVGElement | null,
  scale = 2.5,
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const data = buildCleanSvgData(svgEl);
    if (!data) {
      reject(new Error('No hay partitura renderizada.'));
      return;
    }
    const blob = new Blob([data.svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(data.width * scale);
      canvas.height = Math.round(data.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo inicializar el lienzo.'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      resolve({
        dataUrl: canvas.toDataURL('image/png'),
        width: data.width,
        height: data.height,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo convertir el SVG a imagen.'));
    };
    img.src = url;
  });
}

export function exportScoreSvg(
  svgEl: SVGSVGElement | null,
  fileBase: string,
): boolean {
  const data = buildCleanSvgData(svgEl);
  if (!data) return false;
  const blob = new Blob([data.svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileBase}_piano_infantil.svg`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

export async function exportScorePng(
  svgEl: SVGSVGElement | null,
  fileBase: string,
): Promise<void> {
  const { dataUrl } = await svgToPngDataUrl(svgEl, 2.5);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${fileBase}_piano_infantil.png`;
  a.click();
}

export async function exportScorePdf(params: {
  svgEl: SVGSVGElement | null;
  fileBase: string;
  title: string;
  subtitle: string;
}): Promise<void> {
  const { svgEl, fileBase, title, subtitle } = params;
  const { dataUrl, width, height } = await svgToPngDataUrl(svgEl, 2.5);

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 12;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(15, 23, 42);
  pdf.text(title, margin, 18);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(100, 116, 139);
  pdf.text(subtitle, margin, 24);

  const legendY = 31;
  const stepX = (pageW - margin * 2) / WHITE_MIDIS.length;
  pdf.setFontSize(7.5);

  WHITE_MIDIS.forEach((midi, idx) => {
    const info = PIANO_MAP[midi];
    const cx = margin + idx * stepX + stepX / 2;
    pdf.setFillColor(info.color);
    if (info.shape === 'circle') {
      pdf.circle(cx, legendY, 2.2, 'F');
    } else {
      pdf.triangle(
        cx,
        legendY - 2.4,
        cx + 2.3,
        legendY + 1.8,
        cx - 2.3,
        legendY + 1.8,
        'F',
      );
    }
    pdf.setTextColor(51, 65, 85);
    pdf.text(info.name, cx, legendY + 5.8, { align: 'center' });
  });

  pdf.setDrawColor(226, 232, 240);
  pdf.line(margin, 39, pageW - margin, 39);

  const availW = pageW - margin * 2;
  const availH = pageH - 46 - margin;
  let imgW = availW;
  let imgH = (height / width) * imgW;
  if (imgH > availH) {
    imgH = availH;
    imgW = (width / height) * imgH;
  }
  const imgX = (pageW - imgW) / 2;
  pdf.addImage(dataUrl, 'PNG', imgX, 43, imgW, imgH);

  pdf.save(`${fileBase}_piano_infantil.pdf`);
}
