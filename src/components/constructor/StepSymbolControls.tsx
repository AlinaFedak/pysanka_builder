'use client';

import React, { useEffect, useState } from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { SymbolItem, SymmetryMode } from '@/types/pysanka';

interface StepSymbolControlsProps {
	onBack: () => void;
	onFinish: () => void;
}

const SYMMETRY_BADGES: { value: SymmetryMode; label: string }[] = [
	{ value: 'none', label: 'Без повтору' },
	{ value: 'all', label: 'У кожній' },
	{ value: 'alternate', label: 'Через 1' },
	{ value: 'mirror', label: 'Дзеркально' },
];

export function StepSymbolControls({ onBack, onFinish }: StepSymbolControlsProps) {
	const { state, dispatch } = usePysanka();
	const { placedSymbols, structure, symmetry } = state.config;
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

	return (
		<div className="space-y-4">
			<div>
				<h2 className="text-base font-bold text-stone-800">4. Додати символи</h2>

				{loading && (
					<div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-center text-sm text-stone-500">
						Завантаження каталогу символів...
					</div>
				)}

				{error && (
					<div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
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
								className="rounded-xl border border-stone-200 bg-white p-2.5 text-left transition hover:border-amber-500 hover:bg-amber-50/50 active:scale-[0.98]"
							>
								<div className="text-xs font-semibold text-stone-900">{sym.name}</div>
								<div className="mt-0.5 text-[10px] text-amber-800">{sym.region}</div>
							</button>
						))}
					</div>
				)}
			</div>

			{selectedSymbol ? (
				<div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-3">
					<div className="flex items-center justify-between">
						<span className="text-xs font-semibold text-stone-800">
							Обрано: {selectedSymbol.name}
						</span>
						<button
							type="button"
							onClick={() => dispatch({ type: 'REMOVE_SELECTED' })}
							className="rounded-lg bg-red-100 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-200"
						>
							Видалити
						</button>
					</div>

					{/* Перемикач симетрії для обраного елемента */}
					{structure !== 'freestyle' && (
						<div>
							<span className="block text-[11px] font-medium text-stone-600">
								Повторення по секторах:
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
													: 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
											}`}
										>
											{badge.label}
										</button>
									);
								})}
							</div>
						</div>
					)}

					<div className="flex items-center justify-between gap-2">
						<div className="grid grid-cols-3 gap-1">
							<div />
							<button
								type="button"
								onClick={() => dispatch({ type: 'MOVE_SYMBOL', payload: { dx: 0, dy: -3 } })}
								className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-bold hover:bg-stone-100"
								title="Вгору"
							>
								↑
							</button>
							<div />
							<button
								type="button"
								onClick={() => dispatch({ type: 'MOVE_SYMBOL', payload: { dx: -3, dy: 0 } })}
								className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-bold hover:bg-stone-100"
								title="Вліво"
							>
								←
							</button>
							<button
								type="button"
								onClick={() => dispatch({ type: 'MOVE_SYMBOL', payload: { dx: 0, dy: 3 } })}
								className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-bold hover:bg-stone-100"
								title="Вниз"
							>
								↓
							</button>
							<button
								type="button"
								onClick={() => dispatch({ type: 'MOVE_SYMBOL', payload: { dx: 3, dy: 0 } })}
								className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-bold hover:bg-stone-100"
								title="Вправо"
							>
								→
							</button>
						</div>

						{/* Кнопки масштабу */}
						<div className="flex flex-col gap-1.5">
							<span className="text-center text-[11px] text-stone-600">
								Розмір ({Math.round(selectedSymbol.scale * 100)}%)
							</span>
							<div className="flex gap-1.5">
								<button
									type="button"
									onClick={() => dispatch({ type: 'SCALE_SYMBOL', payload: -0.1 })}
									className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-bold hover:bg-stone-100"
								>
									−
								</button>
								<button
									type="button"
									onClick={() => dispatch({ type: 'SCALE_SYMBOL', payload: 0.1 })}
									className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-bold hover:bg-stone-100"
								>
									+
								</button>
							</div>
						</div>
					</div>
				</div>
			) : (
				<p className="text-xs text-stone-500">
					Натисніть на символ вище, щоб додати його на писанку. Перетягуйте елемент, щоб змінити положення
				</p>
			)}

			<div className="flex gap-3 pt-1">
				<button
					type="button"
					onClick={onBack}
					className="w-1/3 rounded-xl border border-stone-300 bg-white py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
				>
					← Назад
				</button>
				<button
					type="button"
					onClick={onFinish}
					className="w-2/3 rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99]"
				>
					Завершити та зберегти ✓
				</button>
			</div>
		</div>
	);
}