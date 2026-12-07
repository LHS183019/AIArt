import type * as THREE from 'three';
export interface MachineModel { group: THREE.Group; dials: THREE.Mesh[]; lever: THREE.Group; handle: THREE.Mesh; card: THREE.Mesh; screenCanvas: HTMLCanvasElement; readonly selection: number[]; readonly mode: number; setMode(value:number):void; turn(value:number):void; setLever(value:number):void; setRitual(value:number):void; setCard(value:number):void; update(dt:number):void; dispose():void }
export function createMachine(three: typeof THREE): MachineModel;
