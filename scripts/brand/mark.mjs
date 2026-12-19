import { readFileSync } from 'node:fs';

const asset = (name) => readFileSync(new URL('./source/' + name + '.svg', import.meta.url), 'utf8').trim();
const icon = asset('icon');
const mark = asset('mark');
const wordmark = asset('wordmark');
const body = (svg) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
export const palette = { skyTop: '#101512', skyHorizon: '#1D2922', halo: '#A3D9B4', star: '#D8E5D9' };
export const detailFor = (size) => (size < 48 ? 'small' : 'full');

export function wordmarkSvg(dark = false) {
  return dark ? wordmark.replaceAll('#D8E5D9', '#101512').replaceAll('#A3D9B4', '#286943') : wordmark;
}

export function markBody({ container = 'squircle', detail = 'full', id = 'noct' } = {}) {
  if (container === 'none') return '<g transform="scale(8)">' + body(mark) + '</g>';
  const radius = container === 'circle' ? 512 : container === 'square' ? 0 : 230;
  if (detail === 'small')
    return (
      '<rect width="1024" height="1024" rx="' +
      radius +
      '" fill="#101512"/><g transform="translate(128 128) scale(6)">' +
      body(mark) +
      '</g>'
    );
  const art = body(icon)
    .replace(/id="/g, 'id="' + id + '-')
    .replaceAll('url(#', 'url(#' + id + '-');
  if (container === 'square') return art.replace(/rx="[0-9]+"/g, 'rx="0"');
  if (container === 'circle')
    return (
      '<clipPath id="' +
      id +
      '-round"><circle cx="512" cy="512" r="512"/></clipPath><g clip-path="url(#' +
      id +
      '-round)">' +
      art +
      '</g>'
    );
  return art;
}

export function markSvg(options = {}) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">' +
    markBody(options) +
    '</svg>'
  );
}

export function trayTemplateSvg(running = false, update = false, template = false) {
  const shape = body(mark).replace('#A3D9B4', template ? '#000000' : running ? '#B8FACD' : '#829D8C');
  const halo = running && !template ? '<g filter="url(#halo)" opacity=".8">' + shape + '</g>' : '';
  const dot = update ? '<circle cx="108" cy="20" r="16" fill="' + (template ? '#000000' : '#D8E5D9') + '"/>' : '';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><filter id="halo"><feGaussianBlur stdDeviation="5"/></filter><mask id="cut"><rect width="128" height="128" fill="white"/><circle cx="108" cy="20" r="23" fill="black"/></mask></defs><g ' +
    (update ? 'mask="url(#cut)"' : '') +
    '>' +
    halo +
    shape +
    '</g>' +
    dot +
    '</svg>'
  );
}
