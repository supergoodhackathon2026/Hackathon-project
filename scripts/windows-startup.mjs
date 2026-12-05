import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";

const { chromium } = await import(process.env.OFFICE_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href : "playwright");
const origin = "http://127.0.0.1:4190";
// Run the actual Vite dev CLI, not a production preview. Calling Node directly
// avoids platform-specific .cmd spawning while exercising the same Vite server.
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "4190", "--strictPort"], { stdio: ["ignore", "pipe", "pipe"] });
let output = "", browser;
server.stdout.on("data", data => { output += data; process.stdout.write(data); });
server.stderr.on("data", data => { output += data; process.stderr.write(data); });
try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    assert.equal(server.exitCode, null, "Vite exited before startup: " + output);
    try { if ((await fetch(origin)).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, "Vite dev server failed to start: " + output);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => { if (response.status() >= 400 && response.url().startsWith(origin)) errors.push(response.status() + " " + response.url()); });
  await page.goto(origin, { waitUntil: "networkidle" });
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
  assert.doesNotMatch(output, /No matching export|Failed to resolve import|Internal server error/i);
  console.log("PASS Vite dev startup on " + process.platform + "; fresh campaign, both office entry points, return to dashboard, zero browser errors");
} finally {
  await browser?.close();
  server.kill();
}
