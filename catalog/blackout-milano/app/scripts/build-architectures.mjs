import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { architectures } from './architecture-model.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'packages/frontend/public/architectures');
const generated = resolve(root, 'packages/frontend/src/generated');
const iconNames = {
  stream: 'eventstream', eventhouse: 'event_house', db: 'kql_database',
  query: 'kql_queryset', lakehouse: 'lakehouse', notebook: 'notebook', pipeline: 'pipeline',
};
const icons = Object.fromEntries(Object.entries(iconNames).map(([key, name]) =>
  [key, readFileSync(resolve(root, `public-icons/${name}_48_item.svg`)).toString('base64')]));
const license = readFileSync(resolve(root, 'public-icons/LICENSE'), 'utf8');
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const wrap = (text) => text.match(/.{1,118}(?:\s|$)/g)?.map(line => line.trim()) ?? [text];
const manifest = {};
const mermaid = ['flowchart TB'];
const seen = new Set();
mkdirSync(output, { recursive: true });
mkdirSync(generated, { recursive: true });

for (const [index, graph] of architectures.entries()) {
  if (!/^(round_[1-4]|boss)_[ABC]$/.test(graph.id) || seen.has(graph.id)) throw new Error(`Invalid/duplicate architecture ${graph.id}`);
  seen.add(graph.id);
  if (graph.groups) {
    const result = renderStructured(graph, index);
    mermaid.push(...result.mermaid);
    writeFileSync(resolve(output, `${graph.id}.svg`), result.svg);
    manifest[graph.id] = { title: graph.title, description: graph.description, src: `/architectures/${graph.id}.svg` };
    continue;
  }
  const nodes = new Map(graph.nodes.map(n => [n.id, n]));
  if (nodes.size !== graph.nodes.length) throw new Error(`Duplicate nodes in ${graph.id}`);
  for (const n of graph.nodes) {
    if (!/^[a-z]+$/.test(n.id) || !Number.isInteger(n.col) || n.col < 0 || n.col > 3 || ![0, 1].includes(n.row)) throw new Error(`Invalid node in ${graph.id}`);
    if (n.label.length > 30 || n.detail.length > 35 || (n.icon && !icons[n.icon])) throw new Error(`Invalid label/icon in ${graph.id}`);
    if (n.objectType && (!['Tabella', 'Vista materializzata'].includes(n.objectType) || n.icon || !graph.database)) throw new Error(`Invalid database object in ${graph.id}`);
    if (graph.database && (n.objectType ? n.col < 2 : n.col >= 2)) throw new Error(`Node outside its hierarchy in ${graph.id}`);
  }
  const height = graph.database ? 590 : graph.nodes.some(n => n.row === 1) ? 520 : 330;
  const box = n => ({ x: 48 + n.col * 270, y: (graph.database ? 164 : 100) + n.row * 190 });
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="${height}" viewBox="0 0 1120 ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">${escape(graph.title)}</title><desc id="description">${escape(graph.description)}</desc>`,
    `<metadata>Source: official - https://learn.microsoft.com/en-us/fabric/fundamentals/icons - Microsoft Fabric icons, unchanged. ${escape(license)}</metadata>`,
    '<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#087c6c"/></marker></defs>',
    '<rect width="100%" height="100%" rx="16" fill="#ffffff"/>',
    `<text x="48" y="38" font-family="Segoe UI, sans-serif" font-size="21" font-weight="600" fill="#000000">${escape(graph.title)}</text>`,
  ];
  mermaid.push(`subgraph d${index}["${graph.title}"]`, 'direction LR');
  const mermaidNode = n => `d${index}${n.id}["${n.objectType ? `${n.objectType}<br/>` : ''}${n.label}<br/>${n.detail}"]`;
  if (graph.database) {
    mermaid.push(`subgraph d${index}eh["Eventhouse: MilanoGrid_EH"]`, 'direction TB',
      `subgraph d${index}db["Database KQL: GridOperations"]`, 'direction LR');
    mermaid.push(...graph.nodes.filter(n => n.objectType).map(mermaidNode), 'end', 'end');
    mermaid.push(...graph.nodes.filter(n => !n.objectType).map(mermaidNode));
  } else {
    mermaid.push(...graph.nodes.map(mermaidNode));
  }
  for (const [from, to] of graph.edges) {
    const a = nodes.get(from), b = nodes.get(to);
    if (!a || !b || from === to) throw new Error(`Invalid edge in ${graph.id}`);
    const p = box(a), q = box(b);
    let path;
    if (a.col === b.col) {
      const down = b.row > a.row;
      path = `M${p.x + 109},${p.y + (down ? 112 : 0)} V${q.y + (down ? 0 : 112)}`;
    } else {
      const right = b.col > a.col;
      const start = p.x + (right ? 218 : 0), end = q.x + (right ? 0 : 218);
      const mid = (start + end) / 2;
      path = `M${start},${p.y + 56} H${mid} V${q.y + 56} H${end}`;
    }
    parts.push(`<path d="${path}" fill="none" stroke="#087c6c" stroke-width="2.5" marker-end="url(#arrow)"/>`);
    mermaid.push(`d${index}${from} --> d${index}${to}`);
  }
  const databaseParts = [];
  for (const n of graph.nodes) {
    const p = box(n);
    const target = n.objectType ? databaseParts : parts;
    const fill = n.objectType === 'Tabella' ? '#eef6fc' : n.objectType ? '#f4f0fa' : '#f3f8f6';
    const stroke = n.objectType === 'Tabella' ? '#0078d4' : n.objectType ? '#5c2d91' : '#accdc4';
    if (n.objectType) target.push(`<g data-kind="${n.objectType}" data-name="${escape(n.label)}">`);
    target.push(`<rect x="${p.x}" y="${p.y}" width="218" height="112" rx="12" fill="${fill}" stroke="${stroke}"/>`);
    if (n.icon) target.push(`<image x="${p.x + 93}" y="${p.y + 12}" width="32" height="32" preserveAspectRatio="xMidYMid meet" href="data:image/svg+xml;base64,${icons[n.icon]}"/>`);
    if (n.objectType) target.push(`<text x="${p.x + 109}" y="${p.y + 29}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="13" fill="#000000">${n.objectType}</text>`);
    target.push(`<text x="${p.x + 109}" y="${p.y + 67}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="14" font-weight="600" fill="#000000">${escape(n.label)}</text>`);
    target.push(`<text x="${p.x + 109}" y="${p.y + 90}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="11" fill="#000000">${escape(n.detail)}</text>`);
    if (n.objectType) target.push('</g>');
  }
  if (graph.database) parts.push(
    '<g data-kind="Eventhouse" data-name="MilanoGrid_EH">',
    '<rect x="556" y="56" width="550" height="450" rx="16" fill="none" stroke="#087c6c" stroke-width="2"/>',
    `<image x="572" y="68" width="24" height="24" href="data:image/svg+xml;base64,${icons.eventhouse}"/>`,
    '<text x="604" y="85" font-family="Segoe UI, sans-serif" font-size="15" font-weight="600" fill="#000000">Eventhouse: MilanoGrid_EH</text>',
    '<g data-kind="Database KQL" data-name="GridOperations">',
    '<rect x="572" y="106" width="518" height="384" rx="12" fill="none" stroke="#0078d4" stroke-width="2"/>',
    `<image x="588" y="120" width="24" height="24" href="data:image/svg+xml;base64,${icons.db}"/>`,
    '<text x="620" y="137" font-family="Segoe UI, sans-serif" font-size="15" font-weight="600" fill="#000000">Database KQL: GridOperations</text>',
    ...databaseParts, '</g>', '</g>',
  );
  for (const [line, text] of wrap(graph.description).entries()) parts.push(`<text x="48" y="${height - 50 + line * 20}" font-family="Segoe UI, sans-serif" font-size="14" fill="#000000">${escape(text)}</text>`);
  parts.push('</svg>');
  mermaid.push('end');
  const filename = `${graph.id}.svg`;
  writeFileSync(resolve(output, filename), parts.join('\n') + '\n');
  manifest[graph.id] = { title: graph.title, description: graph.description, src: `/architectures/${filename}` };
}
if (seen.size !== 15) throw new Error('Exactly fifteen architecture images are required');
writeFileSync(resolve(output, 'LICENSE-icons.txt'), license);
writeFileSync(resolve(generated, 'architectures.json'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(resolve(root, 'scripts/architectures.mmd'), mermaid.join('\n') + '\n');
console.log('Generated 15 self-contained SVGs, icon license, manifest and Mermaid catalog.');

function renderStructured(graph, index) {
  const itemIcons = {
    Eventhouse: 'eventhouse', 'Database KQL': 'db', 'KQL Queryset': 'query',
    Lakehouse: 'lakehouse', Notebook: 'notebook', 'Data Pipeline': 'pipeline', Activator: null,
  };
  const contentKinds = ['Tabella', 'Query KQL', 'Risultato query', 'Verifica applicativa',
    'Attivita Notebook', 'Attivita ForEach', 'Logica applicativa', 'Risultato del modello',
    'Regola Activator', 'Esecuzione autorizzata', 'Notifica', 'Processo umano'];
  const objects = [...graph.groups, ...graph.nodes];
  const byId = new Map(objects.map(o => [o.id, o]));
  const groups = new Map(graph.groups.map(o => [o.id, o]));
  const isItem = o => Object.hasOwn(itemIcons, o.kind);
  if (byId.size !== objects.length) throw new Error(`Duplicate hierarchy ID in ${graph.id}`);
  for (const o of objects) {
    if (!/^[a-z]+$/.test(o.id) || !o.label || o.label.length > 30 || (o.detail?.length ?? 0) > 35 ||
      (!isItem(o) && !contentKinds.includes(o.kind)) ||
      (isItem(o) ? o.icon !== itemIcons[o.kind] : o.icon !== null) ||
      (o.parent && !groups.has(o.parent))) throw new Error(`Invalid hierarchy object ${graph.id}/${o.id}`);
    if (!groups.has(o.id) && (!Number.isInteger(o.col) || o.col < 0 || o.col > 3 ||
      !Number.isInteger(o.row) || o.row < 0 || o.row > 3)) throw new Error(`Invalid position ${graph.id}/${o.id}`);
  }
  const depth = (o, ancestors = new Set()) => {
    if (ancestors.has(o.id)) throw new Error(`Cyclic hierarchy in ${graph.id}`);
    return o.parent ? 1 + depth(byId.get(o.parent), new Set([...ancestors, o.id])) : 1;
  };
  const baseY = 100 + 70 * Math.max(...graph.groups.map(g => depth(g)));
  const boxes = new Map();
  for (const n of graph.nodes) boxes.set(n.id, { x: 48 + n.col * 270, y: baseY + n.row * 240, w: 218, h: 112 });
  const measure = g => {
    if (boxes.has(g.id)) return boxes.get(g.id);
    const children = objects.filter(o => o.parent === g.id);
    if (!children.length) throw new Error(`Empty container ${graph.id}/${g.id}`);
    const bounds = children.map(o => groups.has(o.id) ? measure(o) : boxes.get(o.id));
    const x = Math.min(...bounds.map(b => b.x)) - 16;
    const y = Math.min(...bounds.map(b => b.y)) - 70;
    const box = { x, y, w: Math.max(...bounds.map(b => b.x + b.w)) - x + 16,
      h: Math.max(...bounds.map(b => b.y + b.h)) - y + 16 };
    boxes.set(g.id, box);
    return box;
  };
  graph.groups.forEach(measure);
  for (const b of boxes.values()) if (b.x < 0 || b.x + b.w > 1120 || b.y < 60) throw new Error(`Hierarchy exceeds canvas in ${graph.id}`);
  const lines = wrap(graph.description);
  const bottom = Math.max(...[...boxes.values()].map(b => b.y + b.h));
  const height = bottom + 70 + lines.length * 20;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="${height}" viewBox="0 0 1120 ${height}" role="img" aria-labelledby="title description">`,
    `<title id="title">${escape(graph.title)}</title><desc id="description">${escape(graph.description)}</desc>`,
    `<metadata>Source: official - https://learn.microsoft.com/en-us/fabric/fundamentals/icons - Microsoft Fabric icons, unchanged. ${escape(license)}</metadata>`,
    '<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#087c6c"/></marker></defs>',
    '<rect width="100%" height="100%" rx="16" fill="#ffffff"/>',
    `<text x="48" y="38" font-family="Segoe UI, sans-serif" font-size="21" font-weight="600" fill="#000000">${escape(graph.title)}</text>`,
  ];
  for (const [from, to, label, viaX, anchor] of graph.edges) {
    const a = boxes.get(from), b = boxes.get(to);
    if (!a || !b || from === to || !label || (viaX !== undefined && (!Number.isFinite(viaX) || viaX < 0 || viaX > 1120)) ||
      (anchor !== undefined && anchor !== 'bottom')) throw new Error(`Invalid hierarchy edge in ${graph.id}`);
    const ax = a.x + a.w / 2, bx = b.x + b.w / 2;
    let path;
    if (ax === bx) {
      const down = b.y > a.y;
      path = `M${ax},${a.y + (down ? a.h : 0)} V${b.y + (down ? 0 : b.h)}`;
    } else {
      const right = bx > ax;
      const start = anchor === 'bottom' ? ax : a.x + (right ? a.w : 0);
      const end = b.x + (right ? 0 : b.w);
      const mid = viaX ?? (start + end) / 2;
      path = `M${start},${a.y + (anchor === 'bottom' ? a.h : a.h / 2)} H${mid} V${b.y + b.h / 2} H${end}`;
    }
    parts.push(`<path data-from="${from}" data-to="${to}" d="${path}" fill="none" stroke="#087c6c" stroke-width="2.5" marker-end="url(#arrow)"><title>${escape(label)}</title></path>`);
  }
  const mermaidLines = [`subgraph d${index}["${graph.title}"]`, 'direction LR'];
  const draw = o => {
    const b = boxes.get(o.id);
    const group = groups.has(o.id);
    const table = o.kind === 'Tabella';
    const activity = o.kind.startsWith('Attivita') || o.kind === 'Regola Activator';
    const fill = table ? '#eef6fc' : activity ? '#fff4ce' : o.kind === 'Logica applicativa' || o.kind === 'Query KQL' ? '#f4f0fa' : '#f3f8f6';
    const stroke = table ? '#0078d4' : activity ? '#bd7a00' : isItem(o) ? '#087c6c' : '#799a93';
    parts.push(`<g data-kind="${escape(o.kind)}" data-name="${escape(o.label)}" data-node="${o.id}" data-role="${isItem(o) ? 'item' : 'content'}">`,
      `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="12" fill="${group ? 'none' : fill}" stroke="${stroke}" stroke-width="${group ? 2 : 1}"/>`);
    if (o.icon) parts.push(`<image x="${b.x + 12}" y="${b.y + 10}" width="24" height="24" href="data:image/svg+xml;base64,${icons[o.icon]}"/>`);
    const kindX = group || o.icon ? b.x + (o.icon ? 44 : 16) : b.x + b.w / 2;
    parts.push(`<text x="${kindX}" y="${b.y + 27}" text-anchor="${group || o.icon ? 'start' : 'middle'}" font-family="Segoe UI, sans-serif" font-size="13" fill="#000000">${escape(o.kind)}</text>`);
    parts.push(`<text x="${group ? b.x + 16 : b.x + b.w / 2}" y="${b.y + (group ? 50 : 67)}" text-anchor="${group ? 'start' : 'middle'}" font-family="Segoe UI, sans-serif" font-size="14" font-weight="600" fill="#000000">${escape(o.label)}</text>`);
    if (group) {
      mermaidLines.push(`subgraph d${index}${o.id}["${o.kind}<br/>${o.label}"]`, 'direction TB');
      objects.filter(child => child.parent === o.id).forEach(draw);
      mermaidLines.push('end');
    } else {
      parts.push(`<text x="${b.x + b.w / 2}" y="${b.y + 90}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="11" fill="#000000">${escape(o.detail)}</text>`);
      mermaidLines.push(`d${index}${o.id}["${o.kind}<br/>${o.label}<br/>${o.detail}"]`);
    }
    parts.push('</g>');
  };
  objects.filter(o => !o.parent).forEach(draw);
  for (const [from, to, label] of graph.edges) mermaidLines.push(`d${index}${from} -->|${label}| d${index}${to}`);
  mermaidLines.push('end');
  for (const [i, line] of lines.entries()) parts.push(`<text x="48" y="${bottom + 45 + i * 20}" font-family="Segoe UI, sans-serif" font-size="14" fill="#000000">${escape(line)}</text>`);
  parts.push('</svg>');
  return { svg: parts.join('\n') + '\n', mermaid: mermaidLines };
}
