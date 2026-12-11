export type EggSpecies = 'chicken' | 'goose' | 'quail';
export type EggColor = 'white' | 'brown';
export type GridStructure = 'freestyle' | 'halves' | 'quarters' | 'eighths' | 'sixteenths';
export type DividerStyle = 'line' | 'wave' | 'wheat';
export type SymmetryMode = 'none' | 'all' | 'alternate' | 'mirror';

export interface SymbolItem {
	id: string;
	name: string;
	region: string;
	meaning: string;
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
	symmetry?: SymmetryMode;
}

export interface PysankaConfig {
	species: EggSpecies;
	color: EggColor | null;
	structure: GridStructure;
	divider: DividerStyle | null;
	symmetry: SymmetryMode;
	placedSymbols: PlacedSymbol[];
}

export interface SavedPysanka extends PysankaConfig {
	id: string;
	title: string;
	author: string;
	createdAt: string;
}