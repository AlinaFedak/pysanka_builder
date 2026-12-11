'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ConstructorStep, usePysanka } from '@/context/PysankaContext';
import { SavedPysanka } from '@/types/pysanka';
import { EggCanvas } from './EggCanvas';
import { StepBaseSelector } from './StepBaseSelector';
import { StepGridSelector } from './StepGridSelector';
import { StepSymbolControls } from './StepSymbolControls';
import { SaveModal } from './SaveModal';

const STEPS: { num: ConstructorStep; label: string }[] = [
	{ num: 1, label: 'Основа' },
	{ num: 2, label: 'Сітка' },
	{ num: 3, label: 'Символи' },
];

export function PysankaEditor() {
	const { state, dispatch } = usePysanka();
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

	return (
		<div className="mx-auto max-w-4xl px-4 py-6">
			{state.editingId && (
				<div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-100/70 px-4 py-2.5 text-xs text-amber-950">
					<span>
						Режим редагування ескізу: <strong>{state.draftTitle}</strong>
					</span>
					<button
						type="button"
						onClick={handleReset}
						className="font-semibold text-amber-900 underline hover:text-amber-700"
					>
						Вийти з редагування (почати нову)
					</button>
				</div>
			)}

			<div className="mb-6 flex items-center justify-between rounded-2xl border border-amber-200/80 bg-white px-4 py-3 shadow-sm">
				<div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold sm:gap-2 sm:text-sm">
					{STEPS.map((item, idx) => {
						const isActive = state.step === item.num;
						return (
							<React.Fragment key={item.num}>
								{idx > 0 && <span className="text-stone-300">/</span>}
								<button
									type="button"
									onClick={() => dispatch({ type: 'SET_STEP', payload: item.num })}
									className={`flex items-center gap-1.5 rounded-xl px-2 py-1 transition ${
										isActive
											? 'bg-amber-50 text-stone-900'
											: 'text-stone-500 hover:bg-stone-50 hover:text-amber-900'
									}`}
								>
									<span
										className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
											isActive ? 'bg-amber-700 text-white' : 'bg-amber-100 text-amber-900'
										}`}
									>
										{item.num}
									</span>
									<span>{item.label}</span>
								</button>
							</React.Fragment>
						);
					})}
				</div>

				<button
					type="button"
					onClick={handleReset}
					className="text-xs font-medium text-stone-500 hover:text-red-600"
				>
					Скинути
				</button>
			</div>

			<div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
				<div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
					<EggCanvas />
				</div>

				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
					{state.step === 1 && (
						<StepBaseSelector onNext={() => dispatch({ type: 'SET_STEP', payload: 2 })} />
					)}
					{state.step === 2 && (
						<StepGridSelector
							onBack={() => dispatch({ type: 'SET_STEP', payload: 1 })}
							onNext={() => dispatch({ type: 'SET_STEP', payload: 3 })}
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