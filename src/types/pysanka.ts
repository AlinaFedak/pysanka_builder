export type EggSpecies = 'chicken' | 'goose' | 'quail';
export type EggColor = 'white' | 'brown';
export type GridStructure = 'freestyle' | 'halves' | 'quarters' | 'eighths' | 'sixteenths';
export type DividerStyle = 'line' | 'wave' | 'wheat';
export type SymmetryMode = 'none' | 'all' | 'alternate' | 'mirror';
export type EditorMode = 'sketch' | 'wax';
export type SymbolColor =
	| 'white'
	| 'yellow'
	| 'orange'
	| 'red'
	| 'green'
	| 'black'
	| 'brown'
	| 'quail'
	| 'original';
export type DyeStage = 'base' | 'yellow' | 'orange' | 'red' | 'green' | 'black';

export interface SymbolItem {
	id: string;
	name: string;
	nameEn?: string;
	region: string;
	regionEn?: string;
	meaning: string;
	meaningEn?: string;
	origin?: string;
	originEn?: string;
	colorsMeaning?: string;
	colorsMeaningEn?: string;
	placement?: string;
	placementEn?: string;
	imageUrl: string;
}

export interface PlacedSymbol {
	uid: string;
	symbolId: string;
	imageUrl: string;
	name: string;
	x: number;
	y: number;
	scale: number;
	rotation?: number;
	symmetry?: SymmetryMode;
	color?: SymbolColor;
}

export interface PysankaConfig {
	species: EggSpecies;
	color: EggColor | null;
	structure: GridStructure;
	divider: DividerStyle | null;
	symmetry: SymmetryMode;
	mode: EditorMode;
	dyeStage: DyeStage;
	isWaxMelted: boolean;
	placedSymbols: PlacedSymbol[];
}

export interface SavedPysanka extends PysankaConfig {
	id: string;
	userId?: string | null;
	title: string;
	author: string;
	createdAt: string;
}
