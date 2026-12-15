import {
	DyeStage,
	EditorMode,
	EggColor,
	EggSpecies,
	PlacedSymbol,
	SymbolColor,
} from '@/types/pysanka';

export const SYMBOL_COLOR_OPTIONS: {
	value: SymbolColor;
	labelUk: string;
	labelEn: string;
	hex: string;
	swatchClass: string;
}[] = [
	{
		value: 'white',
		labelUk: 'Білий',
		labelEn: 'White',
		hex: '#f2ede2',
		swatchClass: 'bg-[#f2ede2] border-stone-400',
	},
	{
		value: 'yellow',
		labelUk: 'Жовтий (вохра)',
		labelEn: 'Ochre Yellow',
		hex: '#c99e38',
		swatchClass: 'bg-[#c99e38] border-[#9e7922]',
	},
	{
		value: 'orange',
		labelUk: 'Помаранчевий',
		labelEn: 'Terracotta',
		hex: '#c26934',
		swatchClass: 'bg-[#c26934] border-[#964c20]',
	},
	{
		value: 'red',
		labelUk: 'Червоний (марена)',
		labelEn: 'Madder Red',
		hex: '#9e3b33',
		swatchClass: 'bg-[#9e3b33] border-[#752721]',
	},
	{
		value: 'green',
		labelUk: 'Зелений (мох)',
		labelEn: 'Moss Green',
		hex: '#4c694a',
		swatchClass: 'bg-[#4c694a] border-[#354d33]',
	},
	{
		value: 'black',
		labelUk: 'Чорний (кора дуба)',
		labelEn: 'Oak Bark Black',
		hex: '#36302c',
		swatchClass: 'bg-[#36302c] border-stone-900',
	},
	{
		value: 'original',
		labelUk: 'Рідний',
		labelEn: 'Original',
		hex: '',
		swatchClass: 'bg-gradient-to-tr from-[#c99e38] via-[#9e3b33] to-[#4c694a] border-stone-400',
	},
];

export const DYE_STAGES: {
	value: DyeStage;
	stepNum: number;
	labelUk: string;
	labelEn: string;
	shellHex: string | null;
	swatchClass: string;
}[] = [
	{
		value: 'base',
		stepNum: 1,
		labelUk: 'Основа шкаралупи',
		labelEn: 'Natural shell',
		shellHex: null,
		swatchClass: 'bg-[#f2ede2] border-stone-400',
	},
	{
		value: 'yellow',
		stepNum: 2,
		labelUk: 'Жовтий відвар',
		labelEn: 'Ochre Yellow',
		shellHex: '#d4b254',
		swatchClass: 'bg-[#c99e38] border-[#9e7922]',
	},
	{
		value: 'orange',
		stepNum: 3,
		labelUk: 'Цибулиння (теракот)',
		labelEn: 'Onion Skin Orange',
		shellHex: '#c97844',
		swatchClass: 'bg-[#c26934] border-[#964c20]',
	},
	{
		value: 'red',
		stepNum: 4,
		labelUk: 'Червона марена',
		labelEn: 'Madder Red',
		shellHex: '#ab4941',
		swatchClass: 'bg-[#9e3b33] border-[#752721]',
	},
	{
		value: 'green',
		stepNum: 5,
		labelUk: 'Трав’яний зелений',
		labelEn: 'Herbal Green',
		shellHex: '#5e7a5b',
		swatchClass: 'bg-[#4c694a] border-[#354d33]',
	},
	{
		value: 'black',
		stepNum: 6,
		labelUk: 'Темна кора дуба',
		labelEn: 'Oak Bark Dark',
		shellHex: '#423b36',
		swatchClass: 'bg-[#36302c] border-stone-900',
	},
];

const STAGE_ORDER: DyeStage[] = ['base', 'yellow', 'orange', 'red', 'green', 'black'];

export function getStageIndex(stage: DyeStage): number {
	return STAGE_ORDER.indexOf(stage);
}

export function getSymbolHex(color?: SymbolColor): string | null {
	if (!color || color === 'original') return null;
	if (color === 'brown') return '#a8764c';
	if (color === 'quail') return '#dcd3c1';
	const found = SYMBOL_COLOR_OPTIONS.find((item) => item.value === color);
	return found ? found.hex : null;
}

export function getWaxSymbolColor(
	stage: DyeStage,
	species: EggSpecies,
	eggColor: EggColor | null
): SymbolColor {
	if (stage === 'base') {
		if (species === 'quail') return 'quail';
		if (eggColor === 'brown') return 'brown';
		return 'white';
	}
	return stage;
}

export function getEffectiveShellDyeHex(
	dyeStage: DyeStage,
	isWaxMelted: boolean,
	placedSymbols: PlacedSymbol[],
	mode: EditorMode = 'sketch'
): string | null {
	let targetStage = dyeStage;

	if (mode === 'sketch' && isWaxMelted && dyeStage === 'base' && placedSymbols.length > 0) {
		targetStage = 'black';
	}

	const found = DYE_STAGES.find((s) => s.value === targetStage);
	return found ? found.shellHex : null;
}
