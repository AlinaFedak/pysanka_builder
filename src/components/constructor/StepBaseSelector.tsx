'use client';

import React, { useState } from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import symbolsData from '@/data/symbols.json';
import {
	DividerStyle,
	DyeStage,
	EggColor,
	EggSpecies,
	GridStructure,
	PlacedSymbol,
	PysankaConfig,
	SymbolColor,
	SymbolItem,
	SymmetryMode,
} from '@/types/pysanka';

interface StepBaseSelectorProps {
	onNext: () => void;
}

const SPECIES_OPTIONS: {
	value: EggSpecies;
	labelUk: string;
	labelEn: string;
	descUk: string;
	descEn: string;
}[] = [
	{
		value: 'chicken',
		labelUk: 'Куряче',
		labelEn: 'Chicken',
		descUk: 'Класична форма',
		descEn: 'Classic shape',
	},
	{
		value: 'goose',
		labelUk: 'Гусяче',
		labelEn: 'Goose',
		descUk: 'Більше та витягнуте',
		descEn: 'Larger & elongated',
	},
	{
		value: 'quail',
		labelUk: 'Перепелине',
		labelEn: 'Quail',
		descUk: 'Маленьке, природно рябе',
		descEn: 'Small & speckled',
	},
];

const COLOR_OPTIONS: {
	value: EggColor;
	labelUk: string;
	labelEn: string;
	swatch: string;
}[] = [
	{
		value: 'white',
		labelUk: 'Біле',
		labelEn: 'White',
		swatch: 'bg-[#f4efe6] border-amber-300',
	},
	{
		value: 'brown',
		labelUk: 'Коричневе',
		labelEn: 'Brown',
		swatch: 'bg-[#b58054] border-amber-800',
	},
];

interface LayoutSlot {
	x: number;
	y: number;
	scale: number;
	rotation: number;
	symmetry: SymmetryMode;
}

interface CompositionBlueprint {
	structure: GridStructure;
	symmetry: SymmetryMode;
	slots: LayoutSlot[];
}

const COMPOSITION_BLUEPRINTS: CompositionBlueprint[] = [
	{
		// 1. Четвертинки: центральний знак + 4 симетричні кутові елементи
		structure: 'quarters',
		symmetry: 'all',
		slots: [
			{ x: 50, y: 51, scale: 1.0, rotation: 0, symmetry: 'none' },
			{ x: 36, y: 35, scale: 0.78, rotation: 0, symmetry: 'all' },
		],
	},
	{
		// 2. Вісімки: сонячний вінок по колу + центральна зірка
		structure: 'eighths',
		symmetry: 'all',
		slots: [
			{ x: 50, y: 51, scale: 0.95, rotation: 0, symmetry: 'none' },
			{ x: 37, y: 34, scale: 0.72, rotation: 0, symmetry: 'all' },
		],
	},
	{
		// 3. Половинки: верхній та нижній яруси по боках + центральний оберіг
		structure: 'halves',
		symmetry: 'all',
		slots: [
			{ x: 50, y: 51, scale: 0.92, rotation: 0, symmetry: 'none' },
			{ x: 37, y: 34, scale: 0.82, rotation: 0, symmetry: 'all' },
			{ x: 37, y: 68, scale: 0.82, rotation: 0, symmetry: 'all' },
		],
	},
	{
		// 4. 1/16: віночок через сектор + центральний акцент
		structure: 'sixteenths',
		symmetry: 'alternate',
		slots: [
			{ x: 50, y: 51, scale: 1.0, rotation: 0, symmetry: 'none' },
			{ x: 38, y: 33, scale: 0.7, rotation: 0, symmetry: 'alternate' },
		],
	},
];

const HARMONIOUS_PALETTES: Array<{
	dyeStage: DyeStage;
	symbolColors: SymbolColor[];
}> = [
	{ dyeStage: 'red', symbolColors: ['white', 'yellow', 'black'] },
	{ dyeStage: 'black', symbolColors: ['yellow', 'red', 'white'] },
	{ dyeStage: 'base', symbolColors: ['red', 'black', 'orange'] },
	{ dyeStage: 'green', symbolColors: ['yellow', 'white', 'red'] },
	{ dyeStage: 'orange', symbolColors: ['black', 'white', 'red'] },
];

function pickRandom<T>(items: T[]): T {
	return items[Math.floor(Math.random() * items.length)];
}

function shuffleArray<T>(items: T[]): T[] {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

export function StepBaseSelector({ onNext }: StepBaseSelectorProps) {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const { species, color } = state.config;
	const [lastPresetLabel, setLastPresetLabel] = useState<string | null>(null);

	function handleRandomize() {
		const allSymbols = symbolsData as SymbolItem[];
		const speciesPool: EggSpecies[] = ['chicken', 'chicken', 'goose', 'quail'];
		const nextSpecies = pickRandom(speciesPool);
		const nextColor: EggColor | null =
			nextSpecies === 'quail' ? null : pickRandom(['white', 'brown']);

		const blueprint = pickRandom(COMPOSITION_BLUEPRINTS);
		const divider: DividerStyle = pickRandom(['line', 'wave', 'wheat']);
		const palette = pickRandom(HARMONIOUS_PALETTES);

		const chosenSymbols = shuffleArray(allSymbols).slice(0, blueprint.slots.length);
		const chosenColors = shuffleArray(palette.symbolColors);

		const placedSymbols: PlacedSymbol[] = blueprint.slots.map((slot, idx) => {
			const sym = chosenSymbols[idx % chosenSymbols.length];
			const symColor = chosenColors[idx % chosenColors.length];
			return {
				uid: `rnd-${Date.now()}-${idx}`,
				symbolId: sym.id,
				imageUrl: sym.imageUrl,
				name: sym.name,
				x: slot.x,
				y: slot.y,
				scale: slot.scale,
				rotation: slot.rotation,
				symmetry: slot.symmetry,
				color: symColor,
			};
		});

		const randomConfig: PysankaConfig = {
			species: nextSpecies,
			color: nextColor,
			structure: blueprint.structure,
			divider,
			symmetry: blueprint.symmetry,
			mode: 'sketch',
			dyeStage: nextSpecies === 'quail' ? 'base' : palette.dyeStage,
			isWaxMelted: false,
			placedSymbols,
		};

		dispatch({
			type: 'LOAD_PYSANKA',
			payload: {
				mode: 'copy',
				pysanka: {
					id: `random-${Date.now()}`,
					title: '',
					author: '',
					createdAt: new Date().toISOString(),
					...randomConfig,
				},
			},
		});

		const names = chosenSymbols
			.map((s) => (lang === 'en' ? s.nameEn || s.name : s.name))
			.join(' + ');
		setLastPresetLabel(names);
	}

	return (
		<div className="space-y-5">
			{/* Блок швидкого рандомайзера композиції */}
			<div className="rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 to-orange-50/60 p-3.5 dark:border-amber-700/60 dark:from-amber-950/40 dark:to-stone-900">
				<div className="flex items-center justify-between gap-3">
					<div>
						<div className="text-xs font-bold text-amber-950 dark:text-amber-200">
							{lang === 'en' ? '🎲 Random Composition' : '🎲 Випадковий ескіз'}
						</div>
						<p className="mt-0.5 text-[11px] text-stone-600 dark:text-stone-400">
							{lastPresetLabel
								? lastPresetLabel
								: lang === 'en'
									? 'Generate a balanced traditional layout in one click'
									: 'Згенерувати гармонійний традиційний візерунок в один клік'}
						</p>
					</div>

					<button
						type="button"
						onClick={handleRandomize}
						className="shrink-0 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-800 active:scale-[0.98]"
					>
						{lang === 'en' ? 'Randomize' : 'Згенерувати'}
					</button>
				</div>
			</div>

			<div>
				<h2 className="text-base font-bold text-stone-800 dark:text-stone-100">
					{lang === 'en' ? '1. Egg Type' : '1. Вид яйця'}
				</h2>
				<div className="mt-2 grid grid-cols-3 gap-2">
					{SPECIES_OPTIONS.map((item) => {
						const active = species === item.value;
						return (
							<button
								key={item.value}
								type="button"
								onClick={() => dispatch({ type: 'SET_SPECIES', payload: item.value })}
								className={`rounded-xl border p-2.5 text-left transition ${
									active
										? 'border-amber-600 bg-amber-50 ring-2 ring-amber-500/30 dark:border-amber-500 dark:bg-amber-950/40'
										: 'border-stone-200 bg-white hover:border-amber-300 dark:border-stone-700 dark:bg-stone-800 dark:hover:border-amber-600'
								}`}
							>
								<div className="text-sm font-semibold text-stone-900 dark:text-stone-100">
									{lang === 'en' ? item.labelEn : item.labelUk}
								</div>
								<div className="mt-0.5 text-[11px] leading-tight text-stone-500 dark:text-stone-400">
									{lang === 'en' ? item.descEn : item.descUk}
								</div>
							</button>
						);
					})}
				</div>
			</div>

			{species !== 'quail' ? (
				<div>
					<h2 className="text-base font-bold text-stone-800 dark:text-stone-100">
						{lang === 'en' ? '2. Shell Color' : '2. Колір основи'}
					</h2>
					<div className="mt-2 grid grid-cols-2 gap-3">
						{COLOR_OPTIONS.map((item) => {
							const active = color === item.value;
							return (
								<button
									key={item.value}
									type="button"
									onClick={() => dispatch({ type: 'SET_COLOR', payload: item.value })}
									className={`flex items-center gap-3 rounded-xl border p-3 transition ${
										active
											? 'border-amber-600 bg-amber-50 ring-2 ring-amber-500/30 dark:border-amber-500 dark:bg-amber-950/40'
											: 'border-stone-200 bg-white hover:border-amber-300 dark:border-stone-700 dark:bg-stone-800 dark:hover:border-amber-600'
									}`}
								>
									<span className={`h-6 w-6 rounded-full border ${item.swatch}`} />
									<span className="text-sm font-medium text-stone-800 dark:text-stone-100">
										{lang === 'en' ? item.labelEn : item.labelUk}
									</span>
								</button>
							);
						})}
					</div>
				</div>
			) : (
				<div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
					{lang === 'en'
						? 'Shell color is skipped for quail eggs due to their natural speckled pattern.'
						: 'Для перепелиного яйця вибір кольору пропускається — воно має природне рябе забарвлення.'}
				</div>
			)}

			<button
				type="button"
				onClick={onNext}
				className="w-full rounded-xl bg-amber-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 active:scale-[0.99]"
			>
				{lang === 'en' ? 'Next: Ornament Grid ➔' : 'Далі: структура орнаменту ➔'}
			</button>
		</div>
	);
}
