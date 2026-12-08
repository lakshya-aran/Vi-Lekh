// Home page: lists published courses as cards with a title and a link that opens
// the course's notes.

const LOAD_TIMEOUT_MS = 20_000;

export const checkHome = {
  name: "home",
  async run({ page, settings }) {
    await page.goto(`${settings.baseUrl}/`);
    await page.locator("h1").first().waitFor({ timeout: LOAD_TIMEOUT_MS });

    const courseLink = page.locator(`a[href="/notes?course=${settings.courseId}"]`).first();
    await courseLink.waitFor({ timeout: LOAD_TIMEOUT_MS });
    const card = page.locator("div.group", { has: courseLink }).first();
    const title = (await card.locator("h2").first().textContent())?.trim();
    if (!title) throw new Error("the course card has no title");

    await courseLink.click();
    await page.waitForURL((url) => url.pathname === "/notes" && url.searchParams.get("course") === settings.courseId, {
      timeout: LOAD_TIMEOUT_MS,
    });
  },
};
