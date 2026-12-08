// Runs every browser check against a running app and prints PASS or FAIL per check.
// These checks record how the app behaves before the modular rebuild, so each
// reorganisation step can prove it changed nothing a user can see.
//
// Settings (environment variables, never real accounts):
//   CHECK_BASE_URL       app address, default http://localhost:3000
//   CHECK_COURSE_ID      a published course
//   CHECK_HTML_NOTE_ID   a note in that course with a web (HTML) version; the PDF
//                        checks give it a sample PDF inside the test browser only
//   CHECK_ONLY           optional: run only the check with this name

import { chromium } from "playwright-core";
import { checkHome } from "./check-home.mjs";
import { checkCourseNotes } from "./check-course-notes.mjs";
import { checkReader } from "./check-reader.mjs";
import { checkAnnotations } from "./check-annotations.mjs";
import { checkPdfExport } from "./check-pdf-export.mjs";
import { checkSignedOutPages } from "./check-signed-out-pages.mjs";

const CHECKS = [checkHome, checkCourseNotes, checkReader, checkAnnotations, checkPdfExport, checkSignedOutPages];

const DEFAULT_BASE_URL = "http://localhost:3000";
const REQUIRED_SETTINGS = ["CHECK_COURSE_ID", "CHECK_HTML_NOTE_ID"];

function readSettings() {
  const missing = REQUIRED_SETTINGS.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing setting ${missing.join(", ")}. See the top of run-browser-checks.mjs.`);
  }
  return {
    baseUrl: (process.env.CHECK_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, ""),
    courseId: process.env.CHECK_COURSE_ID,
    htmlNoteId: process.env.CHECK_HTML_NOTE_ID,
    only: process.env.CHECK_ONLY || null,
  };
}

async function runCheck(browser, check, settings) {
  // A fresh context per check, so storage from one check never leaks into the next.
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  try {
    await check.run({ page, settings });
    if (pageErrors.length) throw new Error(`page error: ${pageErrors[0]}`);
    console.log(`PASS  ${check.name}`);
    return true;
  } catch (error) {
    console.log(`FAIL  ${check.name}: ${error instanceof Error ? error.message : error}`);
    return false;
  } finally {
    await context.close();
  }
}

async function main() {
  const settings = readSettings();
  const selected = CHECKS.filter((check) => !settings.only || check.name === settings.only);
  const browser = await chromium.launch({ channel: "chrome" });
  let failures = 0;
  for (const check of selected) {
    if (!(await runCheck(browser, check, settings))) failures += 1;
  }
  await browser.close();
  console.log(`${selected.length - failures}/${selected.length} checks passed`);
  process.exitCode = failures ? 1 : 0;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
