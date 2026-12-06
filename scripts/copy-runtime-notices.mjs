import {readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// The standalone bundle contains React, React DOM and Scheduler. Vite also
// injects browser-side helpers, so include its package notices conservatively.
// Copy actual installed files verbatim; fail the build if they are unavailable.
export function copyRuntimeNotices(root = process.cwd()) {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const runtime = Object.entries(lock.packages).filter(([path, item]) => path && !item.dev);
  const required = [...runtime, ['node_modules/vite', lock.packages['node_modules/vite']]];
  for (const name of ['react', 'react-dom', 'scheduler']) {
    if (!runtime.some(([path]) => path === `node_modules/${name}`)) throw Error(`Missing runtime lock entry: ${name}`);
  }
  const dist = join(root, 'dist');
  if (!statSync(join(dist, 'index.html')).isFile()) throw Error('Build output is missing index.html');
  const sections = [Buffer.from('Help Desk — third-party distribution notices\n\nRuntime dependency licenses and Vite browser-helper notices. License text below is copied from the installed locked packages. These notices do not grant a license to the original Help Desk source or artwork.\n')];
  for (const [path, locked] of required) {
    if (!locked?.version || !path.startsWith('node_modules/')) throw Error(`Invalid lock entry: ${path}`);
    const folder = join(root, path);
    const installed = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
    if (installed.version !== locked.version) throw Error(`Version mismatch: ${path}`);
    const names = readdirSync(folder).filter(name => /^(licen[cs]e|notice|copying)(?:[._-].*)?$/i.test(name) && statSync(join(folder, name)).isFile()).sort();
    if (!names.some(name => /^(licen[cs]e|copying)(?:[._-].*)?$/i.test(name))) throw Error(`Missing license file: ${path}`);
    for (const name of names) {
      const body = readFileSync(join(folder, name));
      if (!body.toString('utf8').trim()) throw Error(`Empty license/notice: ${path}/${name}`);
      sections.push(Buffer.from(`\n\n--- ${installed.name}@${installed.version} / ${name} ---\n\n`), body, Buffer.from('\n'));
    }
  }
  const destination = join(dist, 'THIRD-PARTY-NOTICES.txt');
  const content = Buffer.concat(sections);
  writeFileSync(destination, content);
  if (!readFileSync(destination).equals(content)) throw Error('Notice output verification failed');
  return destination;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Included third-party notices:', copyRuntimeNotices());
}
