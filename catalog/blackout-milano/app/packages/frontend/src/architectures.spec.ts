import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './generated/architectures.json';
import { options, rounds } from './game';

describe('fifteen self-contained architecture images', () => {
  it('covers exactly five rounds and three alternatives', () => {
    expect(Object.keys(manifest).sort()).toEqual(rounds.flatMap(round => options.map(option => `${round}_${option}`)).sort());
    expect(new Set(Object.values(manifest).map(diagram => diagram.description)).size).toBe(15);
  });

  it.each(rounds)('%s publishes valid labeled SVGs with embedded original Fabric icons', round => {
    for (const option of options) {
      const key: `${typeof round}_${typeof option}` = `${round}_${option}`;
      const diagram = manifest[key];
      expect(diagram.src).toBe(`/architectures/${key}.svg`);
      const raw = readFileSync(resolve('public', 'architectures', `${key}.svg`), 'utf8');
      const document = new DOMParser().parseFromString(raw, 'image/svg+xml');
      expect(document.querySelector('parsererror')).toBeNull();
      expect(document.querySelector('title')?.textContent).toBe(diagram.title);
      expect(document.querySelector('desc')?.textContent).toBe(diagram.description);
      expect(document.querySelector('script')).toBeNull();
      expect(raw).toContain('MIT License');
      const images = document.querySelectorAll('image');
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) {
        expect(image.getAttribute('href')).toMatch(/^data:image\/svg\+xml;base64,/);
        const source = Buffer.from(image.getAttribute('href')!.split(',')[1], 'base64').toString('utf8');
        expect(new DOMParser().parseFromString(source, 'image/svg+xml').querySelector('parsererror')).toBeNull();
        expect(image.getAttribute('width')).toBe(image.getAttribute('height'));
      }
    }
  });

  it('publishes the upstream license alongside the images', () => {
    const license = readFileSync(resolve('public', 'architectures', 'LICENSE-icons.txt'), 'utf8');
    expect(license).toContain('MIT License');
    expect(license).toContain('Microsoft');
  });

  it.each([
    ['A', ['GridIngress', 'GridClean'], 'GridOperational'],
    ['B', ['GridRaw', 'GridNormalized'], 'GridOperational'],
    ['C', ['GridIngress', 'GridNormalized', 'GridCritical'], 'Grid10s'],
  ] as const)('round-one %s distinguishes one Eventhouse, one database, tables and a materialized view', (option, tables, view) => {
    const raw = readFileSync(resolve('public', 'architectures', `round_1_${option}.svg`), 'utf8');
    const svg = new DOMParser().parseFromString(raw, 'image/svg+xml');
    const eventhouses = svg.querySelectorAll('g[data-kind="Eventhouse"]');
    const databases = svg.querySelectorAll('g[data-kind="Database KQL"]');
    expect(eventhouses).toHaveLength(1);
    expect(databases).toHaveLength(1);
    const eventhouse = eventhouses[0];
    const database = databases[0];
    expect(eventhouse.getAttribute('data-name')).toBe('MilanoGrid_EH');
    expect(database.getAttribute('data-name')).toBe('GridOperations');
    expect(database.parentElement).toBe(eventhouse);
    expect(eventhouse.textContent).toContain('Eventhouse: MilanoGrid_EH');
    expect(database.textContent).toContain('Database KQL: GridOperations');
    expect([...database.querySelectorAll('g[data-kind="Tabella"]')].map(n => n.getAttribute('data-name')).sort()).toEqual([...tables].sort());
    const views = database.querySelectorAll('g[data-kind="Vista materializzata"]');
    expect(views).toHaveLength(1);
    expect(views[0].getAttribute('data-name')).toBe(view);
    for (const object of database.querySelectorAll('g[data-kind]')) {
      expect(object.querySelector('image')).toBeNull();
      expect(object.textContent).toContain(object.getAttribute('data-kind'));
      expect(object.parentElement).toBe(database);
    }
    expect(svg.querySelectorAll('image')).toHaveLength(3);
    expect(svg.querySelector('desc')?.textContent).toContain('un database KQL (GridOperations)');
  });

  it.each(rounds.filter(round => round !== 'round_1'))('%s explicitly types and contains items, contents and process steps', round => {
    for (const option of options) {
      const svg = new DOMParser().parseFromString(
        readFileSync(resolve('public', 'architectures', `${round}_${option}.svg`), 'utf8'), 'image/svg+xml');
      const objects = [...svg.querySelectorAll('g[data-kind]')];
      const bounds = (element: Element) => {
        const rect = [...element.children].find(child => child.tagName === 'rect')!;
        return { x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y')),
          w: Number(rect.getAttribute('width')), h: Number(rect.getAttribute('height')) };
      };
      const viewBox = svg.documentElement.getAttribute('viewBox')!.split(' ').map(Number);
      expect(objects.length).toBeGreaterThan(5);
      expect(new Set(objects.map(object => object.getAttribute('data-node'))).size).toBe(objects.length);
      for (const object of objects) {
        expect(object.textContent).toContain(object.getAttribute('data-kind'));
        const b = bounds(object);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.y).toBeGreaterThanOrEqual(60);
        expect(b.x + b.w).toBeLessThanOrEqual(viewBox[2]);
        expect(b.y + b.h).toBeLessThan(viewBox[3]);
        if (object.getAttribute('data-role') === 'content') expect(object.querySelector('image')).toBeNull();
        const parent = object.parentElement!;
        if (parent.tagName === 'g') {
          const p = bounds(parent);
          expect(b.x).toBeGreaterThanOrEqual(p.x + 16);
          expect(b.y).toBeGreaterThanOrEqual(p.y + 70);
          expect(b.x + b.w).toBeLessThanOrEqual(p.x + p.w - 16);
          expect(b.y + b.h).toBeLessThanOrEqual(p.y + p.h - 16);
        }
      }
      const leaves = objects.filter(object => !object.querySelector('g[data-kind]'));
      for (const [i, a] of leaves.entries()) {
        for (const b of leaves.slice(i + 1)) {
          const x = bounds(a), y = bounds(b);
          expect(x.x < y.x + y.w && x.x + x.w > y.x && x.y < y.y + y.h && x.y + x.h > y.y).toBe(false);
        }
      }
      for (const edge of svg.querySelectorAll('path[data-from]')) {
        expect(svg.querySelector(`[data-node="${edge.getAttribute('data-from')}"]`)).not.toBeNull();
        expect(svg.querySelector(`[data-node="${edge.getAttribute('data-to')}"]`)).not.toBeNull();
        expect(edge.querySelector('title')?.textContent).toBeTruthy();
      }
    }
  });

  it.each(options)('round-two %s separates the database/table from Queryset/query and its result', option => {
    const svg = new DOMParser().parseFromString(readFileSync(resolve('public', 'architectures', `round_2_${option}.svg`), 'utf8'), 'image/svg+xml');
    expect(svg.querySelectorAll('[data-kind="Eventhouse"] > [data-kind="Database KQL"] > [data-kind="Tabella"][data-name="GridTelemetry"]')).toHaveLength(1);
    expect(svg.querySelectorAll('[data-kind="KQL Queryset"][data-name="EmergencyAnalysis"] > [data-kind="Query KQL"]')).toHaveLength(1);
    expect(svg.querySelectorAll('[data-kind="Risultato query"]')).toHaveLength(1);
    if (option === 'C') expect(svg.querySelector('[data-kind="Verifica applicativa"]')?.textContent).toContain('AssetId non basta');
  });

  it.each(options)('round-three %s separates notebook items from pipeline activities and waits for the ForEach', option => {
    const svg = new DOMParser().parseFromString(readFileSync(resolve('public', 'architectures', `round_3_${option}.svg`), 'utf8'), 'image/svg+xml');
    expect([...svg.querySelectorAll('[data-kind="Lakehouse"] > [data-kind="Tabella"]')].map(n => n.getAttribute('data-name')).sort())
      .toEqual(['asset_dependencies', 'recovery_plans', 'recovery_runs']);
    const pipeline = svg.querySelector('[data-kind="Data Pipeline"]')!;
    expect(pipeline.querySelectorAll('[data-kind="Attivita Notebook"]')).toHaveLength(3);
    expect(pipeline.querySelectorAll('[data-kind="Attivita ForEach"] > [data-kind="Attivita Notebook"]')).toHaveLength(1);
    expect(pipeline.querySelector('[data-kind="Notebook"]')).toBeNull();
    expect([...svg.querySelectorAll('[data-kind="Notebook"]')].map(n => n.getAttribute('data-name')).sort())
      .toEqual(['PlanRecovery', 'ValidateRecoveryStep']);
    expect(svg.querySelector('path[data-from="foreach"][data-to="finish"] title')?.textContent).toBe('Dopo tutte le iterazioni');
    expect(svg.querySelector('path[data-from="iteration"][data-to="finish"]')).toBeNull();
  });

  it.each(options)('round-four %s keeps four tables in one Lakehouse and the objective inside the Notebook', option => {
    const svg = new DOMParser().parseFromString(readFileSync(resolve('public', 'architectures', `round_4_${option}.svg`), 'utf8'), 'image/svg+xml');
    expect(svg.querySelectorAll('[data-kind="Lakehouse"]')).toHaveLength(1);
    expect([...svg.querySelectorAll('[data-kind="Lakehouse"] > [data-kind="Tabella"]')].map(n => n.getAttribute('data-name')).sort())
      .toEqual(['asset_dependencies', 'critical_services', 'districts', 'recovery_allocations']);
    expect(svg.querySelectorAll('[data-kind="Notebook"][data-name="AllocateEmergencyPower"] > [data-kind="Logica applicativa"]')).toHaveLength(1);
    expect(svg.querySelectorAll('[data-kind="Risultato del modello"]')).toHaveLength(1);
    expect(svg.querySelector('[data-kind="Logica applicativa"]')?.textContent).toContain('Budget energetico: 100');
  });

  it.each(options)('boss %s distinguishes rules, activities, policies, tables and human approval', option => {
    const svg = new DOMParser().parseFromString(readFileSync(resolve('public', 'architectures', `boss_${option}.svg`), 'utf8'), 'image/svg+xml');
    expect(svg.querySelectorAll('[data-kind="Activator"] > [data-kind="Regola Activator"]')).toHaveLength(1);
    expect(svg.querySelector('[data-kind="Activator"] image')).toBeNull();
    expect(svg.querySelectorAll('[data-kind="Data Pipeline"] > [data-kind="Attivita Notebook"]')).toHaveLength(1);
    expect(svg.querySelectorAll('[data-kind="Notebook"] > [data-kind="Logica applicativa"]')).toHaveLength(1);
    expect(svg.querySelectorAll('[data-kind="Lakehouse"]')).toHaveLength(1);
    expect([...svg.querySelectorAll('[data-kind="Lakehouse"] > [data-kind="Tabella"]')].map(n => n.getAttribute('data-name')).sort())
      .toEqual(['action_audit', 'action_catalog', 'action_requests']);
    if (option === 'C') {
      expect(svg.querySelector('path[data-from="rule"][data-to="activity"]')).toBeNull();
      expect(svg.querySelector('path[data-from="rule"][data-to="notify"]')).not.toBeNull();
      expect(svg.querySelector('path[data-from="human"][data-to="activity"]')).not.toBeNull();
      expect(svg.querySelector('[data-kind="Notifica"]')?.textContent).toContain('Non e una approvazione');
      expect(svg.querySelector('[data-kind="Processo umano"]')?.textContent).toContain('Processo da implementare');
    }
  });
});
