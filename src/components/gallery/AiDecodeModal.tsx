'use client';

import React, { useEffect, useState } from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { SavedPysanka } from '@/types/pysanka';

interface AiDecodeModalProps {
	pysanka: SavedPysanka | null;
	onClose: () => void;
}

interface DecodedResult {
	headline: string;
	meaning: string;
	wish: string;
}

function AiDecodeContent({
	pysanka,
	onClose,
}: {
	pysanka: SavedPysanka;
	onClose: () => void;
}) {
	const { lang } = usePreferences();
	const [loading, setLoading] = useState(true);
	const [result, setResult] = useState<DecodedResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [copiedWish, setCopiedWish] = useState(false);

	useEffect(() => {
		let cancelled = false;

		fetch('/api/ai', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				action: 'decode_pysanka',
				pysanka,
				lang,
			}),
		})
			.then(async (res) => {
				const data = await res.json();
				if (!res.ok) {
					throw new Error(data.error || 'Failed to decode');
				}
				return data as DecodedResult;
			})
			.then((data) => {
				if (!cancelled) {
					setResult(data);
				}
			})
			.catch((err) => {
				if (!cancelled) {
					setError(
						err instanceof Error
							? err.message
							: lang === 'en'
								? 'Could not decode symbols'
								: 'Не вдалося розшифрувати писанку'
					);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [pysanka, lang]);

	async function handleCopyWish() {
		if (!result?.wish) return;
		await navigator.clipboard.writeText(result.wish);
		setCopiedWish(true);
		setTimeout(() => setCopiedWish(false), 2000);
	}

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
			onClick={onClose}
		>
			<div
				className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-700 dark:bg-stone-900"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="flex items-start justify-between gap-3">
					<div>
						<span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950 dark:bg-amber-900/40 dark:text-amber-200">
							{lang === 'en' ? '✨ AI Symbol Reading' : '✨ AI-розшифрування символіки'}
						</span>
						<h2 className="mt-1.5 text-lg font-bold text-stone-900 dark:text-stone-100">
							«{pysanka.title}»
						</h2>
					</div>

					<button
						type="button"
						onClick={onClose}
						className="rounded-lg px-2 py-1 text-sm text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
					>
						✕
					</button>
				</div>

				<div className="mt-4">
					{loading && (
						<div className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-6 text-center text-xs text-stone-600 dark:border-stone-700 dark:bg-stone-800/60 dark:text-stone-300">
							{lang === 'en'
								? 'Reading traditional signs and colors...'
								: 'Читаю поєднання знаків, кольорів та поділу...'}
						</div>
					)}

					{error && (
						<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
							{error}
						</div>
					)}

					{result && (
						<div className="space-y-4">
							<p className="text-sm font-bold text-amber-900 dark:text-amber-300">
								{result.headline}
							</p>

							<div className="space-y-2.5 whitespace-pre-line text-xs leading-relaxed text-stone-700 dark:text-stone-300">
								{result.meaning}
							</div>

							{result.wish && (
								<div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 dark:border-amber-800/50 dark:bg-amber-950/30">
									<div className="flex items-center justify-between gap-2">
										<span className="text-[11px] font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
											{lang === 'en' ? 'Gift Blessing' : 'Побажання для дарування'}
										</span>
										<button
											type="button"
											onClick={handleCopyWish}
											className="text-[11px] font-semibold text-amber-800 underline hover:text-amber-950 dark:text-amber-300"
										>
											{copiedWish
												? lang === 'en'
													? 'Copied!'
													: 'Скопійовано!'
												: lang === 'en'
													? 'Copy wish'
													: 'Скопіювати'}
										</button>
									</div>
									<p className="mt-1.5 text-xs italic text-stone-800 dark:text-stone-200">
										«{result.wish}»
									</p>
								</div>
							)}
						</div>
					)}
				</div>

				<div className="mt-5 flex justify-end">
					<button
						type="button"
						onClick={onClose}
						className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
					>
						{lang === 'en' ? 'Close' : 'Зрозуміло'}
					</button>
				</div>
			</div>
		</div>
	);
}

export function AiDecodeModal({ pysanka, onClose }: AiDecodeModalProps) {
	if (!pysanka) return null;
	return <AiDecodeContent key={pysanka.id} pysanka={pysanka} onClose={onClose} />;
}
