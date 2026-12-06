import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {copyRuntimeNotices} from './copy-runtime-notices.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'help-desk-notices-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const packages = {};
  const names = ['react', 'react-dom', 'scheduler', 'vite'];
  for (const name of names) {
    const path = `node_modules/${name}`;
    const folder = join(root, path);
    mkdirSync(folder, {recursive: true});
    packages[path] = {version: '1.0.0', ...(name === 'vite' ? {dev: true} : {})};
    writeFileSync(join(folder, 'package.json'), JSON.stringify({name, version: '1.0.0'}));
    writeFileSync(join(folder, name === 'vite' ? 'LICENSE.md' : 'LICENSE'), `Synthetic ${name} license fixture\r\n`);
  }
  writeFileSync(join(root, 'node_modules/vite/NOTICE'), 'Synthetic Vite notice fixture\n');
  writeFileSync(join(root, 'package-lock.json'), JSON.stringify({packages}));
  mkdirSync(join(root, 'dist'));
  writeFileSync(join(root, 'dist/index.html'), '<html></html>');
  return {root, names};
}

test('copies every locked runtime license and Vite notice verbatim into dist', t => {
  const {root, names} = fixture(t);
  const destination = copyRuntimeNotices(root);
  const result = readFileSync(destination, 'utf8');
  for (const name of names) {
    assert.ok(result.includes(`${name}@1.0.0`));
    assert.ok(result.includes(`Synthetic ${name} license fixture\r\n`));
  }
  assert.ok(result.includes('Synthetic Vite notice fixture\n'));
  assert.equal(destination, join(root, 'dist/THIRD-PARTY-NOTICES.txt'));
});

test('fails closed when a license is missing', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'node_modules/react/LICENSE'));
  assert.throws(() => copyRuntimeNotices(root), /Missing license file/);
  assert.equal(existsSync(join(root, 'dist/THIRD-PARTY-NOTICES.txt')), false);
});

test('rejects a mismatched installed package version', t => {
  const {root} = fixture(t);
  writeFileSync(join(root, 'node_modules/scheduler/package.json'), JSON.stringify({name: 'scheduler', version: '2.0.0'}));
  assert.throws(() => copyRuntimeNotices(root), /Version mismatch/);
});

test('rejects absent build output', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'dist/index.html'));
  assert.throws(() => copyRuntimeNotices(root));
});
