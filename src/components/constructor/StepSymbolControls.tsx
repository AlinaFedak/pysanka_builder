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

const SIMPLE_SYMBOL_NAMES: Record<string, { uk: string; en: string }> = {
	ruzha: { uk: 'Квітка (зірка)', en: 'Flower (Star)' },
	sontse: { uk: 'Сонечко', en: 'Sun' },
	bezkonechnyk: { uk: 'Хвилька', en: 'Wave' },
	berehynia: { uk: 'Оберіг (постать)', en: 'Figure' },
	krest: { uk: 'Хрест', en: 'Cross' },
	dubok: { uk: 'Листочок', en: 'Leaf' },
};

function getConstructorSymbolName(symbolId: string, fallbackName: string, lang: 'uk' | 'en') {
	const simple = SIMPLE_SYMBOL_NAMES[symbolId];
	if (simple) {
		return lang === 'en' ? simple.en : simple.uk;
	}
	return fallbackName;
}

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
	const currentScale = selectedSymbol?.scale ?? 1;

	const currentStageInfo = DYE_STAGES.find((s) => s.value === dyeStage);

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-lg font-bold text-stone-800 dark:text-stone-100">
					{lang === 'en' ? '4. Add Symbols' : '4. Додати символи'}
				</h2>

				{loading && (
					<div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400">
						{lang === 'en' ? 'Loading symbol catalog...' : 'Завантаження символів...'}
					</div>
				)}

				{error && (
					<div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
						{error}
					</div>
				)}

				{!loading && !error && (
					<div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
						{symbols.map((sym) => {
							const displayTitle = getConstructorSymbolName(
								sym.id,
								lang === 'en' ? sym.nameEn || sym.name : sym.name,
								lang
							);

							return (
								<button
									key={sym.id}
									type="button"
									onClick={() => dispatch({ type: 'ADD_SYMBOL', payload: sym })}
									className="flex h-full w-full items-center justify-start gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-2.5 text-left transition hover:border-amber-500 hover:bg-amber-50/50 active:scale-[0.98] dark:border-stone-700 dark:bg-stone-800 dark:hover:border-amber-500 dark:hover:bg-stone-700/70"
								>
									<span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-200/70 bg-[#f5efe6] p-1">
										<img
											src={sym.imageUrl}
											alt={displayTitle}
											className="h-full w-full object-contain"
										/>
									</span>
									<span className="text-xs font-semibold leading-tight text-stone-900 dark:text-stone-100">
										{displayTitle}
									</span>
								</button>
							);
						})}
					</div>
				)}
			</div>

			{selectedSymbol ? (
				<div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/60 dark:bg-amber-950/25">
					<div className="flex items-center justify-between gap-2">
						<span className="text-sm font-bold text-stone-900 dark:text-stone-100">
							{lang === 'en' ? 'Selected:' : 'Обрано:'}{' '}
							{getConstructorSymbolName(
								selectedSymbol.symbolId,
								selectedSymbol.name,
								lang
							)}
						</span>
						<button
							type="button"
							onClick={() => dispatch({ type: 'REMOVE_SELECTED' })}
							className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-200 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60"
						>
							{lang === 'en' ? 'Remove' : 'Видалити'}
						</button>
					</div>

					{/* Палітра кольорів */}
					{mode === 'sketch' ? (
						<div>
							<span className="block text-sm font-semibold text-stone-700 dark:text-stone-200">
								{lang === 'en' ? 'Symbol color:' : 'Колір символу:'}
							</span>
							<div className="mt-2 flex flex-wrap gap-2">
								{SYMBOL_COLOR_OPTIONS.map((opt) => {
									const active = currentSymbolColor === opt.value;
									return (
										<button
											key={opt.value}
											type="button"
											onClick={() =>
												dispatch({ type: 'SET_SYMBOL_COLOR', payload: opt.value })
											}
											className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium transition ${
												active
													? 'border-amber-700 bg-white text-stone-900 ring-2 ring-amber-500/40 dark:border-amber-400 dark:bg-stone-800 dark:text-stone-100'
													: 'border-stone-200 bg-white/80 text-stone-700 hover:bg-white dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-300'
											}`}
										>
											<span className={`h-4 w-4 rounded-full border ${opt.swatchClass}`} />
											<span>{lang === 'en' ? opt.labelEn : opt.labelUk}</span>
										</button>
									);
								})}
							</div>
						</div>
					) : (
						<div className="flex items-center gap-2.5 rounded-xl border border-amber-200/80 bg-white/80 px-3 py-2 text-sm text-stone-700 dark:border-stone-700 dark:bg-stone-800/80 dark:text-stone-300">
							<span
								className={`h-4 w-4 shrink-0 rounded-full border ${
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

					{/* Повторення по секторах */}
					{structure !== 'freestyle' && (
						<div>
							<span className="block text-sm font-semibold text-stone-700 dark:text-stone-200">
								{lang === 'en' ? 'Repeat across sections:' : 'Повторення по секторах:'}
							</span>
							<div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
								{SYMMETRY_BADGES.map((badge) => {
									const active = currentSymbolSymmetry === badge.value;
									return (
										<button
											key={badge.value}
											type="button"
											onClick={() =>
												dispatch({ type: 'SET_SYMBOL_SYMMETRY', payload: badge.value })
											}
											className={`rounded-xl border px-2.5 py-2 text-sm font-semibold transition ${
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

					{/* Крутилки (повзунки) повороту та розміру */}
					<div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
						<div className="space-y-2 rounded-xl border border-stone-200/80 bg-white p-3 dark:border-stone-700 dark:bg-stone-800/80">
							<div className="flex items-center justify-between text-sm font-semibold text-stone-700 dark:text-stone-200">
								<span>{lang === 'en' ? 'Rotation:' : 'Поворот:'}</span>
								<div className="flex items-center gap-2">
									<span className="font-mono text-amber-800 dark:text-amber-300">
										{currentRotation}°
									</span>
									<button
										type="button"
										onClick={() =>
											dispatch({ type: 'SET_SYMBOL_ROTATION', payload: 0 })
										}
										className="rounded-md border border-stone-300 px-2 py-0.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
									>
										0°
									</button>
								</div>
							</div>
							<input
								type="range"
								min={-180}
								max={180}
								step={5}
								value={currentRotation}
								onChange={(e) =>
									dispatch({
										type: 'SET_SYMBOL_ROTATION',
										payload: Number(e.target.value),
									})
								}
								aria-label={lang === 'en' ? 'Rotation angle' : 'Кут повороту'}
								className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-amber-200 accent-amber-700 dark:bg-stone-700"
							/>
							<div className="flex justify-between text-xs text-stone-400">
								<span>−180°</span>
								<span>0°</span>
								<span>+180°</span>
							</div>
						</div>

						<div className="space-y-2 rounded-xl border border-stone-200/80 bg-white p-3 dark:border-stone-700 dark:bg-stone-800/80">
							<div className="flex items-center justify-between text-sm font-semibold text-stone-700 dark:text-stone-200">
								<span>{lang === 'en' ? 'Size:' : 'Розмір:'}</span>
								<div className="flex items-center gap-2">
									<span className="font-mono text-amber-800 dark:text-amber-300">
										{Math.round(currentScale * 100)}%
									</span>
									<button
										type="button"
										onClick={() =>
											dispatch({ type: 'SET_SYMBOL_SCALE', payload: 1 })
										}
										className="rounded-md border border-stone-300 px-2 py-0.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
									>
										100%
									</button>
								</div>
							</div>
							<input
								type="range"
								min={0.4}
								max={2}
								step={0.05}
								value={currentScale}
								onChange={(e) =>
									dispatch({
										type: 'SET_SYMBOL_SCALE',
										payload: Number(e.target.value),
									})
								}
								aria-label={lang === 'en' ? 'Symbol size' : 'Розмір символу'}
								className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-amber-200 accent-amber-700 dark:bg-stone-700"
							/>
							<div className="flex justify-between text-xs text-stone-400">
								<span>40%</span>
								<span>100%</span>
								<span>200%</span>
							</div>
						</div>
					</div>
				</div>
			) : (
				<p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
					{lang === 'en'
						? 'Tap a symbol above to place it. Drag any copy directly on the egg, or drag outside the egg to remove.'
						: 'Натисни на символ вище, щоб додати його. Перетягуй будь-яку копію по яйцю, або витягни за край яйця, щоб видалити.'}
				</p>
			)}

			<div className="flex gap-3 pt-1">
				<button
					type="button"
					onClick={onBack}
					className="w-1/3 rounded-xl border border-stone-300 bg-white py-3.5 text-base font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
				>
					{lang === 'en' ? '← Back' : '← Назад'}
				</button>
				<button
					type="button"
					onClick={onFinish}
					className="w-2/3 rounded-xl bg-emerald-700 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99]"
				>
					{lang === 'en' ? 'Finish & Save ✓' : 'Завершити та зберегти ✓'}
				</button>
			</div>
		</div>
	);
}
