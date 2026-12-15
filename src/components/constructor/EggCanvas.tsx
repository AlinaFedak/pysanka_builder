'use client';

import React, { useRef, useState } from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { usePreferences } from '@/context/PreferencesContext';
import {
	getSymmetryPositions,
	invertSymmetryPoint,
	isInsideEgg,
} from '@/utils/symmetry';
import { getEffectiveShellDyeHex, getSymbolHex } from '@/utils/colors';

export function EggCanvas() {
	const { state, dispatch } = usePysanka();
	const { lang } = usePreferences();
	const { config, selectedUid } = state;

	const canvasRef = useRef<HTMLDivElement>(null);
	const [draggingInfo, setDraggingInfo] = useState<{
		uid: string;
		copyIndex: number;
		isOutside: boolean;
	} | null>(null);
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

	const shellDyeHex = getEffectiveShellDyeHex(
		config.dyeStage,
		config.isWaxMelted,
		config.placedSymbols
	);

	const updatePositionFromPointer = (
		uid: string,
		copyIndex: number,
		clientX: number,
		clientY: number
	) => {
		if (!canvasRef.current) return;
		const rect = canvasRef.current.getBoundingClientRect();
		const dragXPct = ((clientX - rect.left) / rect.width) * 100;
		const dragYPct = ((clientY - rect.top) / rect.height) * 100;

		const targetItem = config.placedSymbols.find((s) => s.uid === uid);
		if (!targetItem) return;

		const effectiveSymmetry = targetItem.symmetry ?? config.symmetry;
		const primaryPos = invertSymmetryPoint(
			dragXPct,
			dragYPct,
			copyIndex,
			config.structure,
			effectiveSymmetry,
			config.species
		);

		const outside = !isInsideEgg(primaryPos.x, primaryPos.y, config.species);
		setDraggingInfo({ uid, copyIndex, isOutside: outside });

		dispatch({
			type: 'SET_SYMBOL_POSITION',
			payload: {
				uid,
				x: Number(primaryPos.x.toFixed(1)),
				y: Number(primaryPos.y.toFixed(1)),
			},
		});
	};

	const handlePointerDown = (
		e: React.PointerEvent<HTMLDivElement>,
		uid: string,
		copyIndex: number
	) => {
		e.stopPropagation();
		e.currentTarget.setPointerCapture(e.pointerId);
		dispatch({ type: 'SELECT_SYMBOL', payload: uid });
		setDraggingInfo({ uid, copyIndex, isOutside: false });
	};

	const handlePointerMove = (
		e: React.PointerEvent<HTMLDivElement>,
		uid: string,
		copyIndex: number
	) => {
		if (!draggingInfo || draggingInfo.uid !== uid || draggingInfo.copyIndex !== copyIndex) {
			return;
		}
		updatePositionFromPointer(uid, copyIndex, e.clientX, e.clientY);
	};

	const handlePointerUp = (
		e: React.PointerEvent<HTMLDivElement>,
		uid: string,
		copyIndex: number
	) => {
		if (draggingInfo && draggingInfo.uid === uid && draggingInfo.copyIndex === copyIndex) {
			if (e.currentTarget.hasPointerCapture(e.pointerId)) {
				e.currentTarget.releasePointerCapture(e.pointerId);
			}
			if (draggingInfo.isOutside) {
				dispatch({ type: 'REMOVE_SYMBOL_BY_UID', payload: uid });
			}
			setDraggingInfo(null);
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
			onPointerDown={() => dispatch({ type: 'SELECT_SYMBOL', payload: null })}
			className="relative mx-auto aspect-[4/5] w-full max-w-[320px] select-none overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/60 shadow-inner dark:border-stone-700 dark:bg-stone-800/80 sm:max-w-[360px]"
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

			{/* Шар 2 і 3 обрізаються строго за формою обраного яйця */}
			<div style={maskStyles} className="pointer-events-none absolute inset-0">
				{/* Шар барвника (у режимі з воском) */}
				{shellDyeHex && (
					<div
						style={{ backgroundColor: shellDyeHex }}
						className="pointer-events-none absolute inset-0 opacity-75 transition-colors duration-300"
					/>
				)}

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

				{/* Шар 3: Візуальні символи з обводкою навколо кожного елемента */}
				{config.placedSymbols.map((item) => {
					const effectiveSymmetry = item.symmetry ?? config.symmetry;
					const points = getSymmetryPositions(
						item.x,
						item.y,
						config.structure,
						effectiveSymmetry,
						config.species,
						item.rotation ?? 0
					);
					const tintHex = getSymbolHex(item.color);

					return points.map((pt, idx) => (
						<div
							key={`${item.uid}-vis-${idx}`}
							style={{
								left: `${pt.x}%`,
								top: `${pt.y}%`,
								transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${pt.rotation}deg)`,
								filter:
									'drop-shadow(1px 0 0 rgba(41,37,36,0.65)) drop-shadow(-1px 0 0 rgba(41,37,36,0.65)) drop-shadow(0 1px 0 rgba(41,37,36,0.65)) drop-shadow(0 -1px 0 rgba(41,37,36,0.65))',
							}}
							className="pointer-events-none absolute flex h-14 w-14 items-center justify-center"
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
								<span className="rounded-full border border-red-800 bg-red-50/90 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-red-900 shadow-sm">
									{item.name.split(' ')[0]}
								</span>
							)}
						</div>
					));
				})}
			</div>

			{/* Шар 4: Інтерактивні маркери та обводка кожного елемента */}
			{config.placedSymbols.map((item) => {
				const isSelected = item.uid === selectedUid;
				const isDraggingThis = draggingInfo?.uid === item.uid;
				const isOutside = isDraggingThis && draggingInfo?.isOutside;
				const effectiveSymmetry = item.symmetry ?? config.symmetry;
				const points = getSymmetryPositions(
					item.x,
					item.y,
					config.structure,
					effectiveSymmetry,
					config.species,
					item.rotation ?? 0
				);

				return points.map((pt) => (
					<div
						key={`${item.uid}-handle-${pt.copyIndex}`}
						role="button"
						tabIndex={0}
						onPointerDown={(e) => handlePointerDown(e, item.uid, pt.copyIndex)}
						onPointerMove={(e) => handlePointerMove(e, item.uid, pt.copyIndex)}
						onPointerUp={(e) => handlePointerUp(e, item.uid, pt.copyIndex)}
						onPointerCancel={(e) => handlePointerUp(e, item.uid, pt.copyIndex)}
						style={{
							left: `${pt.x}%`,
							top: `${pt.y}%`,
							transform: `translate(-50%, -50%) scale(${item.scale})`,
							touchAction: 'none',
						}}
						className={`absolute flex h-14 w-14 items-center justify-center rounded-full border transition-all ${
							isDraggingThis ? 'cursor-grabbing' : 'cursor-grab'
						} ${
							isOutside
								? 'border-red-500 ring-2 ring-red-500 bg-red-500/20'
								: isSelected
									? 'border-amber-600 ring-2 ring-amber-500/80 bg-amber-300/10'
									: 'border-stone-500/35 hover:border-amber-500/80 hover:ring-1 hover:ring-amber-400/60'
						}`}
						title={
							lang === 'en'
								? `${item.name} — drag to move, drag outside egg to remove`
								: `${item.name} — тягни для переміщення, за край яйця — для видалення`
						}
					/>
				));
			})}

			{draggingInfo?.isOutside && (
				<div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl bg-red-600/90 px-3 py-1.5 text-center text-xs font-semibold text-white shadow-md">
					{lang === 'en' ? 'Release to remove element' : 'Відпусти, щоб видалити елемент'}
				</div>
			)}
		</div>
	);
}
