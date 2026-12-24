import { exportFiles } from './fileSystem.web';

/** Browsers print the page and take the file's name from its title. */
export async function printToNamedFile({ html }: { html: string; name: string }): Promise<string> {
  const uri = `campusiq-export://report-${Date.now()}.html`;
  exportFiles.set(uri, { content: html, mimeType: 'text/html' });
  return uri;
}
