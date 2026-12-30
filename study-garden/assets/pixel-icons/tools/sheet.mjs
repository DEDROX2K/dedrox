// Render review sheets. Usage: node tools/sheet.mjs <output dir> [name,name,...]
// Writes named.png (for you), blind.png (numbers only, shuffled) and key.txt.
//        node tools/sheet.mjs <output dir> --animations [name,...]   same, as filmstrips
//        node tools/sheet.mjs <output dir> --cursors [name,...]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const out = path.resolve(process.argv[2] || '.'), strips = process.argv[3] === '--animations', pointers = process.argv[3] === '--cursors', only = process.argv[strips || pointers ? 4 : 3]?.split(',').map(s => s.trim());
const page = fs.readFileSync('preview.html', 'utf8');
const data = JSON.parse(page.match(strips ? /const animations=(\[.*\]);/ : pointers ? /const cursors=(\[.*\]);/ : /const icons=(\[.*\]);/)[1]);
const missing = only?.filter(n => !data.some(i => i.name === n));
if (missing?.length) { console.error('Unknown icons: ' + missing.join(', ')); process.exit(1); }
const list = data.filter(i => !i.original && (!only || only.includes(i.name)));
for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }

const browser = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome',
].find(p => p && fs.existsSync(p));
if (!browser) { console.error('No Chrome or Edge found. Set CHROME_PATH.'); process.exit(1); }

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'key.txt'), list.map((i, n) => `${n + 1} ${i.name}`).join('\n') + '\n');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-icon-'));
const height = strips ? list.length * 88 + 16 : Math.ceil(list.length / 12) * 140 + 120;
const strip = (i, n, kind) => `<div style="display:flex;gap:16px;height:88px;align-items:center"><div style="width:180px;padding-left:16px">${kind === 'named' ? i.name : n + 1}</div>` +
  i.frames.map(d => `<svg width="${i.grid * 10}" height="${i.grid * 10}" viewBox="0 0 ${i.grid} ${i.grid}"><path d="${d}"/></svg>`).join('') + '</div>';
for (const kind of ['named', 'blind']) {
  const html = path.join(out, kind + '.html'), png = path.join(out, kind + '.png');
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#F0EFEB;font:12px monospace">` + (strips ? list.map((i, n) => strip(i, n, kind)).join('') : `<div style="display:grid;grid-template-columns:repeat(12,100px)">` +
    list.map((i, n) => `<div style="height:128px;padding-top:12px;text-align:center"><svg width="${i.grid * 10}" height="${i.grid * 10}" viewBox="0 0 ${i.grid} ${i.grid}"><path d="${i.d}"/></svg><div>${kind === 'named' ? i.name : n + 1}</div></div>`).join('') + '</div>'));
  fs.rmSync(png, { force: true });
  execFileSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${profile}`, `--window-size=1200,${height}`, `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'ignore', timeout: 60000 });
  fs.rmSync(html);
  if (!fs.existsSync(png)) { console.error('Browser did not write ' + png); process.exit(1); }
}
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
console.log(`${list.length} icons -> ${out}`);
