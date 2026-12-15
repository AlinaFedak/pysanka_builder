'use client';

import React from 'react';
import Link from 'next/link';
import { usePreferences } from '@/context/PreferencesContext';

export default function HomePage() {
	const { lang } = usePreferences();

	return (
		<main className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
			{/* Головний блок (Hero) */}
			<section className="rounded-3xl border border-amber-200/80 bg-white p-6 text-center shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-12">
				<span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
					{lang === 'en'
						? 'Traditional Art in Digital Format'
						: 'Традиційне мистецтво у цифровому форматі'}
				</span>

				<h1 className="mt-4 text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-4xl">
					{lang === 'en' ? 'Create your own pysanka online' : 'Створіть власну писанку онлайн'}
				</h1>

				<p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-stone-300 sm:text-base">
					{lang === 'en'
						? 'Choose an egg base, divide the shell into traditional grids or paint freely, combine protective symbols from different regions, and save your designs to the gallery.'
						: 'Обери основу яйця, поділи полотно на традиційні клини або малюй вільно, поєднуй оберегові символи різних регіонів та зберігай свої роботи у спільну галерею.'}
				</p>

				<div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
					<Link
						href="/create?new=1"
						className="rounded-xl bg-amber-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
					>
						{lang === 'en' ? 'Open Builder ➔' : 'Перейти до конструктора ➔'}
					</Link>
					<Link
						href="/symbols"
						className="rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
					>
						{lang === 'en' ? 'Symbol Guide' : 'Довідник символів'}
					</Link>
				</div>
			</section>

			{/* Три кроки роботи */}
			<section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
						1
					</div>
					<h2 className="mt-3 text-base font-bold text-stone-900 dark:text-stone-100">
						{lang === 'en' ? 'Choose Base' : 'Вибір основи'}
					</h2>
					<p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
						{lang === 'en'
							? 'Chicken, goose, or speckled quail egg with natural shell shades.'
							: 'Куряче, гусяче чи рябе перепелине яйце з вибором природного відтінку шкаралупи.'}
					</p>
				</div>

				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
						2
					</div>
					<h2 className="mt-3 text-base font-bold text-stone-900 dark:text-stone-100">
						{lang === 'en' ? 'Divide Surface' : 'Поділ поверхні'}
					</h2>
					<p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
						{lang === 'en'
							? 'Classic division into halves, quarters, 1/8, 1/16, or freestyle layout.'
							: 'Класичний поділ на половинки, четвертинки, 1/8, 1/16 або вільний композиційний стиль.'}
					</p>
				</div>

				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
						3
					</div>
					<h2 className="mt-3 text-base font-bold text-stone-900 dark:text-stone-100">
						{lang === 'en' ? 'Traditional Symbols' : 'Традиційні символи'}
					</h2>
					<p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
						{lang === 'en'
							? 'Add solar signs, stars, Berehynia, and endless meanders with rotation and scaling.'
							: 'Додавання солярних знаків, ружі, берегині та безконечника з поворотом, масштабом і фарбуванням.'}
					</p>
				</div>
			</section>
		</main>
	);
}
