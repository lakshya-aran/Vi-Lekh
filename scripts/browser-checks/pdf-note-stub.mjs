// Gives a note a PDF inside the test browser only, by rewriting the note rows the
// app fetches. The checks need a PDF note, and adding one to the real database
// would show it to every reader.

export const FIXTURE_PDF_URL = "/sample-lecture.pdf";
const FIXTURE_PDF_NAME = "sample-lecture.pdf";

const isNotesRequest = (url) => url.pathname.endsWith("/rest/v1/notes");

export async function addPdfToNote(page, noteId) {
  await page.route(isNotesRequest, async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const withPdf = (row) => (row && row.id === noteId ? { ...row, pdf_url: FIXTURE_PDF_URL, pdf_name: FIXTURE_PDF_NAME } : row);
    await route.fulfill({ response, json: Array.isArray(body) ? body.map(withPdf) : withPdf(body) });
  });
}
