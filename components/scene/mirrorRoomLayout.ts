import { layout } from '../../data';

function partition(id: string) {
  const wall = layout.walls.find(w => w.id === 'mirror-' + id);
  if (!wall) throw new Error('Missing mirror room wall: ' + id);
  return wall;
}

const north = partition('north');
const westA = partition('west-north').end[1];
const westB = partition('west-south').start[1];
const southA = partition('south-west').end[0];
const southB = partition('south-east').start[0];

export const mirrorRoom = {
  id: 'unit3-08-visionary',
  west: north.start[0],
  east: north.end[0],
  north: north.start[1],
  south: partition('south-west').end[1],
  entrance: { x: (southA + southB) / 2, width: southB - southA },
  exit: { z: (westA + westB) / 2, width: westB - westA },
};

export function inMirrorRoom(x: number, z: number) {
  return x > mirrorRoom.west && x < mirrorRoom.east && z > mirrorRoom.north && z < mirrorRoom.south;
}
