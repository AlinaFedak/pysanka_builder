'use client';

import React, { useRef, useState } from 'react';
import { usePysanka } from '@/context/PysankaContext';
import {
	getSymmetryPositions,
	invertSymmetryPoint,
	isSymbolInsideEgg,
} from '@/utils/symmetry';
import { getEffectiveShellDyeHex, getSymbolHex } from '@/utils/colors';

interface DragSession {
	uid: string;
	copyIndex: number;
}

export function EggCanvas() {
	const { state, dispatch } = usePysanka();
	const { config, selectedUid } = state;

	const canvasRef = useRef<HTMLDivElement>(null);
	const [dragSession, setDragSession] = useState<DragSession | null>(null);
	const [outOfBoundsUid, setOutOfBoundsUid] = useState<string | null>(null);
	const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

	const handleImageError = (src: string) => {
		setBrokenImages((prev) => ({ ...prev, [src]: true }));
	};

	const eggImageSrc =
		config.species === 'quail'
			? '/assets/eggs/quail.png'
			: `/assets/eggs/${config.species}-${config.color || 'white'}.png`;

	const gridImageSrc =
		config.structure !== 'freestyle' && config.divider
			? `/assets/grids/${config.structure}-${config.divider}.png`
			: null;

	const getEggFillColor = () => {
		if (config.species === 'quail') return '#dcd3c1';
		if (config.color === 'brown') return '#c88a55';
		return '#faf7f2';
	};

	const shellDyeHex =
		config.mode === 'wax'
			? getEffectiveShellDyeHex(
					config.dyeStage,
					config.isWaxMelted,
					config.placedSymbols,
					config.mode
				)
			: null;

	// Якщо віск стерли на чистому яйці без занурення у фарбу — на шкаралупі не лишається сліду
	const isUnDyedWaxMelted =
		config.mode === 'wax' && config.isWaxMelted && config.dyeStage === 'base';

	const computePrimaryFromPointer = (
		session: DragSession,
		clientX: number,
		clientY: number
	): { x: number; y: number } | null => {
		if (!canvasRef.current) return null;
		const rect = canvasRef.current.getBoundingClientRect();
		const dragX = ((clientX - rect.left) / rect.width) * 100;
		const dragY = ((clientY - rect.top) / rect.height) * 100;

		const item = config.placedSymbols.find((s) => s.uid === session.uid);
		const effectiveSymmetry = item?.symmetry ?? config.symmetry;

		return invertSymmetryPoint(
			dragX,
			dragY,
			session.copyIndex,
			config.structure,
			effectiveSymmetry,
			config.species
		);
	};

	const handlePointerDown = (
		e: React.PointerEvent<HTMLDivElement>,
		uid: string,
		copyIndex: number
	) => {
		e.stopPropagation();
		e.currentTarget.setPointerCapture(e.pointerId);
		dispatch({ type: 'SELECT_SYMBOL', payload: uid });
		setDragSession({ uid, copyIndex });
		setOutOfBoundsUid(null);
	};

	const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>, uid: string) => {
		if (!dragSession || dragSession.uid !== uid) return;
		const primaryPos = computePrimaryFromPointer(dragSession, e.clientX, e.clientY);
		if (!primaryPos) return;

		const item = config.placedSymbols.find((s) => s.uid === uid);
		const scale = item?.scale ?? 1;
		const inside = isSymbolInsideEgg(primaryPos.x, primaryPos.y, config.species, scale);
		setOutOfBoundsUid(inside ? null : uid);

		dispatch({
			type: 'SET_SYMBOL_POSITION',
			payload: {
				uid,
				x: Number(primaryPos.x.toFixed(1)),
				y: Number(primaryPos.y.toFixed(1)),
			},
		});
	};

	const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, uid: string) => {
		if (!dragSession || dragSession.uid !== uid) return;

		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}

		const primaryPos = computePrimaryFromPointer(dragSession, e.clientX, e.clientY);
		const item = config.placedSymbols.find((s) => s.uid === uid);
		const scale = item?.scale ?? 1;

		if (
			primaryPos &&
			!isSymbolInsideEgg(primaryPos.x, primaryPos.y, config.species, scale)
		) {
			dispatch({ type: 'REMOVE_SYMBOL_BY_UID', payload: uid });
		}

		setDragSession(null);
		setOutOfBoundsUid(null);
	};

	const handleCanvasBackgroundPointerDown = () => {
		if (selectedUid) {
			dispatch({ type: 'SELECT_SYMBOL', payload: null });
		}
	};

	const useEggMask = !brokenImages[eggImageSrc];
	const maskStyles: React.CSSProperties = useEggMask
		? {
				WebkitMaskImage: `url(${eggImageSrc})`,
				maskImage: `url(${eggImageSrc})`,
				WebkitMaskSize: 'contain',
				maskSize: 'contain',
				WebkitMaskRepeat: 'no-repeat',
				maskRepeat: 'no-repeat',
				WebkitMaskPosition: 'center',
				maskPosition: 'center',
			}
		: {};

	return (
		<div
			ref={canvasRef}
			onPointerDown={handleCanvasBackgroundPointerDown}
			className="relative mx-auto aspect-[4/5] w-full max-w-[320px] select-none overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/70 shadow-inner transition-colors dark:border-stone-600 dark:bg-[#332f2b] sm:max-w-[360px]"
		>
			{/* Шар 1: Основа яйця */}
			{!brokenImages[eggImageSrc] ? (
				<img
					src={eggImageSrc}
					alt="Основа писанки"
					onError={() => handleImageError(eggImageSrc)}
					className="pointer-events-none absolute inset-0 h-full w-full object-contain"
				/>
			) : (
				<svg
					viewBox="0 0 400 500"
					className="pointer-events-none absolute inset-0 h-full w-full"
				>
					<path
						d={
							config.species === 'quail'
								? 'M200,90 C265,90 305,190 305,280 C305,375 260,425 200,425 C140,425 95,375 95,280 C95,190 135,90 200,90 Z'
								: config.species === 'goose'
									? 'M200,35 C280,35 335,165 335,280 C335,400 275,465 200,465 C125,465 65,400 65,280 C65,165 120,35 200,35 Z'
									: 'M200,50 C275,50 330,175 330,280 C330,390 272,450 200,450 C128,450 70,390 70,280 C70,175 125,50 200,50 Z'
						}
						fill={getEggFillColor()}
						stroke="#b45309"
						strokeWidth="3"
					/>
				</svg>
			)}

			{/* Шар 1.5: Барвник шкаралупи */}
			{shellDyeHex && (
				<div
					style={{ ...maskStyles, backgroundColor: shellDyeHex }}
					className="pointer-events-none absolute inset-0 opacity-90 mix-blend-multiply transition-colors duration-300"
				/>
			)}

			{/* Шар 2 і 3 обрізаються строго за формою обраного яйця */}
			<div style={maskStyles} className="pointer-events-none absolute inset-0">
				{/* Шар 2: Сітка поділу */}
				{gridImageSrc &&
					(!brokenImages[gridImageSrc] ? (
						<img
							src={gridImageSrc}
							alt="Сітка поділу"
							onError={() => handleImageError(gridImageSrc)}
							className="pointer-events-none absolute inset-0 h-full w-full object-contain"
						/>
					) : (
						<svg
							viewBox="0 0 400 500"
							className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
						>
							<line
								x1="70"
								y1="255"
								x2="330"
								y2="255"
								stroke="#991b1b"
								strokeWidth="3"
								strokeDasharray={config.divider === 'wave' ? '8 6' : undefined}
							/>
							{config.structure !== 'halves' && (
								<line
									x1="200"
									y1="50"
									x2="200"
									y2="450"
									stroke="#991b1b"
									strokeWidth="3"
									strokeDasharray={config.divider === 'wheat' ? '4 4' : undefined}
								/>
							)}
						</svg>
					))}

				{/* Шар 3: Візуальні символи */}
				{!isUnDyedWaxMelted &&
					config.placedSymbols.map((item) => {
						const effectiveSymmetry = item.symmetry ?? config.symmetry;
						const points = getSymmetryPositions(
							item.x,
							item.y,
							config.structure,
							effectiveSymmetry,
							config.species,
							item.rotation ?? 0
						);

						const isWaxCovered = config.mode === 'wax' && !config.isWaxMelted;
						const tintHex = isWaxCovered ? '#3d2e20' : getSymbolHex(item.color);
						const isBeingDeleted = outOfBoundsUid === item.uid;

						return points.map((pt, idx) => (
							<div
								key={`${item.uid}-vis-${idx}`}
								style={{
									left: `${pt.x}%`,
									top: `${pt.y}%`,
									transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${pt.rotation}deg)`,
								}}
								className={`pointer-events-none absolute flex h-14 w-14 items-center justify-center transition-opacity ${
									isBeingDeleted ? 'opacity-40' : 'opacity-100'
								}`}
							>
								{!brokenImages[item.imageUrl] ? (
									tintHex ? (
										<div
											style={{
												backgroundColor: tintHex,
												WebkitMaskImage: `url(${item.imageUrl})`,
												maskImage: `url(${item.imageUrl})`,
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
											src={item.imageUrl}
											alt={item.name}
											draggable={false}
											onError={() => handleImageError(item.imageUrl)}
											className="h-full w-full object-contain"
										/>
									)
								) : (
									<span
										style={
											tintHex
												? {
														backgroundColor: tintHex,
														color: item.color === 'white' ? '#1c1917' : '#ffffff',
														borderColor: tintHex,
													}
												: undefined
										}
										className="rounded-full border border-red-800 bg-red-50/90 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-red-900 shadow-sm"
									>
										{item.name.split(' ')[0]}
									</span>
								)}
							</div>
						));
					})}
			</div>

			{/* Шар 4: Делікатні інтерактивні маркери */}
			{config.placedSymbols.map((item) => {
				const isSelected = item.uid === selectedUid;
				const isDragging = dragSession?.uid === item.uid;
				const isBeingDeleted = outOfBoundsUid === item.uid;
				const effectiveSymmetry = item.symmetry ?? config.symmetry;
				const points = getSymmetryPositions(
					item.x,
					item.y,
					config.structure,
					effectiveSymmetry,
					config.species,
					item.rotation ?? 0
				);

				return points.map((pt, idx) => (
					<div
						key={`${item.uid}-handle-${idx}`}
						role="button"
						tabIndex={0}
						onPointerDown={(e) => handlePointerDown(e, item.uid, pt.copyIndex)}
						onPointerMove={(e) => handlePointerMove(e, item.uid)}
						onPointerUp={(e) => handlePointerUp(e, item.uid)}
						onPointerCancel={(e) => handlePointerUp(e, item.uid)}
						style={{
							left: `${pt.x}%`,
							top: `${pt.y}%`,
							transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${pt.rotation}deg)`,
							touchAction: 'none',
						}}
						className={`absolute flex h-14 w-14 items-center justify-center rounded-full transition-colors ${
							isDragging ? 'cursor-grabbing' : 'cursor-grab'
						} ${
							isBeingDeleted
								? 'ring-2 ring-red-500/80 bg-red-500/15'
								: isSelected && pt.isPrimary
									? 'ring-1 ring-stone-900/25 dark:ring-amber-200/35'
									: ''
						}`}
						title={`${item.name} — перетягуй по яйцю або витягни за край, щоб видалити`}
					/>
				));
			})}
		</div>
	);
}
