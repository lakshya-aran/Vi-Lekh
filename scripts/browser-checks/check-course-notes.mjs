// Course notes page: the sidebar lists the course's notes, and picking one opens it
// in the reader, with its title in the breadcrumb.

const LOAD_TIMEOUT_MS = 20_000;
const MIN_NOTES_FOR_SWITCH = 2;

export const checkCourseNotes = {
  name: "course-notes",
  async run({ page, settings }) {
    await page.goto(`${settings.baseUrl}/notes?course=${settings.courseId}`);
    const sidebar = page.locator("aside:visible").first();
    const noteButtons = sidebar.locator("button:has(svg.lucide-file-text)");
    await noteButtons.first().waitFor({ timeout: LOAD_TIMEOUT_MS });

    const count = await noteButtons.count();
    if (count < MIN_NOTES_FOR_SWITCH) throw new Error(`expected at least ${MIN_NOTES_FOR_SWITCH} notes, found ${count}`);

    // Pick the last note, which is not the one opened by default.
    const target = noteButtons.nth(count - 1);
    const title = (await target.textContent())?.trim();
    if (!title) throw new Error("the last note in the sidebar has no title");
    await target.click();

    const breadcrumb = page.locator("span.font-semibold", { hasText: title }).filter({ visible: true });
    await breadcrumb.first().waitFor({ timeout: LOAD_TIMEOUT_MS });
  },
};
