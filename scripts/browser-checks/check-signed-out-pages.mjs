// Editor and studio for a signed-out visitor: both send them back to the home page,
// and the editor first says why.

const REDIRECT_TIMEOUT_MS = 20_000;
const EDITOR_SIGN_IN_MESSAGE = "Please sign in with an authorized editor account to access the editor.";

async function expectRedirectHome(page, baseUrl) {
  await page.waitForURL((url) => url.pathname === "/", { timeout: REDIRECT_TIMEOUT_MS });
  if (!page.url().startsWith(baseUrl)) throw new Error(`left the app: ${page.url()}`);
}

export const checkSignedOutPages = {
  name: "signed-out-pages",
  async run({ page, settings }) {
    const dialogs = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.accept();
    });

    await page.goto(`${settings.baseUrl}/edit?note=${settings.htmlNoteId}`);
    await expectRedirectHome(page, settings.baseUrl);
    if (!dialogs.includes(EDITOR_SIGN_IN_MESSAGE)) {
      throw new Error(`editor did not ask to sign in (dialogs: ${JSON.stringify(dialogs)})`);
    }

    dialogs.length = 0;
    await page.goto(`${settings.baseUrl}/studio`);
    await expectRedirectHome(page, settings.baseUrl);
    if (dialogs.length) throw new Error(`studio showed an unexpected dialog: ${dialogs[0]}`);
  },
};
