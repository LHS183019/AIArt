import layoutJson from './layout.json';
import exhibitsJson from './exhibits.json';
import type { Exhibit, ExhibitsData, Layout, Position2, Position3, Wall } from '../types';

function fail(where: string, message: string): never {
  throw new Error(`${where}: ${message}`);
}
function object(value: unknown, where: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return fail(where, 'expected object');
  return value as Record<string, unknown>;
}
function string(value: unknown, where: string): string {
  if (typeof value !== 'string' || !value.trim()) return fail(where, 'expected non-empty string');
  return value;
}
function positive(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return fail(where, 'expected positive finite number');
  return value;
}
function tuple(value: unknown, length: 2, where: string): Position2;
function tuple(value: unknown, length: 3, where: string): Position3;
function tuple(value: unknown, length: number, where: string): Position2 | Position3 {
  if (!Array.isArray(value) || value.length !== length || !value.every(n => typeof n === 'number' && Number.isFinite(n))) return fail(where, `expected ${length} finite coordinates`);
  return value as Position2 | Position3;
}
function records(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) return fail(where, 'expected array');
  return value;
}
function unique(id: string, ids: Set<string>, where: string): void {
  if (ids.has(id)) fail(where, `duplicate id "${id}"`);
  ids.add(id);
}
function readLayout(value: unknown): Layout {
  const source = object(value, 'data/layout.json');
  const ids = new Set<string>();
  const walls: Wall[] = records(source.walls, 'data/layout.json walls').map((item, index) => {
    const where = `data/layout.json walls[${index}]`;
    const row = object(item, where);
    const id = string(row.id, `${where}.id`);
    unique(id, ids, where);
    const start = tuple(row.start, 2, `${where}.start`);
    const end = tuple(row.end, 2, `${where}.end`);
    if (start[0] === end[0] && start[1] === end[1]) fail(where, 'wall endpoints must differ');
    return { id, start, end, height: positive(row.height, `${where}.height`) };
  });
  const exitIds = new Set<string>();
  const exits = records(source.exits === undefined ? [] : source.exits, 'data/layout.json exits').map((item, index) => {
    const where = `data/layout.json exits[${index}]`;
    const row = object(item, where);
    const id = string(row.id, `${where}.id`);
    unique(id, exitIds, where);
    return {
      id,
      position: tuple(row.position, 2, `${where}.position`),
      width: positive(row.width, `${where}.width`),
      height: row.height === undefined ? 3 : positive(row.height, `${where}.height`),
    };
  });
  return {
    floorplan: string(source.floorplan, 'data/layout.json floorplan'),
    floorplanWidthMeters: positive(source.floorplanWidthMeters, 'data/layout.json floorplanWidthMeters'),
    floorplanDepthMeters: positive(source.floorplanDepthMeters, 'data/layout.json floorplanDepthMeters'),
    spawnPosition: tuple(source.spawnPosition, 3, 'data/layout.json spawnPosition'), exits, walls,
  };
}
function readExhibits(value: unknown): ExhibitsData {
  const source = object(value, 'data/exhibits.json');
  const ids = new Set<string>();
  const exhibits: Exhibit[] = records(source.exhibits, 'data/exhibits.json exhibits').map((item, index) => {
    const where = `data/exhibits.json exhibits[${index}]`;
    const row = object(item, where);
    const id = string(row.id, `${where}.id`);
    unique(id, ids, where);
    const type = row.type;
    if (type !== 'image' && type !== 'video' && type !== 'iframe') return fail(`${where}.type`, 'expected image, video, or iframe');
    const display = row.display;
    if (display !== 'popup' && display !== 'scene') return fail(`${where}.display`, 'expected popup or scene');
    if (display === 'scene' && type !== 'iframe') return fail(where, 'scene installation requires type iframe');
    const content = object(row.content, `${where}.content`);
    return { id, title: string(row.title, `${where}.title`), position: tuple(row.position, 3, `${where}.position`), type, display,
      content: { url: string(content.url, `${where}.content.url`), description: string(content.description, `${where}.content.description`) } };
  });
  return { exhibits };
}

// Both the scene and the popup import these same validated records.
export const layout = readLayout(layoutJson);
export const { exhibits } = readExhibits(exhibitsJson);
export function getExhibit(id: string): Exhibit | undefined {
  return exhibits.find(exhibit => exhibit.id === id);
}
