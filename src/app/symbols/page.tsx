import React from 'react';
import Link from 'next/link';
import symbolsData from '@/data/symbols.json';
import { SymbolItem } from '@/types/pysanka';

export const metadata = {
	title: 'Довідник символів | Писанкар',
	description: 'Традиційні писанкові символи, їхнє значення та регіони поширення',
};

export default function SymbolsCatalogPage() {
	const symbols = symbolsData as SymbolItem[];

	return (
		<main className="mx-auto max-w-5xl px-4 py-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-stone-900">Довідник писанкових символів</h1>
					<p className="mt-1 text-sm text-stone-600">
						Значення традиційних знаків-оберегів та їхні історичні регіони
					</p>
				</div>

				<Link
					href="/create"
					className="rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
				>
					Використати в конструкторі ➔
				</Link>
			</div>

			<div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{symbols.map((symbol) => (
					<article
						key={symbol.id}
						className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-amber-300"
					>
						<div>
							<div className="flex items-center justify-between gap-3">
								<div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50/60 p-2">
									<img
										src={symbol.imageUrl}
										alt={symbol.name}
										className="h-full w-full object-contain"
									/>
								</div>

								<span className="rounded-full bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-950">
									{symbol.region}
								</span>
							</div>

							<h2 className="mt-4 text-base font-bold text-stone-900">{symbol.name}</h2>
							<p className="mt-1.5 text-xs leading-relaxed text-stone-600">{symbol.meaning}</p>
						</div>

						<div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
							<span className="font-mono text-[11px] text-stone-400">{symbol.id}</span>
							<Link
								href={`/symbols/${symbol.id}`}
								className="font-semibold text-amber-800 hover:text-amber-950"
							>
								Детальніше →
							</Link>
						</div>
					</article>
				))}
			</div>
		</main>
	);
}