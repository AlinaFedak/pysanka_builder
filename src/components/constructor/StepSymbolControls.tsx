'use client';

import React, { useEffect, useState } from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import { SymbolItem, SymmetryMode } from '@/types/pysanka';
import { DYE_STAGES, SYMBOL_COLOR_OPTIONS } from '@/utils/colors';

interface StepSymbolControlsProps {
	onBack: () => void;
	onFinish: () => void;
}

const SYMMETRY_BADGES: { value: SymmetryMode; labelUk: string; labelEn: string }[] = [
	{ value: 'none', labelUk: 'Без повтору', labelEn: 'Single' },
	{ value: 'all', labelUk: 'У кожній', labelEn: 'All' },
	{ value: 'alternate', labelUk: 'Через 1', labelEn: 'Alt' },
	{ value: 'mirror', labelUk: 'Дзеркально', labelEn: 'Mirror' },
];

export function StepSymbolControls({ onBack, onFinish }: StepSymbolControlsProps) {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const { placedSymbols, structure, symmetry, mode, dyeStage } = state.config;
	const { selectedUid } = state;

	const [symbols, setSymbols] = useState<SymbolItem[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		async function loadSymbols() {
			setLoading(true);
			setError(null);
			try {
				const response = await fetch('/api/symbols');
				if (!response.ok) {
					throw new Error(`Помилка завантаження: ${response.status}`);
				}
				const data: SymbolItem[] = await response.json();
				setSymbols(data);
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Не вдалося отримати символи');
			} finally {
				setLoading(false);
			}
		}

		loadSymbols();
	}, []);

	const selectedSymbol = placedSymbols.find((item) => item.uid === selectedUid);
	const currentSymbolSymmetry = selectedSymbol?.symmetry ?? symmetry;
	const currentSymbolColor = selectedSymbol?.color ?? 'red';
	const currentRotation = selectedSymbol?.rotation ?? 0;

	const currentStageInfo = DYE_STAGES.find((s) => s.value === dyeStage);

	return (
		<div className="space-y-4">
			<div>
				<h2 className="text-base font-bold text-stone-800 dark:text-stone-100">
					{lang === 'en' ? '4. Add Symbols' : '4. Додати символи'}
				</h2>

				{loading && (
					<div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400">
						{lang === 'en' ? 'Loading symbol catalog...' : 'Завантаження каталогу символів...'}
					</div>
				)}

				{error && (
					<div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
						{error}
					</div>
				)}

				{!loading && !error && (
					<div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
						{symbols.map((sym) => (
							<button
								key={sym.id}
								type="button"
								onClick={() => dispatch({ type: 'ADD_SYMBOL', payload: sym })}
								className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-left transition hover:border-amber-500 hover:bg-amber-50/50 active:scale-[0.98] dark:border-stone-700 dark:bg-stone-800 dark:hover:border-amber-500 dark:hover:bg-stone-700/70"
							>
								<div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
									{lang === 'en' ? sym.nameEn || sym.name : sym.name}
								</div>
							</button>
						))}
					</div>
				)}
			</div>

			{selectedSymbol ? (
				<div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800/60 dark:bg-amber-950/25">
					<div className="flex items-center justify-between">
						<span className="text-xs font-semibold text-stone-800 dark:text-stone-100">
							{lang === 'en' ? 'Selected:' : 'Обрано:'} {selectedSymbol.name}
						</span>
						<button
							type="button"
							onClick={() => dispatch({ type: 'REMOVE_SELECTED' })}
							className="rounded-lg bg-red-100 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-200 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60"
						>
							{lang === 'en' ? 'Remove' : 'Видалити'}
						</button>
					</div>

					{mode === 'sketch' ? (
						<div>
							<span className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
								{lang === 'en' ? 'Symbol color:' : 'Колір символу:'}
							</span>
							<div className="mt-1.5 flex flex-wrap gap-1.5">
								{SYMBOL_COLOR_OPTIONS.map((opt) => {
									const active = currentSymbolColor === opt.value;
									return (
										<button
											key={opt.value}
											type="button"
											onClick={() =>
												dispatch({ type: 'SET_SYMBOL_COLOR', payload: opt.value })
											}
											className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
												active
													? 'border-amber-700 bg-white text-stone-900 ring-2 ring-amber-500/40 dark:border-amber-400 dark:bg-stone-800 dark:text-stone-100'
													: 'border-stone-200 bg-white/80 text-stone-700 hover:bg-white dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-300'
											}`}
										>
											<span className={`h-3.5 w-3.5 rounded-full border ${opt.swatchClass}`} />
											<span>{lang === 'en' ? opt.labelEn : opt.labelUk}</span>
										</button>
									);
								})}
							</div>
						</div>
					) : (
						<div className="flex items-center gap-2 rounded-lg border border-amber-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] text-stone-700 dark:border-stone-700 dark:bg-stone-800/80 dark:text-stone-300">
							<span
								className={`h-3 w-3 shrink-0 rounded-full border ${
									currentStageInfo?.swatchClass || 'bg-[#f2ede2]'
								}`}
							/>
							<span>
								{lang === 'en'
									? 'Covered with beeswax — preserves current shell dye.'
									: 'Закрито воском — зберігає поточний колір яйця.'}
							</span>
						</div>
					)}

					{structure !== 'freestyle' && (
						<div>
							<span className="block text-[11px] font-medium text-stone-600 dark:text-stone-300">
								{lang === 'en' ? 'Repeat across sections:' : 'Повторення по секторах:'}
							</span>
							<div className="mt-1 grid grid-cols-4 gap-1">
								{SYMMETRY_BADGES.map((badge) => {
									const active = currentSymbolSymmetry === badge.value;
									return (
										<button
											key={badge.value}
											type="button"
											onClick={() =>
												dispatch({ type: 'SET_SYMBOL_SYMMETRY', payload: badge.value })
											}
											className={`rounded-lg border px-1.5 py-1 text-[11px] font-medium transition ${
												active
													? 'border-amber-600 bg-amber-700 text-white'
													: 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
											}`}
										>
											{lang === 'en' ? badge.labelEn : badge.labelUk}
										</button>
									);
								})}
							</div>
						</div>
					)}

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-300">
								<span>{lang === 'en' ? 'Rotation:' : 'Поворот:'}</span>
								<span className="font-mono font-semibold">{currentRotation}°</span>
							</div>
							<div className="flex items-center gap-1">
								<button
									type="button"
									onClick={() => dispatch({ type: 'ROTATE_SYMBOL', payload: -15 })}
									className="flex-1 rounded-lg border border-stone-300 bg-white py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
								>
									↺ −15°
								</button>
								<button
									type="button"
									onClick={() => dispatch({ type: 'SET_SYMBOL_ROTATION', payload: 0 })}
									className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
									title={lang === 'en' ? 'Reset angle' : 'Скинути кут'}
								>
									0°
								</button>
								<button
									type="button"
									onClick={() => dispatch({ type: 'ROTATE_SYMBOL', payload: 15 })}
									className="flex-1 rounded-lg border border-stone-300 bg-white py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
								>
									↻ +15°
								</button>
							</div>
						</div>

						<div className="space-y-1.5">
							<div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-300">
								<span>{lang === 'en' ? 'Scale:' : 'Розмір:'}</span>
								<span className="font-mono font-semibold">
									{Math.round(selectedSymbol.scale * 100)}%
								</span>
							</div>
							<div className="flex items-center gap-1.5">
								<button
									type="button"
									onClick={() => dispatch({ type: 'SCALE_SYMBOL', payload: -0.1 })}
									className="flex-1 rounded-lg border border-stone-300 bg-white py-1.5 text-sm font-bold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
								>
									−
								</button>
								<button
									type="button"
									onClick={() => dispatch({ type: 'SCALE_SYMBOL', payload: 0.1 })}
									className="flex-1 rounded-lg border border-stone-300 bg-white py-1.5 text-sm font-bold hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
								>
									+
								</button>
							</div>
						</div>
					</div>
				</div>
			) : (
				<p className="text-xs text-stone-500 dark:text-stone-400">
					{lang === 'en'
						? 'Tap a symbol above to place it. Drag any copy directly on the egg, or drag outside the egg to remove.'
						: 'Натисни на символ вище, щоб додати його. Перетягуй будь-яку копію по яйцю, або витягни за край яйця, щоб видалити.'}
				</p>
			)}

			<div className="flex gap-3 pt-1">
				<button
					type="button"
					onClick={onBack}
					className="w-1/3 rounded-xl border border-stone-300 bg-white py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
				>
					{lang === 'en' ? '← Back' : '← Назад'}
				</button>
				<button
					type="button"
					onClick={onFinish}
					className="w-2/3 rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99]"
				>
					{lang === 'en' ? 'Finish & Save ✓' : 'Завершити та зберегти ✓'}
				</button>
			</div>
		</div>
	);
}
