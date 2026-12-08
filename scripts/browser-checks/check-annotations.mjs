// Annotations: a pen stroke drawn on a note is saved on the device, is still there
// after a reload, and Undo removes it.

const LOAD_TIMEOUT_MS = 30_000;
const PEN_OFF_TITLE = "Freehand Pen";
const UNDO_TITLE = "Undo (Ctrl+Z)";
const STROKE_START = { x: 120, y: 160 };
const STROKE_STEP = { x: 12, y: 4 };
const STROKE_STEPS = 12;

// The reader keeps page 1 annotations under this key in both the PDF and web views.
const strokesKey = (noteId) => `vilekh_pdf_annotations_${noteId}_page_1`;

async function savedStrokeCount(page, noteId) {
  return page.evaluate((key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "[]").length;
    } catch {
      return -1;
    }
  }, strokesKey(noteId));
}

async function drawingSurface(page) {
  const surface = page.locator('svg[preserveAspectRatio="none"]').filter({ visible: true }).first();
  await surface.waitFor({ timeout: LOAD_TIMEOUT_MS });
  return surface;
}

async function drawStroke(page) {
  const surface = await drawingSurface(page);
  await surface.scrollIntoViewIfNeeded();
  const box = await surface.boundingBox();
  if (!box) throw new Error("the drawing surface has no size");
  const startX = box.x + STROKE_START.x;
  const startY = box.y + STROKE_START.y;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  for (let i = 1; i <= STROKE_STEPS; i += 1) {
    await page.mouse.move(startX + i * STROKE_STEP.x, startY + i * STROKE_STEP.y);
  }
  await page.mouse.up();
}

export const checkAnnotations = {
  name: "annotations",
  async run({ page, settings }) {
    const noteId = settings.htmlNoteId;
    await page.goto(`${settings.baseUrl}/notes?course=${settings.courseId}&note=${noteId}`);
    await drawingSurface(page);

    // Select the pen if it isn't already the active tool.
    const penOff = page.getByTitle(PEN_OFF_TITLE, { exact: true });
    if (await penOff.count()) await penOff.click();

    await drawStroke(page);
    await page.waitForFunction((key) => (localStorage.getItem(key) || "").includes("points"), strokesKey(noteId), { timeout: LOAD_TIMEOUT_MS });
    if ((await savedStrokeCount(page, noteId)) !== 1) throw new Error("the stroke was not saved");

    await page.reload();
    const surface = await drawingSurface(page);
    await surface.locator("path").first().waitFor({ timeout: LOAD_TIMEOUT_MS });

    await drawStroke(page);
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) || "[]").length === 2, strokesKey(noteId), { timeout: LOAD_TIMEOUT_MS });
    await page.getByTitle(UNDO_TITLE).click();
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) || "[]").length === 1, strokesKey(noteId), { timeout: LOAD_TIMEOUT_MS });
  },
};
