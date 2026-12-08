// PDF export: on a PDF note the export button downloads the PDF with annotations;
// on the web version the same button opens the browser's print dialog instead.

import { addPdfToNote } from "./pdf-note-stub.mjs";

const LOAD_TIMEOUT_MS = 30_000;
const EXPORT_TITLE = "Export Note with Annotations to PDF";
const WEB_VIEW_BUTTON = "Switch to Interactive Web / HTML View";
const PDF_SIGNATURE = "%PDF-";
const DOWNLOAD_SUFFIX = "_annotated.pdf";

async function readStream(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

export const checkPdfExport = {
  name: "pdf-export",
  async run({ page, settings }) {
    // Count print calls instead of opening a real print dialog.
    await page.addInitScript(() => {
      window.__printCalls = 0;
      window.print = () => {
        window.__printCalls += 1;
      };
    });
    await addPdfToNote(page, settings.htmlNoteId);
    await page.goto(`${settings.baseUrl}/notes?course=${settings.courseId}&note=${settings.htmlNoteId}`);
    await page.locator('[data-page-number="1"] canvas').waitFor({ timeout: LOAD_TIMEOUT_MS });

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: LOAD_TIMEOUT_MS }),
      page.getByTitle(EXPORT_TITLE).click(),
    ]);
    if (!download.suggestedFilename().endsWith(DOWNLOAD_SUFFIX)) {
      throw new Error(`unexpected file name ${download.suggestedFilename()}`);
    }
    const bytes = await readStream(await download.createReadStream());
    if (!bytes.subarray(0, PDF_SIGNATURE.length).toString("latin1").startsWith(PDF_SIGNATURE)) {
      throw new Error("the downloaded file is not a PDF");
    }

    await page.getByTitle(WEB_VIEW_BUTTON).click();
    await page.getByTitle(EXPORT_TITLE).click();
    await page.waitForFunction(() => window.__printCalls === 1, undefined, { timeout: LOAD_TIMEOUT_MS });
  },
};
