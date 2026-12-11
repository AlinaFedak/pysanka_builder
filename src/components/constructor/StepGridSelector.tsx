'use client';

import React from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { DividerStyle, GridStructure, SymmetryMode } from '@/types/pysanka';

interface StepGridSelectorProps {
	onBack: () => void;
	onNext: () => void;
}

const STRUCTURE_OPTIONS: { value: GridStructure; label: string }[] = [
	{ value: 'freestyle', label: 'Фрістайл' },
	{ value: 'halves', label: 'Половинки' },
	{ value: 'quarters', label: 'Четвертинки' },
	{ value: 'eighths', label: '1/8' },
	{ value: 'sixteenths', label: '1/16' },
];

const DIVIDER_OPTIONS: { value: DividerStyle; label: string }[] = [
	{ value: 'line', label: 'Пряма лінія' },
	{ value: 'wave', label: 'Хвилька' },
	{ value: 'wheat', label: 'Колосок' },
];

const SYMMETRY_OPTIONS: { value: Exclude<SymmetryMode, 'none'>; label: string; hint: string }[] = [
	{ value: 'all', label: 'У кожній частині', hint: 'Повний коловий орнамент' },
	{ value: 'alternate', label: 'Через одну частину', hint: 'Чергування секторів' },
	{ value: 'mirror', label: 'Дзеркально', hint: 'Симетрія ліво / право' },
];

export function StepGridSelector({ onBack, onNext }: StepGridSelectorProps) {
	const { state, dispatch } = usePysanka();
	const { structure, divider, symmetry } = state.config;

	const isRepeatEnabled = symmetry !== 'none';

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-base font-bold text-stone-800">3. Структура орнаменту</h2>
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
										? 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-500/30'
										: 'border-stone-200 bg-white text-stone-700 hover:border-amber-300'
								}`}
							>
								{item.label}
							</button>
						);
					})}
				</div>
			</div>

			{structure !== 'freestyle' ? (
				<>
					<div>
						<h2 className="text-base font-bold text-stone-800">Вид розділення частин</h2>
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
												? 'border-amber-600 bg-amber-50 text-amber-950 ring-2 ring-amber-500/30'
												: 'border-stone-200 bg-white text-stone-700 hover:border-amber-300'
										}`}
									>
										{item.label}
									</button>
								);
							})}
						</div>
					</div>

					<div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-3">
						<label className="flex cursor-pointer items-center gap-2.5">
							<input
								type="checkbox"
								checked={isRepeatEnabled}
								onChange={(e) =>
									dispatch({
										type: 'SET_SYMMETRY',
										payload: e.target.checked ? 'all' : 'none',
									})
								}
								className="h-4 w-4 rounded border-stone-300 accent-amber-700"
							/>
							<span className="text-xs font-semibold text-stone-900 sm:text-sm">
								Повторювати елементи на частинах сітки
							</span>
						</label>

						{isRepeatEnabled ? (
							<div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
								{SYMMETRY_OPTIONS.map((opt) => {
									const active = symmetry === opt.value;
									return (
										<button
											key={opt.value}
											type="button"
											onClick={() => dispatch({ type: 'SET_SYMMETRY', payload: opt.value })}
											className={`rounded-xl border p-2 text-left transition ${
												active
													? 'border-amber-600 bg-white ring-2 ring-amber-500/30'
													: 'border-amber-200/70 bg-white/70 hover:bg-white'
											}`}
										>
											<div className="text-xs font-semibold text-stone-900">{opt.label}</div>
											<div className="mt-0.5 text-[10px] text-stone-500">{opt.hint}</div>
										</button>
									);
								})}
							</div>
						) : (
							<p className="text-xs text-stone-600">
								Повторення вимкнено, кожен символ розміщується поодинці
							</p>
						)}
					</div>
				</>
			) : (
				<div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
					Обрано вільний стиль, символи можна розташовувати без поділу яйця на сектори
				</div>
			)}

			<div className="flex gap-3">
				<button
					type="button"
					onClick={onBack}
					className="w-1/3 rounded-xl border border-stone-300 bg-white py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
				>
					← Назад
				</button>
				<button
					type="button"
					onClick={onNext}
					className="w-2/3 rounded-xl bg-amber-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 active:scale-[0.99]"
				>
					Далі: символи ➔
				</button>
			</div>
		</div>
	);
}