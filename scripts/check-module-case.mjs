import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

// Git's index exposes paths even on a case-insensitive checkout.
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const paths = new Map();
const modules = new Map();
const sourceExt = /\.(?:tsx?|jsx?|mjs|cjs|mts|cts|json)$/i;
const errors = [];
function add(map, key, value) {
  const group = map.get(key) ?? new Set();
  group.add(value);
  map.set(key, group);
}
for (const file of files) {
  // Include directories to catch differently cased directory components.
  const segments = file.split("/");
  for (let i = 1; i <= segments.length; i++) {
    const prefix = segments.slice(0, i).join("/");
    add(paths, prefix.toLowerCase(), prefix);
  }
  if (sourceExt.test(file) && !/\.d\.[cm]?ts$/i.test(file))
    add(modules, file.replace(sourceExt, "").toLowerCase(), file);
}
for (const [label, groups] of [["case-insensitive path", paths], ["extensionless module", modules]]) {
  for (const [key, values] of groups)
    if (values.size > 1) errors.push(label + " collision: " + [...values].join(", "));
}
// Check relative module specifiers in every tracked JS/TS source against
// the exact case of Git paths, not the host filesystem's resolution.
for (const file of files.filter(f => /\.[cm]?[jt]sx?$/i.test(f))) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const visit = node => {
    let spec;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) spec = node.moduleSpecifier;
    else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))) spec = node.arguments[0];
    if (spec && ts.isStringLiteralLike(spec) && spec.text.startsWith(".")) {
      const raw = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec.text.split(/[?#]/)[0]));
      const candidates = [raw, ...[".mjs",".js",".mts",".ts",".jsx",".tsx",".json",".cjs",".cts"].map(ext => raw + ext),
        ...[".mjs",".js",".mts",".ts",".jsx",".tsx",".json",".cjs",".cts"].map(ext => raw + "/index" + ext)];
      const matched = candidates.flatMap(candidate => [...(paths.get(candidate.toLowerCase()) ?? [])].map(actual => ({candidate, actual})))
        .filter(({actual}) => files.includes(actual));
      if (matched.length && !matched.some(({candidate,actual}) => candidate === actual))
        errors.push(file + ": incorrect import casing " + spec.text + " -> " + matched[0].actual);
      if (/\/(?:Office|Office\.tsx)$/.test(spec.text))
        errors.push(file + ": obsolete Office component import; use OfficeView");
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
assert.deepEqual(errors, [], "Case-insensitive module/path audit failed");
console.log("PASS module/path collision and relative import casing audit (" + files.length + " tracked files)");
