import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import symbolsData from '@/data/symbols.json';
import { SymbolItem } from '@/types/pysanka';

interface SymbolPageProps {
	params: Promise<{ id: string }>;
}

export function generateStaticParams() {
	const symbols = symbolsData as SymbolItem[];
	return symbols.map((symbol) => ({
		id: symbol.id,
	}));
}

export async function generateMetadata({ params }: SymbolPageProps) {
	const { id } = await params;
	const symbols = symbolsData as SymbolItem[];
	const symbol = symbols.find((item) => item.id === id);

	if (!symbol) {
		return { title: 'Символ не знайдено | Писанкар' };
	}

	return {
		title: `${symbol.name} — Символіка | Писанкар`,
		description: symbol.meaning,
	};
}

async function SymbolDetails({ params }: SymbolPageProps) {
	const { id } = await params;
	const symbols = symbolsData as SymbolItem[];
	const symbol = symbols.find((item) => item.id === id);

	if (!symbol) {
		notFound();
	}

	return (
		<article className="mt-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
			<div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
				<div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
					<img
						src={symbol.imageUrl}
						alt={symbol.name}
						className="h-full w-full object-contain"
					/>
				</div>

				<div className="flex-1 text-center sm:text-left">
					<span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">
						Регіон: {symbol.region}
					</span>

					<h1 className="mt-3 text-2xl font-bold text-stone-900">{symbol.name}</h1>

					<p className="mt-3 text-sm leading-relaxed text-stone-600">{symbol.meaning}</p>

					<div className="mt-6">
						<Link
							href="/create"
							className="inline-block rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
						>
							Додати цей символ на писанку ➔
						</Link>
					</div>
				</div>
			</div>
		</article>
	);
}

export default function SymbolDetailPage({ params }: SymbolPageProps) {
	return (
		<main className="mx-auto max-w-3xl px-4 py-8">
			<Link
				href="/symbols"
				className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 transition hover:text-amber-800"
			>
				← Назад до довідника символів
			</Link>

			<Suspense
				fallback={
					<div className="mt-4 rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
						Завантаження опису символу...
					</div>
				}
			>
				<SymbolDetails params={params} />
			</Suspense>
		</main>
	);
}