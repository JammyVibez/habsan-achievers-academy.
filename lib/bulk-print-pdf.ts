import type { jsPDF } from 'jspdf';

/** A4 portrait in millimetres, matching the report card template. */
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;

export function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** The logo, loaded once, so every card does not fetch it again. */
export type LogoReplacement = { url: string; dataUrl: string } | null;

/** ~168 DPI on A4: sharp in print, and about a third less work than double size. */
const RENDER_SCALE = 1.75;

/** One hidden frame is reused for every card, so the browser keeps styles and images warm. */
let reusableFrame: HTMLIFrameElement | null = null;

function getHiddenFrame(): HTMLIFrameElement {
  if (reusableFrame && reusableFrame.isConnected) return reusableFrame;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText =
    'position:fixed;left:-10000px;top:0;width:900px;height:1300px;border:0;visibility:hidden;pointer-events:none;';
  document.body.appendChild(frame);
  reusableFrame = frame;
  return frame;
}

/** Fetches the school logo once and turns it into a data URL. */
export async function loadLogoDataUrl(url: string): Promise<LogoReplacement> {
  try {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'force-cache' });
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read the school logo.'));
      reader.readAsDataURL(blob);
    });
    return { url, dataUrl };
  } catch {
    return null;
  }
}

function withInlineLogo(html: string, logo?: LogoReplacement): string {
  if (!logo?.url || !logo.dataUrl) return html;
  return html.split(logo.url).join(logo.dataUrl);
}

/**
 * Draws one report card HTML into the hidden frame at A4 width and turns the
 * `.sheet` element into a canvas. The hidden frame keeps the report styles away
 * from the admin page and gives the browser a fixed A4 width to lay out.
 */
async function renderReportCardCanvas(html: string, logo?: LogoReplacement): Promise<HTMLCanvasElement> {
  // Loaded on demand so the admin page stays light until a PDF is requested.
  const html2canvas = (await import('html2canvas')).default;
  const frame = getHiddenFrame();

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    frame.addEventListener('load', done, { once: true });
    frame.srcdoc = withInlineLogo(html, logo);
    setTimeout(done, 8000);
  });

  // Read the document after the load: srcdoc replaces the old document object.
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Could not prepare the report card page.');

  // Print layout: no buttons, no page margins, no drop shadow.
  const printStyle = doc.createElement('style');
  printStyle.textContent =
    '.actions{display:none!important}html,body{margin:0!important;padding:0!important;background:#ffffff!important}' +
    '.sheet{margin:0!important;box-shadow:none!important;width:210mm!important;min-height:297mm!important}';
  doc.head.appendChild(printStyle);

  const images = Array.from(doc.images);
  await Promise.all(
    images.map((image) =>
      image.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            image.addEventListener('load', () => resolve(), { once: true });
            image.addEventListener('error', () => resolve(), { once: true });
            setTimeout(resolve, 4000);
          }),
    ),
  );

  const sheet = doc.querySelector('.sheet') as HTMLElement | null;
  if (!sheet) throw new Error('The report card page was empty.');

  const canvas = await html2canvas(sheet, {
    scale: RENDER_SCALE,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    windowWidth: 900,
    windowHeight: 1300,
  });

  if (!canvas.width || !canvas.height) {
    throw new Error('The report card image was empty.');
  }
  return canvas;
}

/** Fits one A4-proportioned image on the current PDF page, keeping the page count at one. */
function addCanvasPage(pdf: jsPDF, canvas: HTMLCanvasElement): void {
  const image = canvas.toDataURL('image/jpeg', 0.9);
  const ratio = canvas.height / canvas.width;
  const pageRatio = PAGE_HEIGHT_MM / PAGE_WIDTH_MM;

  let width = PAGE_WIDTH_MM;
  let height = PAGE_WIDTH_MM * ratio;
  if (ratio > pageRatio) {
    height = PAGE_HEIGHT_MM;
    width = PAGE_HEIGHT_MM / ratio;
  }

  pdf.addImage(image, 'JPEG', (PAGE_WIDTH_MM - width) / 2, 0, width, height, undefined, 'FAST');
}

/**
 * Adds one report card per PDF page. `addCard` starts a new page for every card
 * after the first, so each student starts on a fresh page.
 */
export class ResultPdfBuilder {
  private pdf: jsPDF | null = null;
  private pages = 0;

  constructor(private logo?: LogoReplacement) {}

  get pageCount(): number {
    return this.pages;
  }

  private async getPdf(): Promise<jsPDF> {
    if (!this.pdf) {
      const { jsPDF: JsPdf } = await import('jspdf');
      this.pdf = new JsPdf({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    }
    return this.pdf;
  }

  async addCard(html: string): Promise<void> {
    const [pdf, canvas] = await Promise.all([this.getPdf(), renderReportCardCanvas(html, this.logo)]);
    if (this.pages > 0) pdf.addPage();
    addCanvasPage(pdf, canvas);
    this.pages += 1;
  }

  async toBlob(): Promise<Blob> {
    const pdf = await this.getPdf();
    return pdf.output('blob');
  }
}

/** Builds one single-page PDF for one report card. */
export async function buildSingleResultPdf(html: string, logo?: LogoReplacement): Promise<Blob> {
  const builder = new ResultPdfBuilder(logo);
  await builder.addCard(html);
  return builder.toBlob();
}

/**
 * Turns the report card HTML pages returned by the server into one print-ready
 * HTML document. Each card keeps its own `.sheet`, which starts on a new page.
 */
export function buildCombinedPrintDocument(params: {
  cards: Array<{ html: string }>;
  title: string;
  subtitle?: string;
}): string | null {
  const documents = params.cards.map((card) => new DOMParser().parseFromString(card.html, 'text/html'));
  if (documents.length === 0) return null;

  const styles = Array.from(documents[0].querySelectorAll('style'))
    .map((style) => style.textContent ?? '')
    .join('\n');
  const sheets = documents
    .map((doc) => doc.querySelector('.sheet')?.outerHTML)
    .filter((sheet): sheet is string => Boolean(sheet))
    .join('\n');
  if (!sheets) return null;

  const extras = `
    .bulk-bar{width:210mm;margin:14px auto;padding:10px 14px;border-radius:10px;background:#ffffff;box-shadow:0 6px 18px rgba(8,42,25,.12);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .bulk-bar h1{margin:0;font-size:15px;color:#082a19;font-family:Georgia,"Times New Roman",serif}
    .bulk-bar p{margin:2px 0 0;font-size:11px;color:#5b6b60}
    .bulk-bar .bulk-actions{display:flex;gap:8px;width:auto;margin:0}
    .bulk-bar button{border:0;border-radius:6px;background:#0b4d2c;color:#ffffff;padding:10px 16px;font-weight:700;font-size:12px;cursor:pointer}
    .bulk-bar button.secondary{background:#46554b}
    .sheet{break-after:page;page-break-after:always;margin:14px auto}
    .sheet:last-child{break-after:auto;page-break-after:auto}
    @media print{
      html,body{margin:0!important;padding:0!important;background:#ffffff!important}
      .bulk-bar{display:none!important}
      .sheet{margin:0!important;box-shadow:none!important;width:auto!important;min-height:auto!important}
    }`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(params.title)}</title>
  <style>${styles}\n${extras}</style>
</head>
<body>
  <div class="bulk-bar">
    <div>
      <h1>${escapeHtml(params.title)}</h1>
      ${params.subtitle ? `<p>${escapeHtml(params.subtitle)}</p>` : ''}
    </div>
    <div class="bulk-actions">
      <button type="button" onclick="window.print()">Print / Save as PDF</button>
      <button type="button" class="secondary" onclick="window.close()">Close</button>
    </div>
  </div>
  ${sheets}
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Opens a print-ready window right away so later pop-up blockers do not stop it. */
export function openPrintWindow(): Window | null {
  const win = window.open('', '_blank');
  if (!win) return null;
  win.document.open();
  win.document.write(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Preparing report cards…</title>' +
      '<style>body{font-family:"Segoe UI",Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:90vh;color:#0b3d24;background:#f4f6f2}</style>' +
      '</head><body><p>Preparing report cards…</p></body></html>',
  );
  win.document.close();
  return win;
}

export function writePrintWindow(win: Window, html: string): void {
  win.document.open();
  win.document.write(html);
  win.document.close();
}

/** Saves a Blob under a file name. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function safeFilePart(value: string): string {
  return String(value)
    .trim()
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'Student';
}
