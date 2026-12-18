export type Position2 = [number, number];
export type Position3 = [number, number, number];

export interface Wall {
  id: string;
  start: Position2;
  end: Position2;
  height: number;
}

export interface ExhibitionExit {
  id: string;
  position: Position2;
  width: number;
  height: number;
}

export interface Layout {
  floorplan: string;
  floorplanWidthMeters: number;
  floorplanDepthMeters: number;
  spawnPosition: Position3;
  exits: ExhibitionExit[];
  walls: Wall[];
}

export interface ProjectionTrack {
  url: string;
  atSeconds?: number;
  startSeconds: number;
  durationSeconds: number;
}

export interface ExhibitSource {
  label: string;
  url: string;
}

export interface BookPage {
  url: string;
  alt?: string;
  caption?: string;
  period?: string;
  note?: string;
  sources?: ExhibitSource[];
}

export const displayModels = ['robe', 'scroll', 'desk', 'lab', 'altar', 'seals', 'quartz', 'tarot', 'orb'] as const;
export type DisplayModel = typeof displayModels[number];

interface ExhibitBase {
  id: string;
  title: string;
  position: Position3;
  furnishing?: { model: DisplayModel; facing: 'east' | 'south' | 'north' | 'west' };
  sources?: ExhibitSource[];
}

export interface MediaExhibit extends ExhibitBase {
  type: 'image' | 'video' | 'iframe';
  display: 'popup' | 'scene' | 'walkthrough' | 'projection';
  projectionWalls?: string[];
  projectionArt?: 'body-cosmos';
  soundtrack?: ProjectionTrack[];
  content: { url: string; description: string };
}

export interface BookExhibit extends ExhibitBase {
  type: 'image';
  display: 'book';
  content: { description: string; pages: BookPage[] };
}

export type Exhibit = MediaExhibit | BookExhibit;
export interface ExhibitsData { exhibits: Exhibit[] }
