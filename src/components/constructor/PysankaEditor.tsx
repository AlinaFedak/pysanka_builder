'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ConstructorStep, usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import { SavedPysanka } from '@/types/pysanka';
import { DYE_STAGES } from '@/utils/colors';
import { EggCanvas } from './EggCanvas';
import { StepBaseSelector } from './StepBaseSelector';
import { StepGridSelector } from './StepGridSelector';
import { StepSymbolControls } from './StepSymbolControls';
import { SaveModal } from './SaveModal';

const STEPS: { num: ConstructorStep; labelUk: string; labelEn: string }[] = [
	{ num: 1, labelUk: 'Основа', labelEn: 'Base' },
	{ num: 2, labelUk: 'Сітка', labelEn: 'Grid' },
	{ num: 3, labelUk: 'Символи', labelEn: 'Symbols' },
];

export function PysankaEditor() {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const [isSaveOpen, setIsSaveOpen] = useState(false);
	const router = useRouter();
	const searchParams = useSearchParams();

	useEffect(() => {
		const isNew = searchParams.get('new');
		const editId = searchParams.get('edit');
		const copyId = searchParams.get('copy');

		if (isNew === '1') {
			dispatch({ type: 'RESET' });
			router.replace('/create');
			return;
		}

		const targetId = editId || copyId;
		const mode: 'edit' | 'copy' | null = editId ? 'edit' : copyId ? 'copy' : null;

		if (targetId && mode) {
			const loadTarget = async () => {
				const localRaw = localStorage.getItem('my_pysanky');
				const localItems: SavedPysanka[] = localRaw ? JSON.parse(localRaw) : [];
				let found = localItems.find((item) => item.id === targetId);

				if (!found) {
					try {
						const res = await fetch(`/api/pysanky/${targetId}`);
						if (res.ok) {
							found = await res.json();
						}
					} catch {
						// Ігноруємо помилку мережі, якщо запис не знайдено
					}
				}

				if (found) {
					dispatch({
						type: 'LOAD_PYSANKA',
						payload: { pysanka: found, mode },
					});
				}
				router.replace('/create');
			};

			loadTarget();
		}
	}, [searchParams, dispatch, router]);

	const handleReset = () => {
		dispatch({ type: 'RESET' });
	};

	const { mode, dyeStage, isWaxMelted } = state.config;
	const canUndoDye = state.dyeHistory.length > 0 || isWaxMelted;
	const currentStageInfo = DYE_STAGES.find((s) => s.value === dyeStage);

	return (
		<div className="mx-auto max-w-4xl px-4 py-6">
			{/* Вкладки режиму конструктора */}
			<div className="mb-4 flex rounded-2xl border border-amber-200/80 bg-amber-100/50 p-1 dark:border-stone-700 dark:bg-stone-800/80">
				<button
					type="button"
					onClick={() => dispatch({ type: 'SET_MODE', payload: 'sketch' })}
					className={`w-1/2 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
						mode === 'sketch'
							? 'bg-white text-stone-900 shadow-sm dark:bg-stone-900 dark:text-stone-100'
							: 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
					}`}
				>
					{lang === 'en' ? 'Standard Sketch' : 'Звичайний ескіз'}
				</button>
				<button
					type="button"
					onClick={() => dispatch({ type: 'SET_MODE', payload: 'wax' })}
					className={`w-1/2 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
						mode === 'wax'
							? 'bg-white text-amber-950 shadow-sm dark:bg-stone-900 dark:text-amber-300'
							: 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
					}`}
				>
					{lang === 'en' ? 'Wax & Natural Dyes' : 'З воском та барвниками'}
				</button>
			</div>

			{/* Поетапна панель фарбування воском */}
			{mode === 'wax' && (
				<div className="mb-4 space-y-3 rounded-2xl border border-amber-300/80 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div>
							<h2 className="text-xs font-bold uppercase tracking-wide text-amber-900 dark:text-amber-400">
								{lang === 'en'
									? 'Step-by-step dyeing (light to dark)'
									: 'Поетапне фарбування (від світлого до темного)'}
							</h2>
							<p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
								{isWaxMelted
									? lang === 'en'
										? 'Wax melted — all preserved color layers are revealed.'
										: 'Віск розтоплено — видно всі зафіксовані кольорові шари.'
									: lang === 'en'
										? `Current bath: ${currentStageInfo?.labelEn}. Add waxed symbols, then dip into the next dye.`
										: `Поточний етап: ${currentStageInfo?.labelUk}. Нанеси символи воском і занур у наступну фарбу.`}
							</p>
						</div>

						<div className="flex items-center gap-2">
							<button
								type="button"
								disabled={!canUndoDye}
								onClick={() => dispatch({ type: 'UNDO_DYE_STEP' })}
								className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
							>
								{lang === 'en' ? '← Step back' : '← Крок назад'}
							</button>

							<button
								type="button"
								disabled={isWaxMelted}
								onClick={() => dispatch({ type: 'MELT_WAX' })}
								className="rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-50"
							>
								{lang === 'en' ? 'Melt wax' : 'Стерти віск'}
							</button>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
						{DYE_STAGES.map((stage) => {
							const active = dyeStage === stage.value && !isWaxMelted;
							return (
								<button
									key={stage.value}
									type="button"
									onClick={() => dispatch({ type: 'DIP_DYE', payload: stage.value })}
									className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition ${
										active
											? 'border-amber-700 bg-amber-50 text-stone-900 ring-2 ring-amber-500/30 dark:border-amber-500 dark:bg-amber-950/50 dark:text-stone-100'
											: 'border-stone-200 bg-stone-50/70 text-stone-700 hover:bg-white dark:border-stone-700 dark:bg-stone-800/70 dark:text-stone-300 dark:hover:bg-stone-800'
									}`}
								>
									<span className={`h-3.5 w-3.5 shrink-0 rounded-full border ${stage.swatchClass}`} />
									<span className="truncate">
										{stage.stepNum}. {lang === 'en' ? stage.labelEn : stage.labelUk}
									</span>
								</button>
							);
						})}
					</div>
				</div>
			)}

			{state.editingId && (
				<div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-100/70 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
					<span>
						{lang === 'en' ? 'Editing sketch:' : 'Режим редагування ескізу:'}{' '}
						<strong>{state.draftTitle}</strong>
					</span>
					<button
						type="button"
						onClick={handleReset}
						className="font-semibold text-amber-900 underline hover:text-amber-700 dark:text-amber-300"
					>
						{lang === 'en' ? 'Exit editing (start new)' : 'Вийти з редагування (почати нову)'}
					</button>
				</div>
			)}

			{/* Послідовний індикатор кроків */}
			<div className="mb-6 flex items-center justify-between rounded-2xl border border-amber-200/80 bg-white px-4 py-3 shadow-sm dark:border-stone-700 dark:bg-stone-900">
				<div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold sm:gap-2 sm:text-sm">
					{STEPS.map((item, idx) => {
						const isActive = state.step === item.num;
						const isUnlocked = item.num <= state.maxUnlockedStep;

						return (
							<React.Fragment key={item.num}>
								{idx > 0 && <span className="text-stone-300 dark:text-stone-600">/</span>}
								<button
									type="button"
									disabled={!isUnlocked}
									onClick={() => dispatch({ type: 'SET_STEP', payload: item.num })}
									className={`flex items-center gap-1.5 rounded-xl px-2 py-1 transition ${
										isActive
											? 'bg-amber-50 text-stone-900 dark:bg-amber-950/50 dark:text-stone-100'
											: isUnlocked
												? 'text-stone-600 hover:bg-stone-50 hover:text-amber-900 dark:text-stone-300 dark:hover:bg-stone-800'
												: 'cursor-not-allowed text-stone-400 opacity-50 dark:text-stone-600'
									}`}
								>
									<span
										className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
											isActive
												? 'bg-amber-700 text-white'
												: isUnlocked
													? 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
													: 'bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-600'
										}`}
									>
										{item.num}
									</span>
									<span>{lang === 'en' ? item.labelEn : item.labelUk}</span>
								</button>
							</React.Fragment>
						);
					})}
				</div>

				<button
					type="button"
					onClick={handleReset}
					className="text-xs font-medium text-stone-500 hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400"
				>
					{lang === 'en' ? 'Reset' : 'Скинути'}
				</button>
			</div>

			{/* Полотно та панель налаштувань */}
			<div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
				<div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-900">
					<EggCanvas />
				</div>

				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-700 dark:bg-stone-900">
					{state.step === 1 && (
						<StepBaseSelector
							onNext={() => dispatch({ type: 'UNLOCK_AND_GO_STEP', payload: 2 })}
						/>
					)}
					{state.step === 2 && (
						<StepGridSelector
							onBack={() => dispatch({ type: 'SET_STEP', payload: 1 })}
							onNext={() => dispatch({ type: 'UNLOCK_AND_GO_STEP', payload: 3 })}
						/>
					)}
					{state.step === 3 && (
						<StepSymbolControls
							onBack={() => dispatch({ type: 'SET_STEP', payload: 2 })}
							onFinish={() => setIsSaveOpen(true)}
						/>
					)}
				</div>
			</div>

			<SaveModal isOpen={isSaveOpen} onClose={() => setIsSaveOpen(false)} />
		</div>
	);
}
