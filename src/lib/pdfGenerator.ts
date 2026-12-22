import * as Print from '@/platform/print';
import * as Sharing from '@/platform/sharing';
import type { Semester, Subject, GradeScheme } from '@/types';
import type { GradingSettings } from './gradeUtils';
import {
  calculateTotalSubjectScore,
  getSubjectComponents,
  getSubjectGrade,
  projectSubjectScore,
} from './gradingEngine';
import { projectSgpa, type SgpaProjection } from './sgpaProjection';

interface PDFReportData {
  semester: Semester;
  subjects: Subject[];
  scheme: GradeScheme;
  /** The student's marking scheme, for subjects saved without their own components. */
  settings?: GradingSettings;
}

const ASSUMPTIONS: Record<SgpaProjection['basis'], string> = {
  final: 'Every assessment is marked.',
  targets: 'Assumes your target marks. Other pending assessments follow your marks so far.',
  pace: 'Assumes pending assessments go like the ones already marked.',
  none: 'Add marks or targets to get an estimate.',
};

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (character) => HTML_ESCAPES[character]);

function describeAssumption({ basis, includedSubjects, totalSubjects }: SgpaProjection): string {
  const isPartial = includedSubjects > 0 && includedSubjects < totalSubjects;
  return isPartial ? `${ASSUMPTIONS[basis]} Based on ${includedSubjects} of ${totalSubjects} subjects.` : ASSUMPTIONS[basis];
}

function renderSubjectRow(subject: Subject, scheme: GradeScheme, settings?: GradingSettings): string {
  const components = getSubjectComponents(subject, settings);
  const projection = projectSubjectScore(components, subject.targetMarks);
  const grade = projection && getSubjectGrade(components, projection.score, scheme);
  return `
      <tr>
        <td>${escapeHtml(subject.code)}</td>
        <td>${escapeHtml(subject.name)}</td>
        <td>${subject.credits}</td>
        <td>${calculateTotalSubjectScore(components).toFixed(1)}</td>
        <td style="font-weight: bold; color: #4F46E5;">${grade ? escapeHtml(grade.gradeLetter) : '–'}</td>
        <td>${grade ? grade.gradePoints : '–'}</td>
      </tr>
    `;
}

export async function generatePDFReport({ semester, subjects, scheme, settings }: PDFReportData) {
  const projection = projectSgpa({ subjects, scheme, settings });
  const tableRows = subjects.map((subject) => renderSubjectRow(subject, scheme, settings)).join('');
  const totalCredits = subjects.reduce((sum, subject) => sum + subject.credits, 0);

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Academic Report</title>
      <style>
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          color: #1F2937;
          background-color: #F9FAFB;
          margin: 0;
          padding: 40px;
        }
        .header {
          text-align: center;
          margin-bottom: 40px;
          border-bottom: 2px solid #E5E7EB;
          padding-bottom: 20px;
        }
        .header h1 {
          font-size: 32px;
          color: #111827;
          margin: 0 0 10px 0;
        }
        .header p {
          color: #6B7280;
          font-size: 18px;
          margin: 0;
        }
        .summary-box {
          background: #EEF2FF;
          border: 1px solid #C7D2FE;
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          margin-bottom: 40px;
        }
        .summary-box h2 {
          color: #4338CA;
          margin: 0;
          font-size: 24px;
        }
        .summary-box .sgpa {
          font-size: 48px;
          font-weight: 700;
          color: #312E81;
          margin: 10px 0 0 0;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          background: #FFFFFF;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        th, td {
          padding: 16px;
          text-align: left;
          border-bottom: 1px solid #E5E7EB;
        }
        th {
          background-color: #F3F4F6;
          font-weight: 600;
          color: #374151;
        }
        tr:last-child td {
          border-bottom: none;
        }
        .footer {
          margin-top: 60px;
          text-align: center;
          color: #9CA3AF;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>CampusIQ Performance Report</h1>
        <p>${escapeHtml(semester.name)} • Scheme: ${escapeHtml(scheme.name)}</p>
      </div>

      <div class="summary-box">
        <h2>Predicted SGPA</h2>
        <div class="sgpa">${projection.value?.toFixed(2) ?? '–'}</div>
        <p style="margin-top: 8px; color: #4F46E5;">${describeAssumption(projection)}</p>
        <p style="margin-top: 8px; color: #4F46E5;">Total Credits: ${totalCredits}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Subject</th>
            <th>Credits</th>
            <th>Marks so far</th>
            <th>Predicted grade</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="footer">
        Generated securely by CampusIQ on ${new Date().toLocaleDateString()}
      </div>
    </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html: htmlContent });
  
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
  }
}
