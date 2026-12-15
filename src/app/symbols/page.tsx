import React from 'react';
import symbolsData from '@/data/symbols.json';
import { SymbolItem } from '@/types/pysanka';
import { SymbolsCatalogView } from '@/components/symbols/SymbolsCatalogView';

export const metadata = {
	title: 'Довідник символів | Писанкар',
	description: 'Традиційні українські писанкові символи, їхнє значення та регіони поширення',
};

export default function SymbolsCatalogPage() {
	const symbols = symbolsData as SymbolItem[];
	return <SymbolsCatalogView symbols={symbols} />;
}
