export type PaperColor = 'C01' | 'C02' | 'C03' | 'C04' | 'C05';
export type PaperShape = 'B01' | 'B02' | 'B03' | 'B04' | 'B05';
export type SigilMaterial = 'M01' | 'M02' | 'M03' | 'M04' | 'M05' | 'M06' | 'M07';
export const screenInks: Record<SigilMaterial, string>;
type ElementSigil = 'E01' | 'E02' | 'E03' | 'E04' | 'E05';
type PlanetSigil = 'P01' | 'P02' | 'P03' | 'P04' | 'P05' | 'P06' | 'P07';
type EarlierSigil = 'G01' | 'G02' | 'G04' | 'G05' | 'G06' | 'F01' | 'F02' | 'F03' | 'F04' | 'F05' | 'F06';
export type SigilShape = ElementSigil | 'K10' | PlanetSigil | 'G03' | EarlierSigil;
export interface TalismanSelection { paperColor: PaperColor; paperShape: PaperShape; sigilMaterial: SigilMaterial; sigilShape: SigilShape }
export type TalismanResult = Readonly<TalismanSelection & { id: string; issuedAt: string }>;
export type TalismanPhase = 'idle' | 'color' | 'paper' | 'material' | 'sigil' | 'sealing' | 'printing' | 'complete';
export interface TalismanSession {
  readonly phase: TalismanPhase;
  readonly selection: TalismanSelection;
  readonly result: TalismanResult | null;
  turn(delta:number):void;
  stepStage(delta:number):void;
  confirm():void;
  back():void;
  seal():TalismanResult | null;
  print():void;
  finish():void;
  reset():void;
}
export const stages: ReadonlyArray<{key:keyof TalismanSelection;phase:TalismanPhase; title:string;english:string;guide:string;options: ReadonlyArray<{id:string;name:string;meaning:string;description:string;detail:string}>}>;
export function createSession(): TalismanSession;
export function attributeLine(selection:TalismanSelection): string;
export function renderPanel(selection:TalismanSelection,activeKey:keyof TalismanSelection | null,engraving?:number):string;
export function renderCard(selection:TalismanSelection):string;
export function restoreCardArtwork(attributes: string): string | null;
