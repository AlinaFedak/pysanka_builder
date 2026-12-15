'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SavedPysanka } from '@/types/pysanka';
import { getSymmetryPositions } from '@/utils/symmetry';
import { getEffectiveShellDyeHex, getSymbolHex } from '@/utils/colors';
import { usePreferences } from '@/context/PreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { mapRowToPysanka, supabase } from '@/lib/supabase';
import { AiDecodeModal } from '@/components/gallery/AiDecodeModal';

const SPECIES_LABELS: Record<string, { uk: string; en: string }> = {
	chicken: { uk: 'Куряче', en: 'Chicken' },
	goose: { uk: 'Гусяче', en: 'Goose' },
	quail: { uk: 'Перепелине', en: 'Quail' },
};

const COLOR_LABELS: Record<string, { uk: string; en: string }> = {
	white: { uk: 'Біле', en: 'White' },
	brown: { uk: 'Коричневе', en: 'Brown' },
};

const STRUCTURE_LABELS: Record<string, { uk: string; en: string }> = {
	freestyle: { uk: 'Фрістайл', en: 'Freestyle' },
	halves: { uk: 'Половинки', en: 'Halves' },
	quarters: { uk: 'Четвертинки', en: 'Quarters' },
	eighths: { uk: '1/8', en: '1/8' },
	sixteenths: { uk: '1/16', en: '1/16' },
};

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
	return new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => resolve(img);
		img.onerror = () => resolve(null);
		img.src = src;
	});
}

function traceEggFallbackPath(ctx: CanvasRenderingContext2D, species: SavedPysanka['species']) {
	ctx.beginPath();
	if (species === 'quail') {
		ctx.moveTo(400, 180);
		ctx.bezierCurveTo(530, 180, 610, 380, 610, 560);
		ctx.bezierCurveTo(610, 750, 520, 850, 400, 850);
		ctx.bezierCurveTo(280, 850, 190, 750, 190, 560);
		ctx.bezierCurveTo(190, 380, 270, 180, 400, 180);
	} else if (species === 'goose') {
		ctx.moveTo(400, 70);
		ctx.bezierCurveTo(560, 70, 670, 330, 670, 560);
		ctx.bezierCurveTo(670, 800, 550, 930, 400, 930);
		ctx.bezierCurveTo(250, 930, 130, 800, 130, 560);
		ctx.bezierCurveTo(130, 330, 240, 70, 400, 70);
	} else {
		ctx.moveTo(400, 100);
		ctx.bezierCurveTo(550, 100, 660, 350, 660, 560);
		ctx.bezierCurveTo(660, 780, 544, 900, 400, 900);
		ctx.bezierCurveTo(256, 900, 140, 780, 140, 560);
		ctx.bezierCurveTo(140, 350, 250, 100, 400, 100);
	}
	ctx.closePath();
}

async function exportPysankaToPng(item: SavedPysanka) {
	const width = 800;
	const height = 1000;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return;

	const eggSrc =
		item.species === 'quail'
			? '/assets/eggs/quail.png'
			: `/assets/eggs/${item.species}-${item.color || 'white'}.png`;

	const eggImg = await loadHtmlImage(eggSrc);

	if (eggImg) {
		ctx.drawImage(eggImg, 0, 0, width, height);
	} else {
		traceEggFallbackPath(ctx, item.species);
		ctx.fillStyle =
			item.species === 'quail'
				? '#dcd3c1'
				: item.color === 'brown'
					? '#c88a55'
					: '#faf7f2';
		ctx.fill();
		ctx.lineWidth = 6;
		ctx.strokeStyle = '#b45309';
		ctx.stroke();
	}

	const overlay = document.createElement('canvas');
	overlay.width = width;
	overlay.height = height;
	const octx = overlay.getContext('2d');
	if (!octx) return;

	const shellDyeHex = getEffectiveShellDyeHex(
		item.dyeStage || 'base',
		item.isWaxMelted ?? true,
		item.placedSymbols
	);

	if (shellDyeHex) {
		octx.fillStyle = shellDyeHex;
		octx.globalAlpha = 0.75;
		octx.fillRect(0, 0, width, height);
		octx.globalAlpha = 1;
	}

	const gridSrc =
		item.structure !== 'freestyle' && item.divider
			? `/assets/grids/${item.structure}-${item.divider}.png`
			: null;

	if (gridSrc) {
		const gridImg = await loadHtmlImage(gridSrc);
		if (gridImg) {
			octx.drawImage(gridImg, 0, 0, width, height);
		}
	}

	const symbolCache = new Map<string, HTMLImageElement | null>();
	for (const sym of item.placedSymbols) {
		if (!symbolCache.has(sym.imageUrl)) {
			symbolCache.set(sym.imageUrl, await loadHtmlImage(sym.imageUrl));
		}
	}

	for (const sym of item.placedSymbols) {
		const symImg = symbolCache.get(sym.imageUrl);
		if (!symImg) continue;

		const symMode = sym.symmetry ?? item.symmetry ?? 'none';
		const points = getSymmetryPositions(
			sym.x,
			sym.y,
			item.structure,
			symMode,
			item.species,
			sym.rotation ?? 0
		);

		const tintHex = getSymbolHex(sym.color);
		let drawable: CanvasImageSource = symImg;

		if (tintHex) {
			const tintCanvas = document.createElement('canvas');
			tintCanvas.width = 160;
			tintCanvas.height = 160;
			const tctx = tintCanvas.getContext('2d');
			if (tctx) {
				tctx.drawImage(symImg, 0, 0, 160, 160);
				tctx.globalCompositeOperation = 'source-in';
				tctx.fillStyle = tintHex;
				tctx.fillRect(0, 0, 160, 160);
				drawable = tintCanvas;
			}
		}

		const baseSize = 112 * sym.scale;

		for (const pt of points) {
			const cx = (pt.x / 100) * width;
			const cy = (pt.y / 100) * height;
			octx.save();
			octx.translate(cx, cy);
			octx.rotate((pt.rotation * Math.PI) / 180);
			octx.shadowColor = 'rgba(41, 37, 36, 0.55)';
			octx.shadowBlur = 3;
			octx.drawImage(drawable, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
			octx.restore();
		}
	}

	if (eggImg) {
		octx.globalCompositeOperation = 'destination-in';
		octx.drawImage(eggImg, 0, 0, width, height);
	} else {
		octx.globalCompositeOperation = 'destination-in';
		traceEggFallbackPath(octx, item.species);
		octx.fillStyle = '#000000';
		octx.fill();
	}

	ctx.drawImage(overlay, 0, 0);

	const dataUrl = canvas.toDataURL('image/png');
	const link = document.createElement('a');
	const safeName = item.title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'pysanka';
	link.download = `${safeName}.png`;
	link.href = dataUrl;
	link.click();
}

export default function GalleryPage() {
	const { lang } = usePreferences();
	const { user } = useAuth();
	const [pysanky, setPysanky] = useState<SavedPysanka[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);
	const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');

	const [openMenuId, setOpenMenuId] = useState<string | null>(null);
	const [renamingId, setRenamingId] = useState<string | null>(null);
	const [renameValue, setRenameValue] = useState<string>('');
	const [toastMessage, setToastMessage] = useState<string | null>(null);
	const [decodingPysanka, setDecodingPysanka] = useState<SavedPysanka | null>(null);

	const showToast = (msg: string) => {
		setToastMessage(msg);
		setTimeout(() => {
			setToastMessage((prev) => (prev === msg ? null : prev));
		}, 2800);
	};

	const cacheItemLocally = (item: SavedPysanka) => {
		const localRaw = localStorage.getItem('my_pysanky');
		const localItems: SavedPysanka[] = localRaw ? JSON.parse(localRaw) : [];
		if (!localItems.some((existing) => existing.id === item.id)) {
			localStorage.setItem('my_pysanky', JSON.stringify([item, ...localItems]));
		}
	};

	useEffect(() => {
		async function loadGallery() {
			setLoading(true);
			setError(null);
			try {
				const response = await fetch('/api/pysanky');
				const serverItems: SavedPysanka[] = response.ok ? await response.json() : [];

				const localRaw = localStorage.getItem('my_pysanky');
				const localItems: SavedPysanka[] = localRaw ? JSON.parse(localRaw) : [];

				let cloudItems: SavedPysanka[] = [];
				if (supabase) {
					const { data } = await supabase
						.from('pysanky')
						.select('*')
						.order('created_at', { ascending: false });

					if (data) {
						cloudItems = data.map((row) =>
							mapRowToPysanka(row as Record<string, unknown>)
						);
					}
				}

				const mergedMap = new Map<string, SavedPysanka>();
				[...cloudItems, ...localItems, ...serverItems].forEach((item) => {
					if (!mergedMap.has(item.id)) {
						mergedMap.set(item.id, item);
					}
				});

				let sharedId: string | null = null;

				if (typeof window !== 'undefined') {
					const params = new URLSearchParams(window.location.search);
					sharedId = params.get('id');

					if (sharedId && supabase && !mergedMap.has(sharedId)) {
						const { data: sharedRow } = await supabase
							.from('pysanky')
							.select('*')
							.eq('id', sharedId)
							.maybeSingle();

						if (sharedRow) {
							const mapped = mapRowToPysanka(sharedRow as Record<string, unknown>);
							mergedMap.set(mapped.id, mapped);
						}
					}

					const sharedRaw = params.get('shared');
					if (sharedRaw) {
						try {
							const decodedJson = decodeURIComponent(escape(atob(sharedRaw)));
							const sharedPysanka: SavedPysanka = JSON.parse(decodedJson);
							if (sharedPysanka && sharedPysanka.id && !mergedMap.has(sharedPysanka.id)) {
								mergedMap.set(sharedPysanka.id, sharedPysanka);
								const updatedLocal = [sharedPysanka, ...localItems];
								localStorage.setItem('my_pysanky', JSON.stringify(updatedLocal));
							}
						} catch {
							// Ігноруємо некоректний параметр shared
						}
					}
				}

				const allItems = Array.from(mergedMap.values());
				if (sharedId) {
					allItems.sort((a, b) => (a.id === sharedId ? -1 : b.id === sharedId ? 1 : 0));
				}
				setPysanky(allItems);
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Не вдалося завантажити галерею');
			} finally {
				setLoading(false);
			}
		}

		loadGallery();
	}, []);

	useEffect(() => {
		if (!openMenuId) return;
		const closeMenu = () => setOpenMenuId(null);
		window.addEventListener('click', closeMenu);
		return () => window.removeEventListener('click', closeMenu);
	}, [openMenuId]);

	const startRename = (item: SavedPysanka) => {
		setOpenMenuId(null);
		setRenamingId(item.id);
		setRenameValue(item.title);
	};

	const commitRename = async (id: string) => {
		const trimmed = renameValue.trim();
		if (!trimmed) {
			setRenamingId(null);
			return;
		}

		setPysanky((prev) =>
			prev.map((item) => (item.id === id ? { ...item, title: trimmed } : item))
		);
		setRenamingId(null);

		const localRaw = localStorage.getItem('my_pysanky');
		if (localRaw) {
			const localItems: SavedPysanka[] = JSON.parse(localRaw);
			const updated = localItems.map((item) =>
				item.id === id ? { ...item, title: trimmed } : item
			);
			localStorage.setItem('my_pysanky', JSON.stringify(updated));
		}

		if (supabase && user) {
			await supabase
				.from('pysanky')
				.update({ title: trimmed })
				.eq('id', id)
				.eq('user_id', user.id);
		}

		try {
			await fetch(`/api/pysanky/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title: trimmed }),
			});
		} catch {
			// Ігноруємо, якщо запис існує лише в localStorage / Supabase
		}

		showToast(lang === 'en' ? 'Name updated!' : 'Назву змінено!');
	};

	const handleShare = async (item: SavedPysanka) => {
		setOpenMenuId(null);
		try {
			const shareUrl =
				supabase && item.userId
					? `${window.location.origin}/gallery?id=${encodeURIComponent(item.id)}`
					: `${window.location.origin}/gallery?shared=${btoa(
							unescape(encodeURIComponent(JSON.stringify(item)))
						)}`;

			if (navigator.share) {
				await navigator.share({
					title: `${item.title} — Писанкар`,
					text:
						lang === 'en'
							? `Check out my pysanka "${item.title}"!`
							: `Поглянь на мою писанку «${item.title}»!`,
					url: shareUrl,
				});
				return;
			}

			await navigator.clipboard.writeText(shareUrl);
			showToast(
				lang === 'en'
					? 'Share link copied to clipboard!'
					: 'Посилання скопійовано в буфер обміну!'
			);
		} catch {
			showToast(
				lang === 'en' ? 'Could not copy link' : 'Не вдалося скопіювати посилання'
			);
		}
	};

	const handleDownloadPng = async (item: SavedPysanka) => {
		setOpenMenuId(null);
		await exportPysankaToPng(item);
		showToast(lang === 'en' ? 'PNG downloaded!' : 'PNG-зображення завантажено!');
	};

	async function handleDelete(id: string) {
		try {
			if (supabase && user) {
				await supabase
					.from('pysanky')
					.delete()
					.eq('id', id)
					.eq('user_id', user.id);
			}

			await fetch(`/api/pysanky/${id}`, { method: 'DELETE' });

			setPysanky((prev) => prev.filter((item) => item.id !== id));

			const localRaw = localStorage.getItem('my_pysanky');
			if (localRaw) {
				const localItems: SavedPysanka[] = JSON.parse(localRaw);
				const updated = localItems.filter((item) => item.id !== id);
				localStorage.setItem('my_pysanky', JSON.stringify(updated));
			}
		} catch {
			alert(lang === 'en' ? 'Failed to delete pysanka' : 'Не вдалося видалити писанку');
		}
	}

	const visiblePysanky =
		filterMode === 'mine' && user
			? pysanky.filter((item) => item.userId === user.id)
			: pysanky;

	return (
		<main className="min-h-screen bg-amber-50/30 py-6 dark:bg-stone-950">
			{toastMessage && (
				<div className="fixed bottom-5 right-5 z-50 rounded-2xl border border-amber-300 bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:border-amber-600/60 dark:bg-stone-800">
					{toastMessage}
				</div>
			)}

			<div className="mx-auto max-w-5xl px-4">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
							{lang === 'en' ? 'Pysanka Gallery' : 'Галерея писанок'}
						</h1>
						<p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
							{lang === 'en'
								? 'Saved works and traditional ornament designs'
								: 'Збережені роботи та приклади традиційних розписів'}
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2.5">
						{user && (
							<div className="flex rounded-xl border border-stone-200 bg-white p-1 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900">
								<button
									type="button"
									onClick={() => setFilterMode('all')}
									className={`rounded-lg px-3 py-1.5 transition ${
										filterMode === 'all'
											? 'bg-amber-700 text-white'
											: 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
									}`}
								>
									{lang === 'en' ? 'All' : 'Усі'}
								</button>
								<button
									type="button"
									onClick={() => setFilterMode('mine')}
									className={`rounded-lg px-3 py-1.5 transition ${
										filterMode === 'mine'
											? 'bg-amber-700 text-white'
											: 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
									}`}
								>
									{lang === 'en' ? 'My Works' : 'Мої роботи'}
								</button>
							</div>
						)}

						<Link
							href="/create?new=1"
							className="rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
						>
							{lang === 'en' ? '+ Create New' : '+ Створити нову'}
						</Link>
					</div>
				</div>

				{loading && (
					<div className="mt-8 rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400">
						{lang === 'en' ? 'Loading gallery...' : 'Завантаження галереї...'}
					</div>
				)}

				{error && (
					<div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
						{error}
					</div>
				)}

				{!loading && !error && visiblePysanky.length === 0 && (
					<div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-stone-900">
						<p className="text-sm text-stone-600 dark:text-stone-400">
							{filterMode === 'mine'
								? lang === 'en'
									? 'You have not saved any pysanky to your account yet.'
									: 'У вашому акаунті поки немає збережених писанок.'
								: lang === 'en'
									? 'There are no pysanky in the gallery yet.'
									: 'У галереї поки немає жодної писанки.'}
						</p>
						<Link
							href="/create?new=1"
							className="mt-4 inline-block rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
						>
							{lang === 'en' ? 'Create first pysanka' : 'Створити першу писанку'}
						</Link>
					</div>
				)}

				{!loading && !error && visiblePysanky.length > 0 && (
					<div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{visiblePysanky.map((item) => {
							const eggSrc =
								item.species === 'quail'
									? '/assets/eggs/quail.png'
									: `/assets/eggs/${item.species}-${item.color || 'white'}.png`;

							const gridSrc =
								item.structure !== 'freestyle' && item.divider
									? `/assets/grids/${item.structure}-${item.divider}.png`
									: null;

							const shellDyeHex = getEffectiveShellDyeHex(
								item.dyeStage || 'base',
								item.isWaxMelted ?? true,
								item.placedSymbols
							);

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

							const isMenuOpen = openMenuId === item.id;
							const isRenaming = renamingId === item.id;
							const isOwner = !item.userId || (Boolean(user) && item.userId === user?.id);

							return (
								<article
									key={item.id}
									className="relative flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-[#24201d]"
								>
									{/* Меню трьох крапок справа вгорі картки */}
									<div
										className="absolute right-3 top-3 z-20"
										onClick={(e) => e.stopPropagation()}
									>
										<button
											type="button"
											onClick={() => setOpenMenuId(isMenuOpen ? null : item.id)}
											aria-label={lang === 'en' ? 'Card actions' : 'Дії з карткою'}
											className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200/80 bg-white/90 text-stone-600 shadow-sm transition hover:border-amber-400 hover:text-stone-900 dark:border-stone-700 dark:bg-stone-800/90 dark:text-stone-300 dark:hover:border-amber-500 dark:hover:text-white"
										>
											<svg
												viewBox="0 0 20 20"
												fill="currentColor"
												className="h-4 w-4"
											>
												<path d="M10 3a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm0 5.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm0 5.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z" />
											</svg>
										</button>

										{isMenuOpen && (
											<div className="absolute right-0 mt-1.5 w-48 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 text-xs shadow-lg dark:border-stone-700 dark:bg-stone-800">
												<button
													type="button"
													onClick={() => {
														setOpenMenuId(null);
														setDecodingPysanka(item);
													}}
													className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-amber-800 transition hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-stone-700"
												>
													<span>✨</span>
													<span>
														{lang === 'en'
															? 'Decode pysanka'
															: 'Розшифрувати писанку'}
													</span>
												</button>

												{isOwner && (
													<button
														type="button"
														onClick={() => startRename(item)}
														className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-stone-700 transition hover:bg-amber-50 hover:text-amber-900 dark:text-stone-200 dark:hover:bg-stone-700"
													>
														<span>✎</span>
														<span>
															{lang === 'en' ? 'Rename' : 'Перейменувати'}
														</span>
													</button>
												)}

												<Link
													href={`/create?copy=${item.id}`}
													onClick={() => {
														cacheItemLocally(item);
														setOpenMenuId(null);
													}}
													className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-stone-700 transition hover:bg-amber-50 hover:text-amber-900 dark:text-stone-200 dark:hover:bg-stone-700"
												>
													<span>❐</span>
													<span>
														{lang === 'en'
															? 'Copy design'
															: 'Копіювати дизайн'}
													</span>
												</Link>

												<button
													type="button"
													onClick={() => handleShare(item)}
													className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-stone-700 transition hover:bg-amber-50 hover:text-amber-900 dark:text-stone-200 dark:hover:bg-stone-700"
												>
													<span>↗</span>
													<span>{lang === 'en' ? 'Share' : 'Поділитись'}</span>
												</button>

												<button
													type="button"
													onClick={() => handleDownloadPng(item)}
													className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-stone-700 transition hover:bg-amber-50 hover:text-amber-900 dark:text-stone-200 dark:hover:bg-stone-700"
												>
													<span>↓</span>
													<span>
														{lang === 'en'
															? 'Download PNG'
															: 'Завантажити PNG'}
													</span>
												</button>
											</div>
										)}
									</div>

									<div>
										{/* Міні-прев'ю писанки */}
										<div className="relative mx-auto aspect-[4/5] w-44 overflow-hidden rounded-xl bg-amber-50/50 dark:bg-stone-800/70">
											<img
												src={eggSrc}
												alt={item.title}
												onError={(e) => {
													e.currentTarget.style.display = 'none';
												}}
												className="pointer-events-none absolute inset-0 h-full w-full object-contain"
											/>

											<div
												style={maskStyles}
												className="pointer-events-none absolute inset-0"
											>
												{shellDyeHex && (
													<div
														style={{ backgroundColor: shellDyeHex }}
														className="pointer-events-none absolute inset-0 opacity-75"
													/>
												)}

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
														symMode,
														item.species,
														sym.rotation ?? 0
													);
													const tintHex = getSymbolHex(sym.color);

													return points.map((pt, idx) => (
														<div
															key={`${sym.uid}-${idx}`}
															style={{
																left: `${pt.x}%`,
																top: `${pt.y}%`,
																transform: `translate(-50%, -50%) scale(${sym.scale * 0.55}) rotate(${pt.rotation}deg)`,
																filter:
																	'drop-shadow(0.7px 0 0 rgba(41,37,36,0.65)) drop-shadow(-0.7px 0 0 rgba(41,37,36,0.65))',
															}}
															className="pointer-events-none absolute flex h-12 w-12 items-center justify-center"
														>
															{tintHex ? (
																<div
																	style={{
																		backgroundColor: tintHex,
																		WebkitMaskImage: `url(${sym.imageUrl})`,
																		maskImage: `url(${sym.imageUrl})`,
																		WebkitMaskSize: 'contain',
																		maskSize: 'contain',
																		WebkitMaskRepeat: 'no-repeat',
																		maskRepeat: 'no-repeat',
																		WebkitMaskPosition: 'center',
																		maskPosition: 'center',
																	}}
																	className="h-full w-full"
																/>
															) : (
																<img
																	src={sym.imageUrl}
																	alt={sym.name}
																	onError={(e) => {
																		e.currentTarget.style.display = 'none';
																	}}
																	className="h-full w-full object-contain"
																/>
															)}
														</div>
													));
												})}
											</div>
										</div>

										{/* Назва (або поле перейменування) */}
										{isRenaming ? (
											<div className="mt-4 flex items-center gap-1.5">
												<input
													type="text"
													value={renameValue}
													autoFocus
													onChange={(e) => setRenameValue(e.target.value)}
													onKeyDown={(e) => {
														if (e.key === 'Enter') commitRename(item.id);
														if (e.key === 'Escape') setRenamingId(null);
													}}
													className="w-full rounded-lg border border-amber-500 bg-white px-2.5 py-1 text-sm font-bold text-stone-900 outline-none dark:bg-stone-800 dark:text-stone-100"
												/>
												<button
													type="button"
													onClick={() => commitRename(item.id)}
													className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
												>
													✓
												</button>
											</div>
										) : (
											<h2 className="mt-4 text-base font-bold text-stone-900 dark:text-stone-100">
												{item.title}
											</h2>
										)}

										<p className="text-xs text-stone-500 dark:text-stone-400">
											{lang === 'en' ? 'Author:' : 'Автор:'} {item.author}
										</p>

										<div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
											<span className="rounded-full border border-stone-200 bg-stone-100/80 px-2.5 py-0.5 text-stone-600 dark:border-stone-700 dark:bg-stone-800/80 dark:text-stone-300">
												{SPECIES_LABELS[item.species]?.[lang] || item.species}
											</span>
											{item.species !== 'quail' && item.color && (
												<span className="rounded-full border border-stone-200 bg-stone-100/80 px-2.5 py-0.5 text-stone-600 dark:border-stone-700 dark:bg-stone-800/80 dark:text-stone-300">
													{COLOR_LABELS[item.color]?.[lang] || item.color}
												</span>
											)}
											<span className="rounded-full border border-stone-200 bg-stone-100/80 px-2.5 py-0.5 text-stone-600 dark:border-stone-700 dark:bg-stone-800/80 dark:text-stone-300">
												{STRUCTURE_LABELS[item.structure]?.[lang] || item.structure}
											</span>
											<span className="rounded-full border border-stone-200 bg-stone-100/80 px-2.5 py-0.5 text-stone-600 dark:border-stone-700 dark:bg-stone-800/80 dark:text-stone-300">
												{lang === 'en' ? 'Symbols:' : 'Символів:'}{' '}
												{item.placedSymbols.length}
											</span>
										</div>
									</div>

									{/* Нижня панель дій */}
									<div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
										{isOwner ? (
											<>
												<Link
													href={`/create?edit=${item.id}`}
													onClick={() => cacheItemLocally(item)}
													className="rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
												>
													{lang === 'en' ? 'Edit' : 'Редагувати'}
												</Link>

												<button
													type="button"
													onClick={() => handleDelete(item.id)}
													className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
												>
													{lang === 'en' ? 'Delete' : 'Видалити'}
												</button>
											</>
										) : (
											<>
												<Link
													href={`/create?copy=${item.id}`}
													onClick={() => cacheItemLocally(item)}
													className="rounded-xl border border-amber-600/70 px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-50 dark:border-amber-500/70 dark:text-amber-300 dark:hover:bg-stone-800"
												>
													{lang === 'en' ? 'Remix Copy' : 'Скопіювати собі'}
												</Link>

												<span className="text-[11px] text-stone-400 dark:text-stone-500">
													{lang === 'en' ? 'Community work' : 'Робота іншого автора'}
												</span>
											</>
										)}
									</div>
								</article>
							);
						})}
					</div>
				)}
			</div>

			<AiDecodeModal
				pysanka={decodingPysanka}
				onClose={() => setDecodingPysanka(null)}
			/>
		</main>
	);
}
