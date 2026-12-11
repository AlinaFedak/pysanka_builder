import React from 'react';
import Link from 'next/link';

export default function HomePage() {
	return (
		<main className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
			<section className="rounded-3xl border border-amber-200/80 bg-white p-6 text-center shadow-sm sm:p-12">
				<span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
					Традиційне мистецтво у цифровому форматі
				</span>

				<h1 className="mt-4 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
					Створіть власну українську писанку онлайн
				</h1>

				<p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
					Оберіть основу яйця, поділіть полотно на традиційні клини або малюйте вільно, поєднуйте
					оберегові символи різних регіонів України та зберігайте свої роботи у спільну галерею.
				</p>

				<div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
					<Link
						href="/create?new=1"
						className="rounded-xl bg-amber-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
					>
						Перейти до конструктора ➔
					</Link>
					<Link
						href="/symbols"
						className="rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
					>
						Довідник символів
					</Link>
				</div>
			</section>

			<section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-900">
						1
					</div>
					<h2 className="mt-3 text-base font-bold text-stone-900">Вибір основи</h2>
					<p className="mt-1 text-xs leading-relaxed text-stone-600">
						Куряче, гусяче чи рябе перепелине яйце з вибором природного відтінку шкаралупи
					</p>
				</div>

				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-900">
						2
					</div>
					<h2 className="mt-3 text-base font-bold text-stone-900">Поділ поверхні</h2>
					<p className="mt-1 text-xs leading-relaxed text-stone-600">
						Класичний поділ на половинки, четвертинки, 1/8, 1/16 або вільний композиційний стиль
					</p>
				</div>

				<div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-900">
						3
					</div>
					<h2 className="mt-3 text-base font-bold text-stone-900">Традиційні символи</h2>
					<p className="mt-1 text-xs leading-relaxed text-stone-600">
						Додавання солярних знаків, ружі, берегині та безконечника з налаштуванням позиції й масштабу
					</p>
				</div>
			</section>
		</main>
	);
}