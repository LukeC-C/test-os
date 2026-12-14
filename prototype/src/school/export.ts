import { Document, HeadingLevel, Packer, Paragraph } from 'docx';
import type { WosBridge } from '../host/bridge';
import { getHost } from '../host/useHost';

export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const toMarkdown = (title: string, body: string): string => `# ${title}\n\n${body}\n`;

export async function toDocxBlob(title: string, body: string): Promise<Blob> {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: title, heading: HeadingLevel.HEADING_1 }),
          ...body.split('\n').map((line) => new Paragraph({ text: line })),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  return blob.type === DOCX_MIME ? blob : new Blob([blob], { type: DOCX_MIME });
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const noteHtml = (title: string, body: string): string =>
  `<!doctype html><title>${escapeHtml(title)}</title>` +
  `<body style="font-family: Georgia, serif; max-width: 680px; margin: 48px auto; line-height: 1.5">` +
  `<h1>${escapeHtml(title)}</h1><pre style="white-space: pre-wrap; font: inherit">${escapeHtml(body)}</pre></body>`;

/** PDF: in the shell, saved straight to ~/Downloads; in a browser, through its print dialog ("Save as PDF"). */
export function exportPdf(fileName: string, title: string, body: string, host: WosBridge | null = getHost()): void {
  if (host) return host.downloads.savePdf(fileName, noteHtml(title, body));
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) return;
  w.document.write(noteHtml(title, body));
  w.document.close();
  w.focus();
  w.print();
}

export function download(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
