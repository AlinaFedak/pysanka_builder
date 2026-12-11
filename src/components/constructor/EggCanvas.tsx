'use client';

import React, { useRef, useState } from 'react';
import { usePysanka } from '@/context/PysankaContext';
import { getSymmetryPositions } from '@/utils/symmetry';

export function EggCanvas() {
	const { state, dispatch } = usePysanka();
	const { config, selectedUid } = state;

	const canvasRef = useRef<HTMLDivElement>(null);
	const [draggingUid, setDraggingUid] = useState<string | null>(null);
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

	const updatePositionFromPointer = (uid: string, clientX: number, clientY: number) => {
		if (!canvasRef.current) return;
		const rect = canvasRef.current.getBoundingClientRect();
		const xPct = ((clientX - rect.left) / rect.width) * 100;
		const yPct = ((clientY - rect.top) / rect.height) * 100;

		dispatch({
			type: 'SET_SYMBOL_POSITION',
			payload: {
				uid,
				x: Number(xPct.toFixed(1)),
				y: Number(yPct.toFixed(1)),
			},
		});
	};

	const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, uid: string) => {
		e.stopPropagation();
		e.currentTarget.setPointerCapture(e.pointerId);
		dispatch({ type: 'SELECT_SYMBOL', payload: uid });
		setDraggingUid(uid);
	};

	const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>, uid: string) => {
		if (draggingUid !== uid) return;
		updatePositionFromPointer(uid, e.clientX, e.clientY);
	};

	const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, uid: string) => {
		if (draggingUid === uid) {
			if (e.currentTarget.hasPointerCapture(e.pointerId)) {
				e.currentTarget.releasePointerCapture(e.pointerId);
			}
			setDraggingUid(null);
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
			className="relative mx-auto aspect-[4/5] w-full max-w-[320px] select-none overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/60 shadow-inner sm:max-w-[360px]"
		>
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

			<div style={maskStyles} className="pointer-events-none absolute inset-0">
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

				{config.placedSymbols.map((item) => {
					const effectiveSymmetry = item.symmetry ?? config.symmetry;
					const points = getSymmetryPositions(
						item.x,
						item.y,
						config.structure,
						effectiveSymmetry
					);

					return points.map((pt, idx) => (
						<div
							key={`${item.uid}-vis-${idx}`}
							style={{
								left: `${pt.x}%`,
								top: `${pt.y}%`,
								transform: `translate(-50%, -50%) scale(${item.scale})`,
							}}
							className="pointer-events-none absolute flex h-14 w-14 items-center justify-center"
						>
							{!brokenImages[item.imageUrl] ? (
								<img
									src={item.imageUrl}
									alt={item.name}
									draggable={false}
									onError={() => handleImageError(item.imageUrl)}
									className="h-full w-full object-contain"
								/>
							) : (
								<span className="rounded-full border border-red-800 bg-red-50/90 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-red-900 shadow-sm">
									{item.name.split(' ')[0]}
								</span>
							)}
						</div>
					));
				})}
			</div>

			{config.placedSymbols.map((item) => {
				const isSelected = item.uid === selectedUid;
				const isDragging = draggingUid === item.uid;
				const effectiveSymmetry = item.symmetry ?? config.symmetry;
				const points = getSymmetryPositions(
					item.x,
					item.y,
					config.structure,
					effectiveSymmetry
				);

				return points.map((pt, idx) => {
					if (pt.isPrimary) {
						return (
							<div
								key={`${item.uid}-handle`}
								role="button"
								tabIndex={0}
								onPointerDown={(e) => handlePointerDown(e, item.uid)}
								onPointerMove={(e) => handlePointerMove(e, item.uid)}
								onPointerUp={(e) => handlePointerUp(e, item.uid)}
								onPointerCancel={(e) => handlePointerUp(e, item.uid)}
								style={{
									left: `${pt.x}%`,
									top: `${pt.y}%`,
									transform: `translate(-50%, -50%) scale(${item.scale})`,
									touchAction: 'none',
								}}
								className={`absolute flex h-14 w-14 items-center justify-center rounded-full transition-shadow ${
									isDragging ? 'cursor-grabbing' : 'cursor-grab'
								} ${
									isSelected
										? 'ring-2 ring-amber-600 ring-offset-1 bg-amber-200/15'
										: 'hover:ring-1 hover:ring-amber-400'
								}`}
								title={`${item.name} — тягни мишкою для переміщення`}
							/>
						);
					}

					return (
						<div
							key={`${item.uid}-ghost-${idx}`}
							onClick={() => dispatch({ type: 'SELECT_SYMBOL', payload: item.uid })}
							style={{
								left: `${pt.x}%`,
								top: `${pt.y}%`,
								transform: `translate(-50%, -50%) scale(${item.scale})`,
							}}
							className={`absolute h-12 w-12 cursor-pointer rounded-full ${
								isSelected ? 'border border-dashed border-amber-500/70' : ''
							}`}
							title={`${item.name} (симетрична копія)`}
						/>
					);
				});
			})}
		</div>
	);
}