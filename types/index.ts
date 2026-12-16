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

export interface Exhibit {
  id: string;
  title: string;
  position: Position3;
  type: 'image' | 'video' | 'iframe';
  display: 'popup' | 'scene' | 'walkthrough' | 'projection';
  projectionWalls?: string[];
  projectionArt?: 'body-cosmos';
  soundtrack?: ProjectionTrack[];
  content: { url: string; description: string };
}

export interface ExhibitsData { exhibits: Exhibit[] }
