'use client';

import React from 'react';
import Link from 'next/link';
import { usePreferences } from '@/context/PreferencesContext';
import { SymbolItem } from '@/types/pysanka';

export function SymbolDetailView({ symbol }: { symbol: SymbolItem }) {
	const { lang } = usePreferences();

	const title = lang === 'en' ? symbol.nameEn || symbol.name : symbol.name;
	const region = lang === 'en' ? symbol.regionEn || symbol.region : symbol.region;
	const meaning = lang === 'en' ? symbol.meaningEn || symbol.meaning : symbol.meaning;
	const origin = lang === 'en' ? symbol.originEn || symbol.origin : symbol.origin;
	const colorsMeaning =
		lang === 'en' ? symbol.colorsMeaningEn || symbol.colorsMeaning : symbol.colorsMeaning;
	const placement =
		lang === 'en' ? symbol.placementEn || symbol.placement : symbol.placement;

	return (
		<>
			<Link
				href="/symbols"
				className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 transition hover:text-amber-800 dark:text-stone-400 dark:hover:text-amber-400"
			>
				{lang === 'en' ? '← Back to Symbol Guide' : '← Назад до довідника символів'}
			</Link>

			<article className="mt-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-[#2c2825] sm:p-8">
				<div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
					<div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-stone-600 dark:bg-[#f2ece1]">
						<img
							src={symbol.imageUrl}
							alt={title}
							className="h-full w-full object-contain"
						/>
					</div>

					<div className="flex-1 text-center sm:text-left">
						<span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950 dark:bg-amber-900/50 dark:text-amber-300">
							{lang === 'en' ? `Region: ${region}` : `Регіон: ${region}`}
						</span>

						<h1 className="mt-3 text-2xl font-bold text-stone-900 dark:text-stone-100">
							{title}
						</h1>

						<p className="mt-2.5 text-sm leading-relaxed text-stone-700 dark:text-stone-200">
							{meaning}
						</p>
					</div>
				</div>

				{/* Розширена етнографічна інформація */}
				<div className="mt-7 grid grid-cols-1 gap-4 border-t border-stone-100 pt-6 dark:border-stone-700/80 sm:grid-cols-3">
					{origin && (
						<div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-stone-700 dark:bg-stone-800/60">
							<h2 className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-400">
								{lang === 'en' ? 'Origin & Symbolism' : 'Походження та зміст'}
							</h2>
							<p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
								{origin}
							</p>
						</div>
					)}

					{colorsMeaning && (
						<div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-stone-700 dark:bg-stone-800/60">
							<h2 className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-400">
								{lang === 'en' ? 'Traditional Palette' : 'Традиційні барви'}
							</h2>
							<p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
								{colorsMeaning}
							</p>
						</div>
					)}

					{placement && (
						<div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-stone-700 dark:bg-stone-800/60">
							<h2 className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-400">
								{lang === 'en' ? 'Composition & Gifting' : 'Композиція та дарування'}
							</h2>
							<p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
								{placement}
							</p>
						</div>
					)}
				</div>

				<div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5 dark:border-stone-700/80">
					<Link
						href="/create"
						className="inline-block rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
					>
						{lang === 'en'
							? 'Add this symbol to pysanka ➔'
							: 'Додати цей символ на писанку ➔'}
					</Link>
				</div>
			</article>
		</>
	);
}
