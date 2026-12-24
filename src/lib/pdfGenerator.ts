/** Printable reports: one document style for every PDF the app makes. */

import { format } from 'date-fns';
import { printToNamedFile } from '@/platform/print';
import * as Sharing from '@/platform/sharing';
import { lightColors as colors } from '@/theme/colors';

interface ReportColumn {
  label: string;
  /** Numbers read best when they line up on the right. */
  align?: 'right';
}

export interface ReportSection {
  title: string;
  columns: readonly ReportColumn[];
  rows: readonly (readonly string[])[];
  /** Shown instead of the table when there are no rows. */
  empty: string;
}

export interface Report {
  title: string;
  subtitle: string;
  /** The first figure is the headline number. */
  figures: readonly { value: string; label: string }[];
  /** What the figures assume. */
  note?: string;
  sections: readonly ReportSection[];
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);

const STYLES = `
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; margin: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  body { font: 400 14px/1.45 Figtree, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${colors.textPrimary}; background: ${colors.surface}; }
  .brand { font-size: 13px; font-weight: 700; color: ${colors.primary}; }
  h1 { margin-top: 18px; font-size: 28px; line-height: 1.2; font-weight: 800; letter-spacing: -0.5px; }
  .muted { color: ${colors.textSecondary}; }
  .figures { display: flex; gap: 32px; align-items: flex-end; margin-top: 24px; padding: 18px 20px; border-radius: 16px; background: ${colors.bg}; }
  .value { font-size: 24px; line-height: 1.15; font-weight: 800; letter-spacing: -0.3px; }
  .figures div:first-child .value { font-size: 46px; line-height: 1; letter-spacing: -1.5px; }
  .note { margin-top: 10px; font-size: 13px; }
  h2 { margin: 28px 0 6px; font-size: 18px; line-height: 1.3; font-weight: 700; break-after: avoid; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { font-size: 12px; font-weight: 600; text-align: left; color: ${colors.textSecondary}; }
  th, td { padding: 9px 12px 9px 0; border-bottom: 1px solid ${colors.divider}; vertical-align: top; }
  th:last-child, td:last-child { padding-right: 0; }
  tr { break-inside: avoid; }
  .right { text-align: right; white-space: nowrap; }
  footer { margin-top: 32px; font-size: 12px; }
`;

const alignClass = (column: ReportColumn) => (column.align === 'right' ? ' class="right"' : '');

function renderSection({ title, columns, rows, empty }: ReportSection): string {
  const heading = `<h2>${escapeHtml(title)}</h2>`;
  if (rows.length === 0) return `${heading}<p class="muted">${escapeHtml(empty)}</p>`;
  const head = columns.map((column) => `<th${alignClass(column)}>${escapeHtml(column.label)}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell, index) => `<td${alignClass(columns[index])}>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('');
  return `${heading}<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/** The report as a web page ready to print. All text is escaped here, so callers pass it as it is. */
export function renderReport({ title, subtitle, figures, note, sections }: Report, createdOn: Date): string {
  const figureList = figures.map(({ value, label }) => `<div><p class="value">${escapeHtml(value)}</p><p class="muted">${escapeHtml(label)}</p></div>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CampusIQ ${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body>
<p class="brand">CampusIQ</p>
<h1>${escapeHtml(title)}</h1>
<p class="muted">${escapeHtml(subtitle)}</p>
<div class="figures">${figureList}</div>
${note ? `<p class="muted note">${escapeHtml(note)}</p>` : ''}
${sections.map(renderSection).join('\n')}
<footer class="muted">Made with CampusIQ on ${format(createdOn, 'd MMMM yyyy')} from the marks and records you entered. Not an official document.</footer>
</body>
</html>`;
}

/** Opens the share sheet with the PDF, or the print dialog on the web. */
export async function shareReport(report: Report): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('This device cannot share files.');
  const now = new Date();
  const uri = await printToNamedFile({ html: renderReport(report, now), name: `CampusIQ_Report_${format(now, 'yyyy-MM-dd')}` });
  await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: `CampusIQ ${report.title}` });
}
