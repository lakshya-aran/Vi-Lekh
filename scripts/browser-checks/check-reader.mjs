// Reader: an HTML note shows its web version; a note with a PDF opens on the PDF,
// draws its first page, and can switch to the web version.

import { addPdfToNote } from "./pdf-note-stub.mjs";

const LOAD_TIMEOUT_MS = 30_000;
const MIN_NOTE_TEXT_LENGTH = 50;
const WEB_VIEW_BUTTON = "Switch to Interactive Web / HTML View";

async function expectWebVersionShown(page) {
  await page.waitForFunction(
    (minLength) => {
      const host = document.querySelector(".html-sandboxed-viewer-host");
      const root = host?.shadowRoot;
      if (!root) return false;
      const text = [...root.children].filter((el) => el.tagName !== "STYLE").map((el) => el.textContent || "").join("");
      return text.trim().length >= minLength;
    },
    MIN_NOTE_TEXT_LENGTH,
    { timeout: LOAD_TIMEOUT_MS },
  );
}

async function expectPdfPageDrawn(page) {
  // pdf.js draws into a canvas; a page that drew something has non-transparent pixels.
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('[data-page-number="1"] canvas');
      if (!canvas || !canvas.width || !canvas.height) return false;
      const pixels = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
      if (!pixels) return false;
      for (let i = 3; i < pixels.length; i += 400) if (pixels[i] !== 0) return true;
      return false;
    },
    undefined,
    { timeout: LOAD_TIMEOUT_MS },
  );
}

export const checkReader = {
  name: "reader",
  async run({ page, settings }) {
    const noteUrl = `${settings.baseUrl}/notes?course=${settings.courseId}&note=${settings.htmlNoteId}`;

    await page.goto(noteUrl);
    await expectWebVersionShown(page);

    await addPdfToNote(page, settings.htmlNoteId);
    await page.goto(noteUrl);
    await expectPdfPageDrawn(page);

    await page.getByTitle(WEB_VIEW_BUTTON).click();
    await expectWebVersionShown(page);
  },
};
