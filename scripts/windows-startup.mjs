import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { createServer } from "vite";

const { chromium } = await import(process.env.OFFICE_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href : "playwright");
const origin = "http://127.0.0.1:5173";
// Use Vite's development server lifecycle, not colorized CLI stdout as a readiness signal.
// The real browser still loads the transformed development module graph.
const server = await createServer({ server: { host: "127.0.0.1", port: 5173, strictPort: true }, clearScreen: false });
let browser;
try {
  await server.listen();
  assert.ok(server.httpServer?.listening, "Vite development server is not listening");
  console.log("Vite dev server listening on " + origin);
  browser = await chromium.launch({ headless: true, args: ["--no-proxy-server"] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => { if (response.status() >= 400 && response.url().startsWith(origin)) errors.push(response.status() + " " + response.url()); });
  const response = await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 45000 });
  assert.ok(response?.ok(), "Vite HTTP response: " + response?.status());
  await page.getByRole("button", { name: "New Game", exact: true }).click();
  await page.getByRole("heading", { name: "Intern dashboard", exact: true }).waitFor();
  await page.getByRole("button", { name: "Office management", exact: true }).click();
  await page.getByRole("button", { name: "Cosmetic catalogue", exact: true }).click();
  await page.getByRole("button", { name: "Return to workstation", exact: true }).click();
  await page.getByRole("heading", { name: "Intern dashboard", exact: true }).waitFor();
  await page.getByRole("button", { name: "Office", exact: true }).click();
  await page.getByRole("heading", { name: "Office studio", exact: true }).waitFor();
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await page.getByRole("heading", { name: "Intern dashboard", exact: true }).waitFor();
  assert.deepEqual(errors, [], "Development browser errors");
  console.log("PASS Vite dev startup on " + process.platform + "; fresh campaign, both office entry points, return to dashboard, zero browser errors");
} finally {
  await browser?.close();
  await server.close();
}
