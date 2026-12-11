'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SavedPysanka } from '@/types/pysanka';
import { getSymmetryPositions } from '@/utils/symmetry';

const SPECIES_LABELS: Record<string, string> = {
	chicken: 'Куряче',
	goose: 'Гусяче',
	quail: 'Перепелине',
};

const COLOR_LABELS: Record<string, string> = {
	white: 'Біле',
	brown: 'Коричневе',
};

const STRUCTURE_LABELS: Record<string, string> = {
	freestyle: 'Фрістайл',
	halves: 'Половинки',
	quarters: 'Четвертинки',
	eighths: '1/8',
	sixteenths: '1/16',
};

export default function GalleryPage() {
	const [pysanky, setPysanky] = useState<SavedPysanka[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		async function loadGallery() {
			setLoading(true);
			setError(null);
			try {
				const response = await fetch('/api/pysanky');
				if (!response.ok) {
					throw new Error(`Помилка завантаження: ${response.status}`);
				}
				const serverItems: SavedPysanka[] = await response.json();

				const localRaw = localStorage.getItem('my_pysanky');
				const localItems: SavedPysanka[] = localRaw ? JSON.parse(localRaw) : [];

				const mergedMap = new Map<string, SavedPysanka>();
				[...localItems, ...serverItems].forEach((item) => {
					mergedMap.set(item.id, item);
				});

				setPysanky(Array.from(mergedMap.values()));
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Не вдалося завантажити галерею');
			} finally {
				setLoading(false);
			}
		}

		loadGallery();
	}, []);

	async function handleDelete(id: string) {
		try {
			await fetch(`/api/pysanky/${id}`, { method: 'DELETE' });

			setPysanky((prev) => prev.filter((item) => item.id !== id));

			const localRaw = localStorage.getItem('my_pysanky');
			if (localRaw) {
				const localItems: SavedPysanka[] = JSON.parse(localRaw);
				const updated = localItems.filter((item) => item.id !== id);
				localStorage.setItem('my_pysanky', JSON.stringify(updated));
			}
		} catch {
			alert('Не вдалося видалити писанку');
		}
	}

	return (
		<main className="min-h-screen bg-amber-50/30 py-6">
			<div className="mx-auto max-w-5xl px-4">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="text-2xl font-bold text-stone-900">Галерея писанок</h1>
						<p className="mt-1 text-sm text-stone-600">
							Збережені роботи та приклади традиційних розписів
						</p>
					</div>

					<Link
						href="/create?new=1"
						className="rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
					>
						+ Створити нову
					</Link>
				</div>

				{loading && (
					<div className="mt-8 rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
						Завантаження галереї...
					</div>
				)}

				{error && (
					<div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
						{error}
					</div>
				)}

				{!loading && !error && pysanky.length === 0 && (
					<div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center">
						<p className="text-sm text-stone-600">У галереї поки немає жодної писанки.</p>
						<Link
							href="/create?new=1"
							className="mt-4 inline-block rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
						>
							Створити першу писанку
						</Link>
					</div>
				)}

				{!loading && !error && pysanky.length > 0 && (
					<div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{pysanky.map((item) => {
							const eggSrc =
								item.species === 'quail'
									? '/assets/eggs/quail.png'
									: `/assets/eggs/${item.species}-${item.color || 'white'}.png`;

							const gridSrc =
								item.structure !== 'freestyle' && item.divider
									? `/assets/grids/${item.structure}-${item.divider}.png`
									: null;

							const maskStyles: React.CSSProperties = {
								WebkitMaskImage: `url(${eggSrc})`,
								maskImage: `url(${eggSrc})`,
								WebkitMaskSize: 'contain',
								maskSize: 'contain',
								WebkitMaskRepeat: 'no-repeat',
								maskRepeat: 'no-repeat',
								WebkitMaskPosition: 'center',
								maskPosition: 'center',
							};

							return (
								<article
									key={item.id}
									className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
								>
									<div>
										<div className="relative mx-auto aspect-[4/5] w-44 overflow-hidden rounded-xl bg-amber-50/50">
											<img
												src={eggSrc}
												alt={item.title}
												onError={(e) => {
													e.currentTarget.style.display = 'none';
												}}
												className="pointer-events-none absolute inset-0 h-full w-full object-contain"
											/>

											<div style={maskStyles} className="pointer-events-none absolute inset-0">
												{gridSrc && (
													<img
														src={gridSrc}
														alt=""
														onError={(e) => {
															e.currentTarget.style.display = 'none';
														}}
														className="pointer-events-none absolute inset-0 h-full w-full object-contain"
													/>
												)}
												{item.placedSymbols.map((sym) => {
													const symMode = sym.symmetry ?? item.symmetry ?? 'none';
													const points = getSymmetryPositions(
														sym.x,
														sym.y,
														item.structure,
														symMode
													);

													return points.map((pt, idx) => (
														<div
															key={`${sym.uid}-${idx}`}
															style={{
																left: `${pt.x}%`,
																top: `${pt.y}%`,
																transform: `translate(-50%, -50%) scale(${sym.scale * 0.55})`,
															}}
															className="pointer-events-none absolute flex items-center justify-center"
														>
															<img
																src={sym.imageUrl}
																alt={sym.name}
																onError={(e) => {
																	e.currentTarget.style.display = 'none';
																}}
																className="h-12 w-12 object-contain"
															/>
														</div>
													));
												})}
											</div>
										</div>

										<h2 className="mt-4 text-base font-bold text-stone-900">{item.title}</h2>
										<p className="text-xs text-stone-500">Автор: {item.author}</p>

										<div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
											<span className="rounded-lg bg-amber-100/80 px-2 py-0.5 font-medium text-amber-950">
												{SPECIES_LABELS[item.species] || item.species}
											</span>
											{item.species !== 'quail' && item.color && (
												<span className="rounded-lg bg-stone-100 px-2 py-0.5 text-stone-700">
													{COLOR_LABELS[item.color] || item.color}
												</span>
											)}
											<span className="rounded-lg bg-stone-100 px-2 py-0.5 text-stone-700">
												{STRUCTURE_LABELS[item.structure] || item.structure}
											</span>
											<span className="rounded-lg bg-stone-100 px-2 py-0.5 text-stone-700">
												Символів: {item.placedSymbols.length}
											</span>
										</div>
									</div>

									<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
										<div className="flex items-center gap-1.5">
											<Link
												href={`/create?edit=${item.id}`}
												className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
											>
												Редагувати
											</Link>
											<Link
												href={`/create?copy=${item.id}`}
												className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
											>
												Копіювати
											</Link>
										</div>

										<button
											type="button"
											onClick={() => handleDelete(item.id)}
											className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
										>
											Видалити
										</button>
									</div>
								</article>
							);
						})}
					</div>
				)}
			</div>
		</main>
	);
}