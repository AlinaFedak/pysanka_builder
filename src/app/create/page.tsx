import React, { Suspense } from 'react';
import { PysankaEditor } from '@/components/constructor/PysankaEditor';

export const metadata = {
	title: 'Конструктор писанок | Створити власну писанку',
	description: 'Інтерактивний поетапний редактор української писанки',
};

export default function CreatePysankaPage() {
	return (
		<main className="min-h-screen bg-amber-50/30 py-4">
			<div className="mx-auto max-w-4xl px-4">
				<h1 className="text-2xl font-bold text-stone-900">Конструктор писанки</h1>
				<p className="mt-1 text-sm text-stone-600">
					Оберіть основу, структуру орнаменту та додайте елементи 
				</p>
			</div>

			<Suspense
				fallback={
					<div className="mx-auto mt-6 max-w-4xl px-4">
						<div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
							Завантаження конструктора...
						</div>
					</div>
				}
			>
				<PysankaEditor />
			</Suspense>
		</main>
	);
}