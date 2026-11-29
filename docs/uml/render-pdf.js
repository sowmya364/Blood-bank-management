// Renders all eight StarUML diagrams in BloodBank-UML-Diagrams.mdj to one PDF.
// Uses the locally installed Chrome/Edge headless printer; no npm packages needed.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const mdjPath = path.join(__dirname, 'BloodBank-UML-Diagrams.mdj');
const htmlPath = path.join(__dirname, 'BloodBank-UML-Diagrams.html');
const pdfPath = path.join(__dirname, 'BloodBank-UML-Diagrams.pdf');

const project = JSON.parse(fs.readFileSync(mdjPath, 'utf8'));
const byId = new Map();
function walk(o, fn) {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach(x => walk(x, fn)); return; }
  fn(o);
  Object.values(o).forEach(v => walk(v, fn));
}
walk(project, o => { if (o._id) byId.set(o._id, o); });

const diagrams = [];
walk(project, o => { if (o.ownedViews && o.name) diagrams.push(o); });
diagrams.sort((a, b) => a.name.localeCompare(b.name));
if (diagrams.length !== 8) throw new Error('Expected 8 diagrams, found ' + diagrams.length);

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function visibleTexts(v) {
  const out = [];
  walk(v.subViews || [], o => {
    if (o.text && o.visible !== false) out.push(o.text);
    if (o._type === 'ERDColumnView' && o.model && o.model.$ref) {
      const c = byId.get(o.model.$ref);
      if (c && c._type === 'ERDColumn') {
        out.push(`${c.name} : ${c.type}${c.length ? '(' + c.length + ')' : ''}${c.primaryKey ? ' PK' : ''}`);
      }
    }
  });
  return out;
}
function edgeText(v) {
  const labels = [];
  walk(v.subViews || [], o => {
    if (o._type === 'EdgeLabelView' && o.text && o.visible !== false) labels.push(o.text);
  });
  if (labels.length) return labels.join(' ');
  const m = v.model && v.model.$ref ? byId.get(v.model.$ref) : null;
  return m && m.name ? m.name : '';
}
function modelOf(v) {
  return v.model && v.model.$ref ? byId.get(v.model.$ref) : null;
}
function pointsOf(v) {
  if (!v.points) return [];
  return String(v.points).split(';').map(p => p.split(':').map(Number)).filter(p => p.length === 2 && !isNaN(p[0]) && !isNaN(p[1]));
}
function isEdge(v) { return Array.isArray(v.ownedViews) ? false : typeof v.points === 'string'; }

function bounds(d) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const include = (x, y) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const v of d.ownedViews) {
    if (v.left != null && v.top != null) {
      include(v.left, v.top);
      include(v.left + (v.width || 0), v.top + (v.height || 0));
    }
    for (const p of pointsOf(v)) include(p[0], p[1]);
  }
  const pad = 35;
  return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
}

const fills = {
  UMLClassView: '#ffffff', UMLEnumerationView: '#fff8e1', UMLComponentView: '#e8f4fd',
  UMLNodeView: '#eaf7ea', UMLActionView: '#f7f7ff', UMLStateView: '#fff4e5',
  ERDEntityView: '#ffffff', UMLUseCaseView: '#fffdf2', UMLSeqLifelineView: '#ffffff',
  UMLNoteView: '#fff9c4', UMLUseCaseSubjectView: '#fafafa'
};
const arrowTypes = new Set([
  'UMLDependencyView', 'UMLIncludeView', 'UMLControlFlowView', 'UMLTransitionView',
  'UMLSeqMessageView', 'UMLGeneralizationView', 'UMLNoteLinkView'
]);
function strokeFor(type) {
  if (type === 'UMLIncludeView') return '#7b1fa2';
  if (type === 'UMLDependencyView') return '#1565c0';
  if (type === 'UMLControlFlowView') return '#2e7d32';
  if (type === 'UMLTransitionView') return '#ef6c00';
  if (type === 'UMLSeqMessageView') return '#37474f';
  return '#455a64';
}

function renderEdge(v) {
  const pts = pointsOf(v);
  if (pts.length < 2) return '';
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  const color = strokeFor(v._type);
  const marker = arrowTypes.has(v._type) ? ' marker-end="url(#arrow)"' : '';
  const mid = pts[Math.floor((pts.length - 1) / 2)];
  const next = pts[Math.min(pts.length - 1, Math.floor((pts.length - 1) / 2) + 1)];
  const tx = pts.length === 2 ? (pts[0][0] + pts[1][0]) / 2 : (mid[0] + next[0]) / 2;
  const ty = pts.length === 2 ? (pts[0][1] + pts[1][1]) / 2 : (mid[1] + next[1]) / 2;
  const text = edgeText(v);
  const label = text
    ? `<rect x="${tx - Math.max(18, text.length * 3.1)}" y="${ty - 12}" width="${Math.max(36, text.length * 6.2)}" height="14" fill="#ffffff" opacity="0.9"/>` +
      `<text x="${tx}" y="${ty - 2}" text-anchor="middle" font-size="10" fill="${color}">${esc(text)}</text>`
    : '';
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.4"${marker}/>${label}`;
}

function linesText(lines, x, y, w, h, anchor = 'start', fontSize = 11) {
  return lines.slice(0, Math.max(1, Math.floor((h - 12) / 13))).map((t, i) =>
    `<text x="${anchor === 'middle' ? x + w / 2 : x + 7}" y="${y + 16 + i * 13}" ` +
    `text-anchor="${anchor}" font-size="${fontSize}" fill="#263238">${esc(t)}</text>`
  ).join('');
}

function renderNode(v) {
  const x = v.left || 0, y = v.top || 0, w = v.width || 0, h = v.height || 0;
  const texts = visibleTexts(v);
  const m = modelOf(v);
  const name = texts[0] || (m && m.name) || '';
  if (v._type === 'UMLActorView') {
    const cx = x + w / 2;
    return `<g><circle cx="${cx}" cy="${y + 17}" r="8" fill="none" stroke="#37474f" stroke-width="1.5"/>` +
      `<line x1="${cx}" y1="${y + 25}" x2="${cx}" y2="${y + 52}" stroke="#37474f" stroke-width="1.5"/>` +
      `<line x1="${cx - 16}" y1="${y + 35}" x2="${cx + 16}" y2="${y + 35}" stroke="#37474f" stroke-width="1.5"/>` +
      `<line x1="${cx}" y1="${y + 52}" x2="${cx - 14}" y2="${y + 72}" stroke="#37474f" stroke-width="1.5"/>` +
      `<line x1="${cx}" y1="${y + 52}" x2="${cx + 14}" y2="${y + 72}" stroke="#37474f" stroke-width="1.5"/>` +
      `<text x="${cx}" y="${y + h - 4}" text-anchor="middle" font-size="11" fill="#263238">${esc(name)}</text></g>`;
  }
  if (v._type === 'UMLUseCaseView') {
    return `<g><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="#fffdf2" stroke="#455a64" stroke-width="1.3"/>` +
      `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="11" fill="#263238">${esc(name)}</text></g>`;
  }
  if (v._type === 'UMLSeqLifelineView') {
    const line = (v.subViews || []).find(s => s._type === 'UMLLinePartView');
    const lx = line ? line.left : x + w / 2;
    const ly = line ? line.top : y + 40;
    const lh = line ? line.height : h - 40;
    return `<g><rect x="${x}" y="${y}" width="${w}" height="42" fill="#eceff1" stroke="#455a64" stroke-width="1.3"/>` +
      `<text x="${x + w / 2}" y="${y + 25}" text-anchor="middle" font-size="11" font-weight="bold" fill="#263238">${esc(name)}</text>` +
      `<line x1="${lx}" y1="${ly}" x2="${lx}" y2="${ly + lh}" stroke="#78909c" stroke-width="1.2" stroke-dasharray="5 4"/></g>`;
  }
  if (v._type === 'UMLControlNodeView') {
    if (m && m._type === 'UMLDecisionNode') {
      const cx = x + w / 2, cy = y + h / 2;
      return `<g><polygon points="${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}" fill="#ffffff" stroke="#37474f" stroke-width="1.4"/>` +
        `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="9" fill="#263238">${esc(m.name || '')}</text></g>`;
    }
    const cx = x + w / 2, cy = y + h / 2;
    const isFinal = m && m._type === 'UMLActivityFinalNode';
    return `<g><circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) / 2}" fill="#263238" stroke="#263238" stroke-width="1.4"/>` +
      (isFinal ? `<circle cx="${cx}" cy="${cy}" r="${Math.min(w, h) / 2 + 4}" fill="none" stroke="#263238" stroke-width="1.2"/>` : '') +
      `<text x="${cx}" y="${y - 6}" text-anchor="middle" font-size="9" fill="#263238">${esc(m && m.name ? m.name : '')}</text></g>`;
  }
  if (v._type === 'UMLPseudostateView' || v._type === 'UMLFinalStateView') {
    const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2;
    const isFinal = v._type === 'UMLFinalStateView';
    return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${isFinal ? 'none' : '#263238'}" stroke="#263238" stroke-width="1.4"/>` +
      (isFinal ? `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" stroke="#263238" stroke-width="1.2"/>` : '') + `</g>`;
  }
  if (v._type === 'UMLNoteView') {
    return `<g><path d="M${x},${y} L${x + w - 16},${y} L${x + w},${y + 16} L${x + w},${y + h} L${x},${y + h} Z" fill="#fff9c4" stroke="#f9a825" stroke-width="1.2"/>` +
      linesText(texts, x + 2, y, w - 4, h, 'start', 10) + `</g>`;
  }
  const fill = fills[v._type] || '#ffffff';
  const rx = v._type === 'UMLUseCaseSubjectView' ? '0' : '5';
  const body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="#546e7a" stroke-width="1.3"/>`;
  if (v._type === 'UMLUseCaseSubjectView') {
    return `<g>${body}<text x="${x + 10}" y="${y + 20}" font-size="12" font-weight="bold" fill="#37474f">${esc(name)}</text></g>`;
  }
  return `<g>${body}${linesText(texts, x, y, w, h, 'start', 10.5)}</g>`;
}

function svgFor(d) {
  const b = bounds(d);
  const views = d.ownedViews;
  const background = views.filter(v => v._type === 'UMLUseCaseSubjectView');
  const edges = views.filter(isEdge);
  const nodes = views.filter(v => !isEdge(v) && v._type !== 'UMLUseCaseSubjectView');
  const body = [
    ...background.map(renderNode),
    ...edges.map(renderEdge),
    ...nodes.map(renderNode)
  ].join('\n');
  return `<svg viewBox="${b.x} ${b.y} ${b.w} ${b.h}" preserveAspectRatio="xMidYMid meet">` +
    `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    `<path d="M 0 0 L 10 5 L 0 10 z" fill="#455a64"/></marker></defs>${body}</svg>`;
}

const pages = diagrams.map(d => `<section class="page"><h1>${esc(d.name)}</h1>${svgFor(d)}<div class="foot">LifeLine Blood Bank Management System — generated from BloodBank-UML-Diagrams.mdj</div></section>`).join('\n');
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Blood Bank UML Diagrams</title><style>
@page { size: A3 landscape; margin: 10mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; font-family: Arial, Segoe UI, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { height: 277mm; padding: 2mm 4mm; page-break-after: always; overflow: hidden; }
.page:last-child { page-break-after: auto; }
h1 { margin: 0 0 2mm; font-size: 15px; color: #0d47a1; }
svg { width: 100%; height: 258mm; display: block; }
.foot { font-size: 9px; color: #607d8b; text-align: right; }
</style></head><body>${pages}</body></html>`;
fs.writeFileSync(htmlPath, html, 'utf8');

const candidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];
const browser = candidates.find(p => fs.existsSync(p));
if (!browser) throw new Error('Chrome or Edge was not found for PDF printing.');
const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');
const result = spawnSync(browser, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer',
  `--print-to-pdf=${pdfPath}`, fileUrl
], { encoding: 'utf8', timeout: 180000 });
if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size < 1000) {
  throw new Error('PDF was not created. ' + (result.stderr || result.error || '').toString());
}
console.log('WROTE', htmlPath);
console.log('WROTE', pdfPath, fs.statSync(pdfPath).size + ' bytes');
console.log('PAGES', diagrams.length);
