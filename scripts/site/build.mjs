import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { sectionFor } from '../release/notes.mjs';
import { writeScenery } from './scenery.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const site = join(root, 'website/noct');
const read = (p) => readFileSync(join(root, p), 'utf8');
const ensure = (p) => mkdirSync(p, { recursive: true });

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function replaceBlock(html, name, content) {
  const re = new RegExp(`(<noct-slot data-build="${name}">)[\\s\\S]*?(</noct-slot>)`);
  if (!re.test(html)) throw new Error(`index.html has no build:${name} block`);
  return html.replace(re, `$1\n${content}\n$2`);
}

function sizeLabel(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function changelogHtml(md) {
  const out = [];
  let list = false;
  for (const line of md.split(/\r?\n/)) {
    const t = line.trim();
    if (t.startsWith('### ')) {
      if (list) out.push('</ul>');
      list = false;
      out.push(`<h3>${esc(t.slice(4))}</h3>`);
    } else if (t.startsWith('- ')) {
      if (!list) out.push('<ul>');
      list = true;
      out.push(`<li>${esc(t.slice(2))}</li>`);
    } else if (t && list) {
      out[out.length - 1] = out[out.length - 1].replace('</li>', ` ${esc(t)}</li>`);
    } else if (t) {
      out.push(`<p>${esc(t)}</p>`);
    }
  }
  if (list) out.push('</ul>');
  return out.join('\n');
}

ensure(join(site, 'assets/fonts'));
for (const f of ['Geist-Variable.woff2', 'GeistMono-Variable.woff2', 'OFL.txt']) {
  copyFileSync(join(root, 'src/assets/fonts', f), join(site, 'assets/fonts', f));
}

writeScenery();
copyFileSync(join(root, 'assets/branding/wordmark.svg'), join(site, 'assets/brand/wordmark.svg'));
ensure(join(site, 'shots'));
const pngs = readdirSync(join(root, 'docs/screenshots')).filter((f) => f.endsWith('.png'));
execFileSync(
  'python',
  [
    '-P',
    '-c',
    'import sys\nfrom PIL import Image\nsrc,dst=sys.argv[1],sys.argv[2]\nfor n in sys.argv[3:]:\n    Image.open(f"{src}/{n}").convert("RGB").save(f"{dst}/{n[:-4]}.webp","WEBP",quality=86,method=6)',
    join(root, 'docs/screenshots'),
    join(site, 'shots'),
    ...pngs,
  ],
  { stdio: 'inherit' },
);

const catalog = JSON.parse(read('src-tauri/resources/flags/catalog.json'));
const rows = catalog.flags
  .map((f) => {
    const note =
      f.status === 'removal-announced'
        ? ' <em>Roblox is removing it.</em>'
        : f.behavior === 'established'
          ? ''
          : ' <em>Allowed, but its effect isn’t documented.</em>';
    return `<li><b>${esc(f.title)}</b><code>${esc(f.name)}</code><p>${esc(f.summary)}${note}</p></li>`;
  })
  .join('\n');
const flagList = `<details class="flaglist"><summary>See all ${catalog.flags.length} flags Roblox still reads</summary><ul>
${rows}
</ul>
<p class="source">Checked ${esc(catalog.reviewed)} against <a href="${esc(catalog.allowlist.url)}">Roblox’s own list</a>.</p></details>`;

const release = JSON.parse(readFileSync(join(site, 'release.json'), 'utf8'));
let html = readFileSync(join(site, 'index.html'), 'utf8');
html = replaceBlock(html, 'flags', flagList);

const footerLinks =
  `<a href="${esc(release.repo)}">Source</a>` +
  (release.repoPublic ? `\n<a href="${esc(release.repo)}/releases">Releases</a>` : '');
const downloadIcon =
  '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
const fact = (title, text) => `<p><b>${title}</b>${text}</p>`;
const fold = (title, body) => `<details><summary>${title}</summary>${body}</details>`;
html = replaceBlock(html, 'footer-links', footerLinks);

if (release.status === 'released' && release.installer) {
  const inst = release.installer;
  for (const file of [inst, release.portable, release.mac, release.macUpdate].filter(Boolean)) {
    if (!existsSync(join(site, 'download', file.file))) {
      throw new Error(
        `release.json lists download/${file.file}, which doesn't exist; refusing to publish a broken link`,
      );
    }
  }
  const href = (file) => `download/${encodeURIComponent(file.file)}`;
  const buttons =
    `<a class="btn main" href="${href(inst)}" download>${downloadIcon}Download for Windows</a>` +
    (release.mac
      ? `\n<a class="btn side" href="${href(release.mac)}" download>${downloadIcon}Download for Mac</a>`
      : '');
  html = replaceBlock(html, 'hero-cta', buttons);
  html = replaceBlock(html, 'get-cta', buttons);
  html = replaceBlock(
    html,
    'facts',
    [
      fact('Windows 10 and 11', `64-bit, ${sizeLabel(inst.size)} installer`),
      release.mac ? fact('macOS 11 or later', `Apple silicon and Intel, ${sizeLabel(release.mac.size)}`) : '',
      fact(`Version ${esc(release.version)}`, 'Updates itself, and only signed updates install'),
      release.portable
        ? fact(`<a href="${href(release.portable)}" download>Portable ZIP</a>`, 'Keeps everything in one folder')
        : '',
    ].join('\n'),
  );
  const notes = sectionFor(read('CHANGELOG.md'), release.version);
  const sums = [inst, release.portable, release.mac]
    .filter(Boolean)
    .map((file) => `<div><dt>${esc(file.file)}</dt><dd><code>${esc(file.sha256)}</code></dd></div>`)
    .join('\n');
  html = replaceBlock(
    html,
    'first-run',
    [
      fold(
        'Windows says it protected my PC',
        '<p>NOCT is new and its installer isn’t code-signed yet, so Windows may show “Windows protected your PC”. Choose <b>More info</b>, then <b>Run anyway</b>.</p>',
      ),
      fold(
        'Windows Security removed NOCT',
        '<p>It isn’t a virus. NOCT’s shaders capture Roblox’s window and draw over it, as screen recorders and game overlays do, and Windows Security’s automatic guesswork can mistake that for something harmful. NOCT’s code is public, and nothing is ever loaded into Roblox. To get it back, open Windows Security → Virus &amp; threat protection → Protection history, choose NOCT and restore it. Reporting it as a mistake to <a href="https://www.microsoft.com/wdsi/filesubmission">Microsoft</a> helps everyone.</p>',
      ),
      release.mac
        ? fold(
            'My Mac can’t check NOCT',
            '<p>Open the disk image, drag NOCT to Applications and open it. The first time, macOS says it can’t check NOCT, because Apple hasn’t notarized it yet. Open <b>System Settings → Privacy &amp; Security</b> (<b>System Preferences → Security &amp; Privacy</b> on macOS 11 and 12) and choose <b>Open Anyway</b>. If macOS says it blocked NOCT from changing Roblox, turn NOCT on under <b>App Management</b> there. NOCT then lives in the menu bar while its window is closed.</p>',
          )
        : '',
      notes ? fold(`What’s new in ${esc(release.version)}`, changelogHtml(notes)) : '',
      fold(
        'Check your download',
        `<p>SHA-256 of each file, released ${esc(release.date)}:</p><dl class="sums">${sums}</dl>`,
      ),
    ].join('\n'),
  );
} else {
  const soon = '<span class="btn main" aria-disabled="true">Coming soon</span>';
  html = replaceBlock(html, 'hero-cta', soon);
  html = replaceBlock(html, 'get-cta', soon);
  html = replaceBlock(
    html,
    'facts',
    [
      fact('Windows 10 and 11', '64-bit'),
      fact('macOS 11 or later', 'Apple silicon and Intel'),
      fact(`Version ${esc(release.version)}`, 'Downloads appear here after the release'),
    ].join('\n'),
  );
  html = replaceBlock(html, 'first-run', fold('When can I get it?', '<p>As soon as the release is published.</p>'));
}

const indexPath = join(site, 'index.html');
const options = await prettier.resolveConfig(indexPath);
writeFileSync(indexPath, await prettier.format(html, { ...options, filepath: indexPath }));
console.log(`Built website/noct (${release.status}, ${catalog.flags.length} flags, ${pngs.length} screenshots).`);
