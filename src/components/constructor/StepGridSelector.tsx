'use client';

import React from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import { DividerStyle, GridStructure } from '@/types/pysanka';

interface StepGridSelectorProps {
	onBack: () => void;
	onNext: () => void;
}

const STRUCTURE_OPTIONS: { value: GridStructure; labelUk: string; labelEn: string }[] = [
	{ value: 'freestyle', labelUk: 'Фрістайл', labelEn: 'Freestyle' },
	{ value: 'halves', labelUk: 'Половинки', labelEn: 'Halves' },
	{ value: 'quarters', labelUk: 'Четвертинки', labelEn: 'Quarters' },
	{ value: 'eighths', labelUk: '1/8', labelEn: '1/8' },
	{ value: 'sixteenths', labelUk: '1/16', labelEn: '1/16' },
];

const DIVIDER_OPTIONS: { value: DividerStyle; labelUk: string; labelEn: string }[] = [
	{ value: 'line', labelUk: 'Пряма лінія', labelEn: 'Straight line' },
	{ value: 'wave', labelUk: 'Хвилька', labelEn: 'Wave' },
	{ value: 'wheat', labelUk: 'Колосок', labelEn: 'Wheat' },
];

export function StepGridSelector({ onBack, onNext }: StepGridSelectorProps) {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const { structure, divider } = state.config;

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-base font-bold text-stone-800 dark:text-stone-100">
					{lang === 'en' ? '3. Ornament Structure' : '3. Структура орнаменту'}
				</h2>
				<div className="mt-2 grid grid-cols-3 gap-2">
					{STRUCTURE_OPTIONS.map((item) => {
						const active = structure === item.value;
						return (
							<button
								key={item.value}
								type="button"
								onClick={() => dispatch({ type: 'SET_STRUCTURE', payload: item.value })}
								className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
									active
										? 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-500/30 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-200'
										: 'border-stone-200 bg-white text-stone-700 hover:border-amber-300 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-amber-600'
								}`}
							>
								{lang === 'en' ? item.labelEn : item.labelUk}
							</button>
						);
					})}
				</div>
			</div>

			{structure !== 'freestyle' ? (
				<div>
					<h2 className="text-base font-bold text-stone-800 dark:text-stone-100">
						{lang === 'en' ? 'Divider Style' : 'Вид розділення частин'}
					</h2>
					<div className="mt-2 grid grid-cols-3 gap-2">
						{DIVIDER_OPTIONS.map((item) => {
							const active = divider === item.value;
							return (
								<button
									key={item.value}
									type="button"
									onClick={() => dispatch({ type: 'SET_DIVIDER', payload: item.value })}
									className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
										active
											? 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-500/30 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-200'
											: 'border-stone-200 bg-white text-stone-700 hover:border-amber-300 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-amber-600'
									}`}
								>
									{lang === 'en' ? item.labelEn : item.labelUk}
								</button>
							);
						})}
					</div>
				</div>
			) : (
				<div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
					{lang === 'en'
						? 'Freestyle selected — place symbols anywhere without dividing the egg into sectors.'
						: 'Обрано вільний стиль — символи можна розташовувати вільно без поділу яйця на сектори.'}
				</div>
			)}

			<div className="flex gap-3">
				<button
					type="button"
					onClick={onBack}
					className="w-1/3 rounded-xl border border-stone-300 bg-white py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
				>
					{lang === 'en' ? '← Back' : '← Назад'}
				</button>
				<button
					type="button"
					onClick={onNext}
					className="w-2/3 rounded-xl bg-amber-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 active:scale-[0.99]"
				>
					{lang === 'en' ? 'Next: Symbols ➔' : 'Далі: символи ➔'}
				</button>
			</div>
		</div>
	);
}
