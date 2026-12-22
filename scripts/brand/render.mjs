import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markBody, markSvg, detailFor, trayTemplateSvg, wordmarkSvg } from './mark.mjs';
import { socialSvg } from '../site/scenery.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const fontsDir = join(root, 'assets/fonts');
const fontFiles = [
  'Geist-Regular.ttf',
  'Geist-Medium.ttf',
  'Geist-SemiBold.ttf',
  'GeistMono-Regular.ttf',
  'GeistMono-Medium.ttf',
].map((f) => join(fontsDir, f));

const out = (p) => {
  const full = join(root, p);
  mkdirSync(dirname(full), { recursive: true });
  return full;
};

const ink = { light: '#D8E5D9', muted: '#A3D9B4' };

function png(svg, width, height) {
  const r = new Resvg(svg, {
    fitTo: height ? { mode: 'height', value: height } : { mode: 'width', value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Geist' },
  });
  return r.render().asPng();
}

function rgba(svg, width) {
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Geist' },
  });
  const img = r.render();
  return { w: img.width, h: img.height, px: img.pixels };
}

function ico(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach((e, i) => {
    const o = i * 16;
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, o);
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(e.png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += e.png.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

function bmp24({ w, h, px }, bg = [255, 255, 255]) {
  const rowSize = Math.ceil((w * 3) / 4) * 4;
  const data = Buffer.alloc(rowSize * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = px[i + 3] / 255;
      const o = (h - 1 - y) * rowSize + x * 3;
      data[o] = Math.round(px[i + 2] * a + bg[2] * (1 - a));
      data[o + 1] = Math.round(px[i + 1] * a + bg[1] * (1 - a));
      data[o + 2] = Math.round(px[i] * a + bg[0] * (1 - a));
    }
  }
  const file = Buffer.alloc(54);
  file.write('BM', 0);
  file.writeUInt32LE(54 + data.length, 2);
  file.writeUInt32LE(54, 10);
  file.writeUInt32LE(40, 14);
  file.writeInt32LE(w, 18);
  file.writeInt32LE(h, 22);
  file.writeUInt16LE(1, 26);
  file.writeUInt16LE(24, 28);
  file.writeUInt32LE(data.length, 34);
  file.writeInt32LE(2835, 38);
  file.writeInt32LE(2835, 42);
  return Buffer.concat([file, data]);
}

function socialPreview() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
  <defs><radialGradient id="field"><stop stop-color="#285039"/><stop offset="1" stop-color="#101512"/></radialGradient></defs>
  <rect width="1280" height="640" fill="#101512"/>
  <circle cx="1020" cy="320" r="560" fill="url(#field)"/>
  <g fill="none" stroke="#A3D9B4" opacity=".35">
    <circle cx="1020" cy="320" r="270" stroke-dasharray="2 7.425" stroke-width="14"/>
    <circle cx="1020" cy="320" r="298"/>
    <circle cx="1020" cy="320" r="350" stroke-dasharray="2 12.66"/>
  </g>
  <g transform="translate(812 112) scale(.40625)">${markBody({ container: 'none' })}</g>
  <g transform="translate(76 114) scale(.79)">${wordmarkSvg().replace(/<svg[^>]*>|<\/svg>/g, '')}</g>
  <g font-family="Geist" fill="${ink.light}" font-size="67" font-weight="600" letter-spacing="-2">
    <text x="78" y="338">Roblox, tuned</text><text x="78" y="414">and verified.</text>
  </g>
  <text x="81" y="530" font-family="Geist Mono" font-size="23" fill="${ink.muted}">xan.gripe/noct</text>
  </svg>`;
}

function installerSidebar() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="164" height="314" viewBox="0 0 164 314">
    <rect width="164" height="314" fill="#101512"/>
    <circle cx="82" cy="127" r="74" stroke="#A3D9B4" stroke-dasharray="1 5.46" stroke-width="5" opacity=".45"/>
    <g transform="translate(26 71) scale(.109375)">${markBody()}</g>
    <svg x="26" y="216" width="112" height="26" viewBox="0 0 572 128">${wordmarkSvg().replace(/<svg[^>]*>|<\/svg>/g, '')}</svg>
  </svg>`;
}

function installerHeader() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="57" viewBox="0 0 150 57">
  <rect width="150" height="57" fill="#ffffff"/>
  <g transform="translate(103 10.5) scale(${36 / 1024})">
    ${markBody({ detail: 'medium', container: 'squircle', id: 'hd' })}
  </g>
</svg>`;
}

function main() {
  const brand = 'assets/branding';

  writeFileSync(out(`${brand}/logo.svg`), markSvg({ detail: 'full', container: 'circle' }));
  writeFileSync(out(`${brand}/icon.svg`), markSvg({ detail: 'full', container: 'squircle' }));
  writeFileSync(out(`${brand}/icon-small.svg`), markSvg({ detail: 'small', container: 'squircle' }));
  writeFileSync(out(`${brand}/mark-transparent.svg`), markSvg({ detail: 'full', container: 'none' }));

  writeFileSync(out(`${brand}/logo.png`), png(markSvg({ detail: 'full', container: 'circle' }), 1024));
  writeFileSync(out(`${brand}/icon.png`), png(markSvg({ detail: 'full', container: 'squircle' }), 1024));
  writeFileSync(out(`${brand}/avatar.png`), png(markSvg({ detail: 'medium', container: 'square' }), 1024));
  writeFileSync(out(`${brand}/presence.png`), png(markSvg({ detail: 'medium', container: 'square' }), 1024));

  const icoSizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];
  const icoEntries = icoSizes.map((size) => ({
    size,
    png: png(markSvg({ detail: detailFor(size), container: 'squircle' }), size),
  }));
  const icoBuf = ico(icoEntries);
  writeFileSync(out(`${brand}/icon.ico`), icoBuf);

  writeFileSync(out('src-tauri/icons/icon.ico'), icoBuf);
  writeFileSync(out('src-tauri/icons/32x32.png'), png(markSvg({ detail: 'small', container: 'squircle' }), 32));
  writeFileSync(out('src-tauri/icons/128x128.png'), png(markSvg({ detail: 'full', container: 'squircle' }), 128));
  writeFileSync(out('src-tauri/icons/128x128@2x.png'), png(markSvg({ detail: 'full', container: 'squircle' }), 256));
  writeFileSync(out('src-tauri/icons/icon.png'), png(markSvg({ detail: 'full', container: 'squircle' }), 512));
  for (const [suffix, running, update, template] of [
    ['', false, false, false],
    ['-running', true, false, false],
    ['-update', false, true, false],
    ['-running-update', true, true, false],
    ['-template', false, false, true],
    ['-template-update', false, true, true],
  ]) {
    writeFileSync(out('src-tauri/icons/tray' + suffix + '.png'), png(trayTemplateSvg(running, update, template), 64));
  }

  writeFileSync(out('src-tauri/installer/sidebar.bmp'), bmp24(rgba(installerSidebar(), 164), [11, 10, 23]));
  writeFileSync(out('src-tauri/installer/header.bmp'), bmp24(rgba(installerHeader(), 150)));

  const social = png(socialPreview(), 1280);
  writeFileSync(out(`${brand}/social-preview.png`), social);

  writeFileSync(out(brand + '/wordmark.svg'), wordmarkSvg());
  writeFileSync(out(brand + '/wordmark-dark.svg'), wordmarkSvg(true));
  writeFileSync(out(brand + '/wordmark.png'), png(wordmarkSvg(), 1200));

  const site = 'website/noct/assets/brand';
  writeFileSync(out(`${site}/favicon.svg`), markSvg({ detail: 'medium', container: 'squircle' }));
  writeFileSync(out(`${site}/favicon-32.png`), png(markSvg({ detail: 'small', container: 'squircle' }), 32));
  writeFileSync(out(`${site}/apple-touch-icon.png`), png(markSvg({ detail: 'full', container: 'square' }), 180));
  const wordmark = `<g transform="translate(76 66) scale(.36)">${wordmarkSvg().replace(/<svg[^>]*>|<\/svg>/g, '')}</g>`;
  writeFileSync(out(`${site}/og.png`), png(socialSvg(wordmark), 1280));
  writeFileSync(out(`${site}/icon.svg`), markSvg({ detail: 'full', container: 'squircle' }));
  writeFileSync(out(`${site}/logo.svg`), markSvg({ detail: 'full', container: 'circle' }));

  console.log('Brand assets rendered.');
}

main();
