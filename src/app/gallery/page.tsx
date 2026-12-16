'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { SavedPysanka, SymbolItem } from '@/types/pysanka';
import symbolsData from '@/data/symbols.json';
import { getSymmetryPositions } from '@/utils/symmetry';
import { getEffectiveShellDyeHex, getSymbolHex } from '@/utils/colors';
import { usePreferences } from '@/context/PreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { mapRowToPysanka, supabase } from '@/lib/supabase';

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

function traceEggFallbackPath(
	ctx: CanvasRenderingContext2D,
	species: SavedPysanka['species']
) {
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

	const maskCanvas = document.createElement('canvas');
	maskCanvas.width = width;
	maskCanvas.height = height;
	const mCtx = maskCanvas.getContext('2d');
	if (!mCtx) return;

	if (eggImg) {
		mCtx.drawImage(eggImg, 0, 0, width, height);
	} else {
		traceEggFallbackPath(mCtx, item.species);
		mCtx.fillStyle = item.color === 'brown' ? '#b58054' : '#f4efe6';
		mCtx.fill();
	}

	const overlayCanvas = document.createElement('canvas');
	overlayCanvas.width = width;
	overlayCanvas.height = height;
	const oCtx = overlayCanvas.getContext('2d');
	if (!oCtx) return;

	const shellDyeHex = getEffectiveShellDyeHex(
		item.dyeStage || 'base',
		item.isWaxMelted ?? true,
		item.placedSymbols
	);

	if (shellDyeHex) {
		oCtx.save();
		oCtx.globalAlpha = 0.75;
		oCtx.fillStyle = shellDyeHex;
		oCtx.fillRect(0, 0, width, height);
		oCtx.restore();
	}

	if (item.structure !== 'freestyle' && item.divider) {
		const gridImg = await loadHtmlImage(`/assets/grids/${item.structure}-${item.divider}.png`);
		if (gridImg) {
			oCtx.drawImage(gridImg, 0, 0, width, height);
		}
	}

	const uniqueUrls = Array.from(new Set(item.placedSymbols.map((s) => s.imageUrl)));
	const symbolImageMap = new Map<string, HTMLImageElement | null>();
	await Promise.all(
		uniqueUrls.map(async (url) => {
			const img = await loadHtmlImage(url);
			symbolImageMap.set(url, img);
		})
	);

	for (const sym of item.placedSymbols) {
		const symImg = symbolImageMap.get(sym.imageUrl);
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

		let tintedCanvas: HTMLCanvasElement | null = null;
		if (tintHex) {
			tintedCanvas = document.createElement('canvas');
			tintedCanvas.width = 256;
			tintedCanvas.height = 256;
			const tCtx = tintedCanvas.getContext('2d');
			if (tCtx) {
				tCtx.drawImage(symImg, 0, 0, 256, 256);
				tCtx.globalCompositeOperation = 'source-in';
				tCtx.fillStyle = tintHex;
				tCtx.fillRect(0, 0, 256, 256);
			}
		}

		for (const pt of points) {
			const px = (pt.x / 100) * width;
			const py = (pt.y / 100) * height;
			const drawSize = 110 * sym.scale;

			oCtx.save();
			oCtx.translate(px, py);
			oCtx.rotate((pt.rotation * Math.PI) / 180);
			oCtx.drawImage(
				tintedCanvas || symImg,
				-drawSize / 2,
				-drawSize / 2,
				drawSize,
				drawSize
			);
			oCtx.restore();
		}
	}

	oCtx.globalCompositeOperation = 'destination-in';
	oCtx.drawImage(maskCanvas, 0, 0);

	ctx.drawImage(maskCanvas, 0, 0);
	ctx.drawImage(overlayCanvas, 0, 0);

	const link = document.createElement('a');
	const safeName = item.title.trim().replace(/[^a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9_-]+/g, '_') || 'pysanka';
	link.download = `${safeName}.png`;
	link.href = canvas.toDataURL('image/png');
	link.click();
}

function PysankaRenderPreview({
	item,
	sizeClass = 'w-44',
}: {
	item: SavedPysanka;
	sizeClass?: string;
}) {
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

	const scaleFactor = sizeClass === 'w-64' ? 0.8 : 0.55;

	return (
		<div
			className={`relative mx-auto aspect-[4/5] ${sizeClass} overflow-hidden rounded-2xl bg-amber-50/60 dark:bg-stone-800/80`}
		>
			<img
				src={eggSrc}
				alt={item.title}
				onError={(e) => {
					e.currentTarget.style.display = 'none';
				}}
				className="pointer-events-none absolute inset-0 h-full w-full object-contain"
			/>

			<div style={maskStyles} className="pointer-events-none absolute inset-0">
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
								transform: `translate(-50%, -50%) scale(${sym.scale * scaleFactor}) rotate(${pt.rotation}deg)`,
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
	);
}

export default function GalleryPage() {
	const { lang } = usePreferences();
	const { user } = useAuth();

	const [pysanky, setPysanky] = useState<SavedPysanka[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [filterMine, setFilterMine] = useState(false);

	const [openMenuId, setOpenMenuId] = useState<string | null>(null);
	const [renamingId, setRenamingId] = useState<string | null>(null);
	const [renameValue, setRenameValue] = useState<string>('');
	const [toastMessage, setToastMessage] = useState<string | null>(null);

	// Модалка огляду писанки (при кліку на картку або відкритті за посиланням)
	const [previewItem, setPreviewItem] = useState<SavedPysanka | null>(null);
	// Модалка підтвердження видалення писанки
	const [deleteConfirmItem, setDeleteConfirmItem] = useState<SavedPysanka | null>(null);

	const showToast = (msg: string) => {
		setToastMessage(msg);
		setTimeout(() => {
			setToastMessage((prev) => (prev === msg ? null : prev));
		}, 2800);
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

				const mergedMap = new Map<string, SavedPysanka>();
				[...localItems, ...serverItems].forEach((item) => {
					mergedMap.set(item.id, item);
				});

				if (supabase) {
					const { data: cloudRows } = await supabase
						.from('pysanky')
						.select('*')
						.order('created_at', { ascending: false });

					if (Array.isArray(cloudRows)) {
						cloudRows.forEach((row) => {
							const mapped = mapRowToPysanka(row);
							mergedMap.set(mapped.id, mapped);
						});
					}
				}

				let sharedId: string | null = null;
				let openedFromLinkItem: SavedPysanka | null = null;

				if (typeof window !== 'undefined') {
					const params = new URLSearchParams(window.location.search);
					sharedId = params.get('id');

					if (sharedId) {
						if (mergedMap.has(sharedId)) {
							openedFromLinkItem = mergedMap.get(sharedId) || null;
						} else if (supabase) {
							const { data: sharedRow } = await supabase
								.from('pysanky')
								.select('*')
								.eq('id', sharedId)
								.maybeSingle();

							if (sharedRow) {
								const mapped = mapRowToPysanka(sharedRow);
								mergedMap.set(mapped.id, mapped);
								openedFromLinkItem = mapped;
							}
						}
					}

					const sharedRaw = params.get('shared');
					if (sharedRaw) {
						try {
							const decodedJson = decodeURIComponent(escape(atob(sharedRaw)));
							const sharedPysanka: SavedPysanka = JSON.parse(decodedJson);
							if (sharedPysanka && sharedPysanka.id) {
								if (!mergedMap.has(sharedPysanka.id)) {
									mergedMap.set(sharedPysanka.id, sharedPysanka);
								}
								openedFromLinkItem = sharedPysanka;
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

				if (openedFromLinkItem) {
					setPreviewItem(openedFromLinkItem);
				}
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

	const canModify = (item: SavedPysanka) => {
		if (!item.userId) return true;
		return Boolean(user && user.id === item.userId);
	};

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
		setPreviewItem((prev) => (prev && prev.id === id ? { ...prev, title: trimmed } : prev));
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

	async function confirmDeletePysanka() {
		if (!deleteConfirmItem) return;
		const target = deleteConfirmItem;
		setDeleteConfirmItem(null);

		try {
			await fetch(`/api/pysanky/${target.id}`, { method: 'DELETE' });

			if (supabase && user && target.userId === user.id) {
				await supabase
					.from('pysanky')
					.delete()
					.eq('id', target.id)
					.eq('user_id', user.id);
			}

			setPysanky((prev) => prev.filter((item) => item.id !== target.id));
			if (previewItem?.id === target.id) {
				setPreviewItem(null);
			}

			const localRaw = localStorage.getItem('my_pysanky');
			if (localRaw) {
				const localItems: SavedPysanka[] = JSON.parse(localRaw);
				const updated = localItems.filter((item) => item.id !== target.id);
				localStorage.setItem('my_pysanky', JSON.stringify(updated));
			}

			showToast(lang === 'en' ? 'Pysanka deleted' : 'Писанку видалено');
		} catch {
			showToast(
				lang === 'en' ? 'Failed to delete pysanka' : 'Не вдалося видалити писанку'
			);
		}
	}

	const visiblePysanky =
		filterMine && user ? pysanky.filter((item) => item.userId === user.id) : pysanky;

	const allSymbolsCatalog = symbolsData as SymbolItem[];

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
								? 'Click any card to inspect the design in full detail'
								: 'Натисніть на картку, щоб детально оглянути писанку'}
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						{user && (
							<div className="flex rounded-xl border border-stone-200 bg-white p-1 text-xs font-semibold dark:border-stone-700 dark:bg-stone-900">
								<button
									type="button"
									onClick={() => setFilterMine(false)}
									className={`rounded-lg px-3 py-1.5 transition ${
										!filterMine
											? 'bg-amber-700 text-white'
											: 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
									}`}
								>
									{lang === 'en' ? 'All works' : 'Усі роботи'}
								</button>
								<button
									type="button"
									onClick={() => setFilterMine(true)}
									className={`rounded-lg px-3 py-1.5 transition ${
										filterMine
											? 'bg-amber-700 text-white'
											: 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
									}`}
								>
									{lang === 'en' ? 'My works' : 'Мої роботи'}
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
							{lang === 'en'
								? 'There are no pysanky in this view yet.'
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
							const isMenuOpen = openMenuId === item.id;
							const isRenaming = renamingId === item.id;
							const editable = canModify(item);

							return (
								<article
									key={item.id}
									onClick={() => {
										if (!isRenaming) {
											setPreviewItem(item);
										}
									}}
									className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-amber-400 hover:shadow-md dark:border-stone-800 dark:bg-[#24201d] dark:hover:border-amber-600/70"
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
														setPreviewItem(item);
													}}
													className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-stone-700 transition hover:bg-amber-50 hover:text-amber-900 dark:text-stone-200 dark:hover:bg-stone-700"
												>
													<span>👁</span>
													<span>{lang === 'en' ? 'Inspect' : 'Оглянути'}</span>
												</button>

												{editable && (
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
													onClick={() => setOpenMenuId(null)}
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
										<PysankaRenderPreview item={item} sizeClass="w-44" />

										{isRenaming ? (
											<div
												className="mt-4 flex items-center gap-1.5"
												onClick={(e) => e.stopPropagation()}
											>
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
											<h2 className="mt-4 text-base font-bold text-stone-900 group-hover:text-amber-800 dark:text-stone-100 dark:group-hover:text-amber-300">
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
									<div
										className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-stone-800"
										onClick={(e) => e.stopPropagation()}
									>
										{editable ? (
											<>
												<Link
													href={`/create?edit=${item.id}`}
													className="rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
												>
													{lang === 'en' ? 'Edit' : 'Редагувати'}
												</Link>

												<button
													type="button"
													onClick={() => setDeleteConfirmItem(item)}
													className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
												>
													{lang === 'en' ? 'Delete' : 'Видалити'}
												</button>
											</>
										) : (
											<>
												<button
													type="button"
													onClick={() => setPreviewItem(item)}
													className="rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-800"
												>
													{lang === 'en' ? 'View' : 'Оглянути'}
												</button>

												<Link
													href={`/create?copy=${item.id}`}
													className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-stone-800"
												>
													{lang === 'en' ? 'Copy' : 'Копіювати'}
												</Link>
											</>
										)}
									</div>
								</article>
							);
						})}
					</div>
				)}
			</div>

			{/* Екран огляду писанки (модальне вікно при кліку на картку або відкритті за посиланням) */}
			{previewItem && (
				<div
					onClick={() => setPreviewItem(null)}
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
				>
					<div
						onClick={(e) => e.stopPropagation()}
						className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl sm:p-8 dark:border-stone-700 dark:bg-[#24201d]"
					>
						<button
							type="button"
							onClick={() => setPreviewItem(null)}
							aria-label={lang === 'en' ? 'Close' : 'Закрити'}
							className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
						>
							✕
						</button>

						<div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
							<div className="rounded-2xl border border-amber-200/70 bg-amber-50/40 p-4 dark:border-stone-700 dark:bg-stone-900/60">
								<PysankaRenderPreview item={previewItem} sizeClass="w-64" />
							</div>

							<div className="space-y-4">
								<div>
									<span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950 dark:bg-amber-900/50 dark:text-amber-200">
										{lang === 'en' ? 'Pysanka Preview' : 'Огляд писанки'}
									</span>
									<h2 className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100">
										{previewItem.title}
									</h2>
									<p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
										{lang === 'en' ? 'Author:' : 'Автор:'}{' '}
										<strong>{previewItem.author}</strong>
									</p>
								</div>

								<div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50/80 p-3.5 text-sm dark:border-stone-700 dark:bg-stone-800/70">
									<div className="flex justify-between">
										<span className="text-stone-500 dark:text-stone-400">
											{lang === 'en' ? 'Egg type:' : 'Основа:'}
										</span>
										<span className="font-semibold text-stone-900 dark:text-stone-100">
											{SPECIES_LABELS[previewItem.species]?.[lang] || previewItem.species}
											{previewItem.species !== 'quail' && previewItem.color
												? `, ${COLOR_LABELS[previewItem.color]?.[lang] || previewItem.color}`
												: ''}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-stone-500 dark:text-stone-400">
											{lang === 'en' ? 'Grid:' : 'Поділ:'}
										</span>
										<span className="font-semibold text-stone-900 dark:text-stone-100">
											{STRUCTURE_LABELS[previewItem.structure]?.[lang] ||
												previewItem.structure}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-stone-500 dark:text-stone-400">
											{lang === 'en' ? 'Elements placed:' : 'Елементів:'}
										</span>
										<span className="font-semibold text-stone-900 dark:text-stone-100">
											{previewItem.placedSymbols.length}
										</span>
									</div>
								</div>

								{previewItem.placedSymbols.length > 0 && (
									<div>
										<span className="block text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
											{lang === 'en' ? 'Symbols used:' : 'Використані символи:'}
										</span>
										<div className="mt-1.5 flex flex-wrap gap-1.5">
											{Array.from(
												new Set(previewItem.placedSymbols.map((s) => s.symbolId))
											).map((symId) => {
												const meta = allSymbolsCatalog.find((m) => m.id === symId);
												const label = meta
													? lang === 'en'
														? meta.nameEn || meta.name
														: meta.name
													: symId;

												return (
													<Link
														key={symId}
														href={`/symbols/${symId}`}
														className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
													>
														{label}
													</Link>
												);
											})}
										</div>
									</div>
								)}

								<div className="flex flex-col gap-2 pt-2">
									{canModify(previewItem) && (
										<Link
											href={`/create?edit=${previewItem.id}`}
											className="w-full rounded-xl bg-amber-700 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-amber-800"
										>
											{lang === 'en'
												? 'Edit in Builder ➔'
												: 'Редагувати в конструкторі ➔'}
										</Link>
									)}

									<Link
										href={`/create?copy=${previewItem.id}`}
										className="w-full rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-center text-sm font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
									>
										{lang === 'en'
											? 'Copy Design to My Builder'
											: 'Скопіювати собі в конструктор'}
									</Link>

									<div className="grid grid-cols-2 gap-2">
										<button
											type="button"
											onClick={() => handleShare(previewItem)}
											className="rounded-xl border border-stone-300 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
										>
											{lang === 'en' ? '↗ Share Link' : '↗ Поділитись'}
										</button>
										<button
											type="button"
											onClick={() => handleDownloadPng(previewItem)}
											className="rounded-xl border border-stone-300 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
										>
											{lang === 'en' ? '↓ Download PNG' : '↓ Завантажити PNG'}
										</button>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Модальне вікно підтвердження видалення писанки */}
			{deleteConfirmItem && (
				<div
					onClick={() => setDeleteConfirmItem(null)}
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
				>
					<div
						onClick={(e) => e.stopPropagation()}
						className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-stone-700 dark:bg-stone-900"
					>
						<h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
							{lang === 'en' ? 'Delete pysanka?' : 'Видалити писанку?'}
						</h2>
						<p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
							{lang === 'en' ? (
								<>
									Are you sure you want to delete{' '}
									<strong>«{deleteConfirmItem.title}»</strong>? This action cannot
									be undone.
								</>
							) : (
								<>
									Ви дійсно хочете видалити писанку{' '}
									<strong>«{deleteConfirmItem.title}»</strong>? Цю дію неможливо
									скасувати.
								</>
							)}
						</p>

						<div className="mt-5 flex justify-end gap-2.5">
							<button
								type="button"
								onClick={() => setDeleteConfirmItem(null)}
								className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
							>
								{lang === 'en' ? 'Cancel' : 'Скасувати'}
							</button>
							<button
								type="button"
								onClick={confirmDeletePysanka}
								className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
							>
								{lang === 'en' ? 'Yes, delete' : 'Так, видалити'}
							</button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
