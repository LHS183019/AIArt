import { publicUrl } from '@/lib/publicUrl';
import { displayModels } from '../types';
import layoutJson from './layout.json';
import exhibitsJson from './exhibits.json';
import earthHeavenJson from './earth-heaven.json';
import type { BookPage, Exhibit, ExhibitsData, Layout, Position2, Position3, ProjectionTrack, Wall } from '../types';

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
function readSources(value: unknown, where: string) {
  if (value === undefined) return undefined;
  return records(value, where).map((source, index) => {
    const key = `${where}[${index}]`;
    const ref = object(source, key);
    const url = string(ref.url, `${key}.url`);
    if (!URL.canParse(url) || new URL(url).protocol !== 'https:') return fail(key, 'expected an HTTPS source');
    return { label: string(ref.label, `${key}.label`), url };
  });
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
    floorplan: publicUrl(string(source.floorplan, 'data/layout.json floorplan')),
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
    if (display !== 'popup' && display !== 'scene' && display !== 'walkthrough' && display !== 'projection' && display !== 'book') return fail(`${where}.display`, 'unknown exhibit display');
    if (display === 'scene' && type !== 'iframe') return fail(where, 'scene installation requires type iframe');
    if (display === 'walkthrough' && type !== 'image') return fail(where, 'walkthrough requires a wall image');
    const content = object(row.content, `${where}.content`);
    let projectionWalls: string[] | undefined;
    let soundtrack: ProjectionTrack[] | undefined;
    const projectionArt = row.projectionArt;
    if (projectionArt !== undefined && (display !== 'projection' || projectionArt !== 'body-cosmos')) {
      return fail(`${where}.projectionArt`, 'unknown projection artwork');
    }
    if (display === 'projection') {
      const segments = records(row.projectionWalls, `${where}.projectionWalls`).map(id =>
        layout.walls.find(w => w.id === id) ?? fail(where, `unknown projection wall: ${id}`));
      if (type !== 'video' || !segments.length || segments.some((wall, i) =>
        i > 0 && wall.start.some((v, axis) => v !== segments[i - 1].end[axis]))) {
        return fail(where, 'projection requires a video and connected, ordered walls');
      }
      projectionWalls = segments.map(w => w.id);
      if (projectionArt && (segments.length !== 3 || segments.some(w => w.height !== segments[0].height))) {
        return fail(where, 'body-cosmos needs three walls of equal height');
      }
      if (row.soundtrack !== undefined) {
        soundtrack = records(row.soundtrack, `${where}.soundtrack`).map((item, index) => {
          const key = `${where}.soundtrack[${index}]`;
          const track = object(item, key);
          const start = track.startSeconds ?? 0;
          const at = track.atSeconds;
          return {
            url: publicUrl(string(track.url, `${key}.url`)),
            atSeconds: at === undefined || at === 0 ? at : positive(at, `${key}.atSeconds`),
            startSeconds: start === 0 ? 0 : positive(start, `${key}.startSeconds`),
            durationSeconds: positive(track.durationSeconds, `${key}.durationSeconds`),
          };
        });
      }
    }
    const sources = readSources(row.sources, `${where}.sources`);
    let furnishing: Exhibit['furnishing'];
    if (row.furnishing !== undefined) {
      const key = `${where}.furnishing`;
      const spec = object(row.furnishing, key);
      const model = displayModels.find(name => name === spec.model);
      if (!model || (spec.facing !== 'east' && spec.facing !== 'south' && spec.facing !== 'north' && spec.facing !== 'west')) return fail(key, 'invalid display model or facing');
      furnishing = { model, facing: spec.facing };
    }
    const base = { id, title: string(row.title, `${where}.title`), position: tuple(row.position, 3, `${where}.position`), sources, furnishing };
    const description = string(content.description, `${where}.content.description`);
    if (display === 'book') {
      if (type !== 'image') return fail(where, 'book display requires type image');
      const pages: BookPage[] = records(content.pages, `${where}.content.pages`).map((page, pageIndex) => {
        const pageWhere = `${where}.content.pages[${pageIndex}]`;
        const entry = object(page, pageWhere);
        const result: BookPage = { url: publicUrl(string(entry.url, `${pageWhere}.url`)) };
        if (entry.alt !== undefined) result.alt = string(entry.alt, `${pageWhere}.alt`);
        if (entry.caption !== undefined) result.caption = string(entry.caption, `${pageWhere}.caption`);
        if (entry.note !== undefined) {
          result.note = string(entry.note, `${pageWhere}.note`);
          result.period = string(entry.period, `${pageWhere}.period`);
          result.sources = readSources(entry.sources, `${pageWhere}.sources`);
          if (!result.caption || !result.sources?.length) fail(pageWhere, 'object needs caption and sources');
        }
        return result;
      });
      if (pages.length < 2) fail(`${where}.content.pages`, 'book requires at least two pages');
      if (pages.some(p => p.note) && !pages.every(p => p.note)) fail(where, 'incomplete object notes');
      return { ...base, type, display, content: { description, pages } };
    }
    return { ...base, type, display, projectionWalls, projectionArt, soundtrack,
      content: { url: publicUrl(string(content.url, `${where}.content.url`)), description } };
  });
  return { exhibits };
}

// Both the scene and the popup import these same validated records.
export const layout = readLayout(layoutJson);
export const { exhibits } = readExhibits(exhibitsJson);
export function getExhibit(id: string): Exhibit | undefined {
  return exhibits.find(exhibit => exhibit.id === id);
}

function readEarthHeaven(value: unknown) {
  const where = 'data/earth-heaven.json';
  const row = object(value, where);
  const exhibit = getExhibit(string(row.exhibitId, `${where}.exhibitId`));
  if (exhibit?.display !== 'walkthrough') return fail(`${where}.exhibitId`, 'expected a walkthrough exhibit');

  const wall = object(row.wall, `${where}.wall`);
  const segments = records(wall.segments, `${where}.wall.segments`).map((id, index) => {
    const segment = layout.walls.find((candidate) => candidate.id === id);
    return segment ?? fail(`${where}.wall.segments[${index}]`, 'unknown wall segment');
  });
  const bottom = positive(wall.bottom, `${where}.wall.bottom`);
  const height = positive(wall.height, `${where}.wall.height`);
  const inset = positive(wall.inset, `${where}.wall.inset`);
  const start = segments[0]?.start;
  const end = segments.at(-1)?.end;
  if (!start || !end) return fail(`${where}.wall`, 'expected a continuous wall run');
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const length = Math.hypot(dx, dz);
  if (length <= inset * 2 || segments.some(({ start: a, end: b, height: wallHeight }, i) =>
    bottom + height > wallHeight || (i > 0 && a.some((n, axis) => n !== segments[i - 1].end[axis])) ||
    Math.abs((b[0] - start[0]) * dz - (b[1] - start[1]) * dx) > 0.001)) {
    return fail(`${where}.wall`, 'mural must fit on a straight continuous wall run');
  }

  const stars = records(row.stars, `${where}.stars`).map((star, index) => tuple(star, 2, `${where}.stars[${index}]`));
  const revealAreas = records(row.revealAreas, `${where}.revealAreas`).map((area, index) => {
    const [left, right] = tuple(area, 2, `${where}.revealAreas[${index}]`);
    if (left < 0 || right > 1 || left >= right) return fail(`${where}.revealAreas[${index}]`, 'expected a normalized left-to-right interval');
    return [left, right] as Position2;
  });
  if (!stars.length || stars.length !== revealAreas.length) return fail(where, 'expected one reveal area per star');

  return {
    exhibit, stars, revealAreas,
    videoUrl: publicUrl(string(row.videoUrl, `${where}.videoUrl`)),
    wall: { segments: segments.map(segment => segment.id), start, end, length, width: length - inset * 2, bottom, height, rotation: -Math.atan2(dz, dx) },
    triggerRadius: positive(row.triggerRadius, `${where}.triggerRadius`),
    revealSeconds: positive(row.revealSeconds, `${where}.revealSeconds`),
    holdSeconds: positive(row.holdSeconds, `${where}.holdSeconds`),
    fadeSeconds: positive(row.fadeSeconds, `${where}.fadeSeconds`),
  };
}

export const earthHeaven = readEarthHeaven(earthHeavenJson);
