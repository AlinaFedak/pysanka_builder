'use client';

import React from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import { EggColor, EggSpecies } from '@/types/pysanka';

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

export function StepBaseSelector({ onNext }: StepBaseSelectorProps) {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const { species, color } = state.config;

	return (
		<div className="space-y-5">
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
