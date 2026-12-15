/**
 * pages.mjs
 *
 * Builds the GitHub Pages demo into _site/: every criterion directory copied
 * as it is, and an index that links the failing and corrected page for each
 * one. Run by .github/workflows/pages.yml on every push to main, so the demo
 * is always the code in this repository and never a copy of it.
 *
 *   node tools/pages.mjs
 */

import { readdir, readFile, mkdir, cp, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const REPO = 'https://github.com/BuildWithAbdullah/wcag-fix-library';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bySc = (a, b) => {
  const x = a.sc.split('.').map(Number);
  const y = b.sc.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const rows = [];
for (const dir of (await readdir(path.join(ROOT, 'criteria'), { withFileTypes: true })).filter((d) => d.isDirectory())) {
  const meta = JSON.parse(await readFile(path.join(ROOT, 'criteria', dir.name, 'meta.json'), 'utf8'));
  await cp(path.join(ROOT, 'criteria', dir.name), path.join(OUT, 'criteria', dir.name), { recursive: true });
  rows.push({ ...meta, dir: dir.name });
}
rows.sort(bySc);
const unseen = rows.filter((r) => !r.axeDetectable).length;

const tr = (r) => `      <tr>
        <th scope="row"><span class="sc">${esc(r.sc)}</span> ${esc(r.name)}</th>
        <td>${esc(r.level)}</td>
        <td>${r.axeDetectable ? 'Reports it' : '<strong class="miss">Reports nothing</strong>'}</td>
        <td><a href="criteria/${esc(r.dir)}/fail.html">Failing page<span class="vh">: ${esc(r.sc)}</span></a></td>
        <td><a href="criteria/${esc(r.dir)}/pass.html">Corrected page<span class="vh">: ${esc(r.sc)}</span></a></td>
        <td><a href="${REPO}/tree/main/criteria/${esc(r.dir)}">Why and how to fix<span class="vh">: ${esc(r.sc)}</span></a></td>
      </tr>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WCAG Fix Library: live failing and corrected pages</title>
<meta name="description" content="Open every failing and corrected example in the WCAG Fix Library in your own browser, including the ${unseen} criteria an automated scanner reports nothing on.">
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #0b0e11; color: #e6edf3; font: 17px/1.55 system-ui, sans-serif; }
  a { color: #c6f24e; text-underline-offset: 3px; }
  a:focus-visible, .skip:focus { outline: 3px solid #c6f24e; outline-offset: 3px; box-shadow: 0 0 0 6px #0b0e11; }
  .skip { position: absolute; left: -9999px; }
  .skip:focus { left: 16px; top: 16px; background: #0b0e11; padding: 8px 12px; }
  header, main, footer { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
  header { padding-top: 56px; }
  h1 { font-size: clamp(2rem, 5vw, 3.2rem); line-height: 1.1; margin: 0 0 12px; letter-spacing: -0.02em; }
  .lede { color: #b6bfc8; font-size: 1.15rem; max-width: 62ch; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .table-scroll { overflow-x: auto; margin: 32px 0; border: 1px solid #232a31; border-radius: 12px; }
  table { border-collapse: collapse; width: 100%; min-width: 760px; }
  caption { text-align: left; padding: 16px; color: #b6bfc8; }
  th, td { text-align: left; padding: 12px 16px; border-top: 1px solid #232a31; vertical-align: top; }
  thead th { color: #9aa4ae; font-weight: 600; font-size: 0.9rem; }
  .sc { color: #c6f24e; font-variant-numeric: tabular-nums; margin-right: 6px; }
  .miss { color: #f5c451; }
  footer { color: #9aa4ae; padding-bottom: 56px; }
</style>
</head>
<body>
<a class="skip" href="#main">Skip to the examples</a>
<header>
  <p><a href="${REPO}">BuildWithAbdullah/wcag-fix-library</a></p>
  <h1>Every failing and corrected page, live</h1>
  <p class="lede">Open any failing page and try it with a keyboard, then open its corrected page. On ${unseen} of these criteria an automated scanner reports nothing at all, which is the reason this library exists.</p>
</header>
<main id="main">
  <div class="table-scroll" role="region" aria-labelledby="examples-caption" tabindex="0">
    <table>
      <caption id="examples-caption">${rows.length} WCAG 2.2 criteria at Levels A and AA</caption>
      <thead>
        <tr><th scope="col">Criterion</th><th scope="col">Level</th><th scope="col">axe-core</th><th scope="col">Failing</th><th scope="col">Corrected</th><th scope="col">Details</th></tr>
      </thead>
      <tbody>
${rows.map(tr).join('\n')}
      </tbody>
    </table>
  </div>
</main>
<footer>
  <p>Built from the code in <a href="${REPO}">the repository</a> on every push. Made by <a href="https://workwithabdullah.dev">Abdullah Shabbir</a> at <a href="https://webwrightlabs.com">Webwright Labs</a>.</p>
</footer>
</body>
</html>
`;
await writeFile(path.join(OUT, 'index.html'), html);
console.log(`_site/ written: ${rows.length} criteria, ${unseen} a scanner reports nothing on.`);
