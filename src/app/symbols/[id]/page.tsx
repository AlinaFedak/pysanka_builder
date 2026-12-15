import React from 'react';
import { notFound } from 'next/navigation';
import symbolsData from '@/data/symbols.json';
import { SymbolItem } from '@/types/pysanka';
import { SymbolDetailView } from '@/components/symbols/SymbolDetailView';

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

export default async function SymbolDetailPage({ params }: SymbolPageProps) {
	const { id } = await params;
	const symbols = symbolsData as SymbolItem[];
	const symbol = symbols.find((item) => item.id === id);

	if (!symbol) {
		notFound();
	}

	return <SymbolDetailView symbol={symbol} />;
}
