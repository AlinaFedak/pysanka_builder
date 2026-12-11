'use client';

import React from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { EggColor, EggSpecies } from '@/types/pysanka';

interface StepBaseSelectorProps {
	onNext: () => void;
}

const SPECIES_OPTIONS: { value: EggSpecies; label: string; desc: string }[] = [
	{ value: 'chicken', label: 'Куряче', desc: 'Класична форма' },
	{ value: 'goose', label: 'Гусяче', desc: 'Більше та витягнуте' },
	{ value: 'quail', label: 'Перепелине', desc: 'Маленьке, природно рябе' },
];

const COLOR_OPTIONS: { value: EggColor; label: string; swatch: string }[] = [
	{ value: 'white', label: 'Біле', swatch: 'bg-[#faf7f2] border-amber-300' },
	{ value: 'brown', label: 'Коричневе', swatch: 'bg-[#c88a55] border-amber-800' },
];

export function StepBaseSelector({ onNext }: StepBaseSelectorProps) {
	const { state, dispatch } = usePysanka();
	const { species, color } = state.config;

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-base font-bold text-stone-800">1. Вид яйця</h2>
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
										? 'border-amber-600 bg-amber-50 ring-2 ring-amber-500/30'
										: 'border-stone-200 bg-white hover:border-amber-300'
								}`}
							>
								<div className="text-sm font-semibold text-stone-900">{item.label}</div>
								<div className="mt-0.5 text-[11px] leading-tight text-stone-500">
									{item.desc}
								</div>
							</button>
						);
					})}
				</div>
			</div>

			{species !== 'quail' ? (
				<div>
					<h2 className="text-base font-bold text-stone-800">2. Колір основи</h2>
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
											? 'border-amber-600 bg-amber-50 ring-2 ring-amber-500/30'
											: 'border-stone-200 bg-white hover:border-amber-300'
									}`}
								>
									<span className={`h-6 w-6 rounded-full border ${item.swatch}`} />
									<span className="text-sm font-medium text-stone-800">{item.label}</span>
								</button>
							);
						})}
					</div>
				</div>
			) : (
				<div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
					Для перепелиного яйця вибір кольору пропускається, бо воно має природне рябе забарвлення
				</div>
			)}

			<button
				type="button"
				onClick={onNext}
				className="w-full rounded-xl bg-amber-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 active:scale-[0.99]"
			>
				Далі: структура орнаменту ➔
			</button>
		</div>
	);
}