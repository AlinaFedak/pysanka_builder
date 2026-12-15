import { DyeStage, EggColor, EggSpecies, PlacedSymbol, SymbolColor } from '@/types/pysanka';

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
		hex: '#faf7f2',
		swatchClass: 'bg-[#faf7f2] border-stone-400',
	},
	{
		value: 'yellow',
		labelUk: 'Жовтий',
		labelEn: 'Yellow',
		hex: '#e5b522',
		swatchClass: 'bg-[#e5b522] border-[#b88d14]',
	},
	{
		value: 'orange',
		labelUk: 'Помаранчевий',
		labelEn: 'Orange',
		hex: '#e06324',
		swatchClass: 'bg-[#e06324] border-[#b04815]',
	},
	{
		value: 'red',
		labelUk: 'Червоний',
		labelEn: 'Red',
		hex: '#cf3636',
		swatchClass: 'bg-[#cf3636] border-[#9c2222]',
	},
	{
		value: 'green',
		labelUk: 'Зелений',
		labelEn: 'Green',
		hex: '#259649',
		swatchClass: 'bg-[#259649] border-[#196e34]',
	},
	{
		value: 'black',
		labelUk: 'Чорний',
		labelEn: 'Black',
		hex: '#24201e',
		swatchClass: 'bg-[#24201e] border-stone-900',
	},
	{
		value: 'original',
		labelUk: 'Рідний',
		labelEn: 'Original',
		hex: '',
		swatchClass: 'bg-gradient-to-tr from-[#e5b522] via-[#cf3636] to-[#259649] border-stone-400',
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
		swatchClass: 'bg-[#faf7f2] border-stone-400',
	},
	{
		value: 'yellow',
		stepNum: 2,
		labelUk: 'Жовта фарба',
		labelEn: 'Yellow Dye',
		shellHex: '#ebd052',
		swatchClass: 'bg-[#e5b522] border-[#b88d14]',
	},
	{
		value: 'orange',
		stepNum: 3,
		labelUk: 'Помаранчева фарба',
		labelEn: 'Orange Dye',
		shellHex: '#e38249',
		swatchClass: 'bg-[#e06324] border-[#b04815]',
	},
	{
		value: 'red',
		stepNum: 4,
		labelUk: 'Червона фарба',
		labelEn: 'Red Dye',
		shellHex: '#d44c46',
		swatchClass: 'bg-[#cf3636] border-[#9c2222]',
	},
	{
		value: 'green',
		stepNum: 5,
		labelUk: 'Зелена фарба',
		labelEn: 'Green Dye',
		shellHex: '#3da15d',
		swatchClass: 'bg-[#259649] border-[#196e34]',
	},
	{
		value: 'black',
		stepNum: 6,
		labelUk: 'Чорна фарба',
		labelEn: 'Black Dye',
		shellHex: '#292523',
		swatchClass: 'bg-[#24201e] border-stone-900',
	},
];

const STAGE_ORDER: DyeStage[] = ['base', 'yellow', 'orange', 'red', 'green', 'black'];

export function getStageIndex(stage: DyeStage): number {
	return STAGE_ORDER.indexOf(stage);
}

export function getSymbolHex(color?: SymbolColor): string | null {
	if (!color || color === 'original') return null;
	if (color === 'brown') return '#b57b4c';
	const found = SYMBOL_COLOR_OPTIONS.find((item) => item.value === color);
	return found ? found.hex : null;
}

export function getWaxSymbolColor(
	stage: DyeStage,
	species: EggSpecies,
	eggColor: EggColor | null
): SymbolColor {
	if (stage === 'base') {
		if (species !== 'quail' && eggColor === 'brown') {
			return 'brown';
		}
		return 'white';
	}
	return stage;
}

export function getEffectiveShellDyeHex(
	dyeStage: DyeStage,
	isWaxMelted: boolean,
	placedSymbols: PlacedSymbol[]
): string | null {
	let targetStage = dyeStage;

	if (isWaxMelted && dyeStage === 'base' && placedSymbols.length > 0) {
		targetStage = 'black';
	}

	const found = DYE_STAGES.find((s) => s.value === targetStage);
	return found ? found.shellHex : null;
}
