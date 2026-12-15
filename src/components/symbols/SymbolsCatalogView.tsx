'use client';

import React from 'react';
import Link from 'next/link';
import { usePreferences } from '@/context/PreferencesContext';
import { SymbolItem } from '@/types/pysanka';

export function SymbolsCatalogView({ symbols }: { symbols: SymbolItem[] }) {
	const { lang } = usePreferences();

	return (
		<main className="mx-auto max-w-5xl px-4 py-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
						{lang === 'en' ? 'Pysanka Symbol Guide' : 'Довідник писанкових символів'}
					</h1>
					<p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
						{lang === 'en'
							? 'Meanings of traditional protective signs and their historical regions'
							: 'Значення традиційних знаків-оберегів та їхні історичні регіони'}
					</p>
				</div>

				<Link
					href="/create"
					className="rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
				>
					{lang === 'en' ? 'Use in Builder ➔' : 'Використати в конструкторі ➔'}
				</Link>
			</div>

			<div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{symbols.map((symbol) => {
					const title = lang === 'en' ? symbol.nameEn || symbol.name : symbol.name;
					const region = lang === 'en' ? symbol.regionEn || symbol.region : symbol.region;
					const meaning = lang === 'en' ? symbol.meaningEn || symbol.meaning : symbol.meaning;

					return (
						<Link
							key={symbol.id}
							href={`/symbols/${symbol.id}`}
							className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-stone-700 dark:bg-[#2c2825] dark:hover:border-amber-500/70"
						>
							<div>
								<div className="flex items-center justify-between gap-3">
									<div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50/80 p-2 dark:border-stone-600 dark:bg-[#f2ece1]">
										<img
											src={symbol.imageUrl}
											alt={title}
											className="h-full w-full object-contain transition-transform group-hover:scale-105"
										/>
									</div>

									<span className="rounded-full bg-amber-100/90 px-3 py-1 text-xs font-semibold text-amber-950 dark:bg-amber-900/50 dark:text-amber-300">
										{region}
									</span>
								</div>

								<h2 className="mt-4 text-base font-bold text-stone-900 transition-colors group-hover:text-amber-800 dark:text-stone-100 dark:group-hover:text-amber-400">
									{title}
								</h2>
								<p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
									{meaning}
								</p>
							</div>

							<div className="mt-4 flex items-center justify-end border-t border-stone-100 pt-3 text-xs dark:border-stone-700/80">
								<span className="font-semibold text-amber-700 transition-transform group-hover:translate-x-0.5 dark:text-amber-400">
									{lang === 'en' ? 'Details →' : 'Детальніше →'}
								</span>
							</div>
						</Link>
					);
				})}
			</div>
		</main>
	);
}
