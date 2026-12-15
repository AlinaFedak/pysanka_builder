'use client';

import React, { Suspense } from 'react';
import { PysankaEditor } from '@/components/constructor/PysankaEditor';
import { usePreferences } from '@/context/PreferencesContext';

export default function CreatePysankaPage() {
	const { lang } = usePreferences();

	return (
		<main className="min-h-screen bg-amber-50/30 py-4 dark:bg-stone-950">
			<div className="mx-auto max-w-4xl px-4">
				<h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
					{lang === 'en' ? 'Pysanka Builder' : 'Конструктор писанки'}
				</h1>
				<p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
					{lang === 'en'
						? 'Choose the base, grid structure, and add traditional symbols'
						: 'Обери основу, структуру орнаменту та додай традиційні символи'}
				</p>
			</div>

			<Suspense
				fallback={
					<div className="mx-auto mt-6 max-w-4xl px-4">
						<div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400">
							{lang === 'en' ? 'Loading builder...' : 'Завантаження конструктора...'}
						</div>
					</div>
				}
			>
				<PysankaEditor />
			</Suspense>
		</main>
	);
}
