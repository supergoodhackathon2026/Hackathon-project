import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { get } from "node:http";

const { chromium } = await import(process.env.OFFICE_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href : "playwright");
const origin = "http://127.0.0.1:5173";
// Run the actual Vite dev CLI, not a production preview. Calling Node directly
// avoids platform-specific .cmd spawning while exercising the same Vite server.
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173", "--strictPort"], { stdio: ["ignore", "pipe", "pipe"] });
let output = "", browser;
server.stdout.on("data", data => { output += data; process.stdout.write(data); });
server.stderr.on("data", data => { output += data; process.stderr.write(data); });
try {
  // Wait for Vite to bind; let Chromium exercise the actual HTTP and module graph.
  for (let i = 0; i < 120 && !output.includes("Local:"); i++) {
    assert.equal(server.exitCode, null, "Vite exited before startup: " + output);
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(output.includes("Local:"), "Vite did not report listening: " + output);
  // Direct HTTP diagnostic bypasses environment proxies; Chromium must still succeed.
  const probe = await new Promise(resolve => {
    const req = get(origin, { timeout: 3000, agent: false }, res => {
      let body = ""; res.on("data", data => { body += data; });
      res.on("end", () => resolve("HTTP " + res.statusCode + " " + body.slice(0, 200)));
    });
    req.on("timeout", () => req.destroy(new Error("HTTP probe timed out")));
    req.on("error", error => resolve(String(error)));
  });
  console.log("Direct loopback diagnostic: " + probe);
  browser = await chromium.launch({ headless: true, args: ["--no-proxy-server"] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => { if (response.status() >= 400 && response.url().startsWith(origin)) errors.push(response.status() + " " + response.url()); });
  const response = await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 45000 });
  assert.ok(response?.ok(), "Vite HTTP response: " + response?.status() + "; probe: " + probe);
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
